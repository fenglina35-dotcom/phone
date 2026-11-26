import AppIntents
import Foundation
import ImageIO
import UniformTypeIdentifiers
import UserNotifications
import Security

// CHECKIN_SHORTCUTS_V1: only a confirmed, configured owner shortcut can enqueue a screenshot.
// Temporary native files expire; the received chat image follows normal chat retention.
actor CheckInStore {
    static let shared = CheckInStore()
    private let configKey = "smallPhone.checkIn.config.v2"
    private let approvalKey = "smallPhone.checkIn.approval.v2"
    private let previousKey = "smallPhone.checkIn.previousLine.v2"
    private let firedKey = "smallPhone.checkIn.fired.v1"
    private struct Approval: Codable { let scope: String; let at: Date }
    private func approval() -> Approval? {
        guard let data = UserDefaults.standard.data(forKey: approvalKey) else { return nil }
        return try? JSONDecoder().decode(Approval.self, from: data)
    }
    private let maximumAge: TimeInterval = 24 * 3_600

    struct Configuration: Codable, Sendable {
        var enabled: Bool
        var account: String
        var cid: String
        var scope: String
        var lines: [String]
        // Optional so a configuration saved by an older build still decodes.
        var mode: String? = nil
        var want: Int? = nil
        var wantAt: Double? = nil
        var planAt: Double? = nil
        // DAILY_CHECKIN_V1: the role's three check times for today (ms since 1970).
        var plans: [Double]? = nil
    }
    private struct Fired: Codable { var day: String; var count: Int; var last: Date }
    struct Metadata: Codable, Sendable {
        let id: String
        let at: Double
        let account: String
        let cid: String
        let scope: String
        // The opening line that was shown; optional so files from an older build still decode.
        var line: String? = nil
    }
    struct Pending: Sendable {
        let metadata: Metadata
        let data: Data
    }
    struct Opening: Sendable {
        let scope: String
        let line: String
    }

    private func configuration() -> Configuration? {
        guard let data = UserDefaults.standard.data(forKey: configKey) else { return nil }
        return try? JSONDecoder().decode(Configuration.self, from: data)
    }

    func configure(_ value: Configuration) -> Int {
        let old = configuration()
        var seen = Set<String>()
        let lines = value.lines.compactMap { line -> String? in
            let clean = line.replacingOccurrences(of: "\n", with: " ")
                .trimmingCharacters(in: .whitespacesAndNewlines)
            guard !clean.isEmpty, clean.count <= 60, seen.insert(clean).inserted else { return nil }
            return clean
        }
        let valid = !value.account.isEmpty && value.account.count <= 120 &&
            !value.cid.isEmpty && value.cid.count <= 120 && !value.scope.isEmpty && value.scope.count <= 120
        let stored = Configuration(enabled: value.enabled && valid && !lines.isEmpty,
            account: value.account, cid: value.cid, scope: value.scope, lines: Array(lines.prefix(40)),
            mode: value.mode == "always" ? "always" : value.mode == "daily3" ? "daily3" : "role", want: min(3, max(0, value.want ?? 1)), wantAt: value.wantAt, planAt: value.planAt,
            plans: Array((value.plans ?? []).filter { $0 > 0 }.sorted().prefix(3)))
        if old?.scope != stored.scope || old?.account != stored.account || old?.cid != stored.cid || !stored.enabled {
            UserDefaults.standard.removeObject(forKey: approvalKey)
        }
        if let data = try? JSONEncoder().encode(stored) { UserDefaults.standard.set(data, forKey: configKey) }
        return stored.lines.count
    }

    // The role's own wish, the hour and the time since the last check decide; most triggers pass quietly.
    private func roleWantsNow(_ config: Configuration, now: Date = Date()) -> Bool {
        if config.mode == "always" { return true }
        if config.mode == "daily3" { return dailyPlanDue(config, now: now) }
        var want = config.want ?? 1
        if let at = config.wantAt, now.timeIntervalSince1970 * 1_000 - at > 12 * 3_600_000 { want = min(want, 1) }
        var chance = [0.0, 0.1, 0.3, 0.65][min(3, max(0, want))]
        let hour = Calendar.current.component(.hour, from: now)
        if hour >= 23 || hour < 5 { chance = min(0.9, chance * 1.5) }
        let day = Self.dayText(now)
        let fired = (UserDefaults.standard.data(forKey: firedKey)).flatMap { try? JSONDecoder().decode(Fired.self, from: $0) }
        let last = fired?.last ?? .distantPast // kept across midnight so a used plan never fires twice
        let count = fired?.day == day ? fired?.count ?? 0 : 0
        if now.timeIntervalSince(last) < 45 * 60 { return false }
        if count >= 5 { return false }
        // The role's own hidden time: nothing before it, the first trigger within two hours after it.
        if let ms = config.planAt, ms > 0 {
            let plan = Date(timeIntervalSince1970: ms / 1_000)
            if now < plan { return false }
            if now.timeIntervalSince(plan) < 2 * 3_600, last < plan { chance = 1 }
        }
        guard Double.random(in: 0..<1) < chance else { return false }
        let next = Fired(day: day, count: count + 1, last: now)
        if let data = try? JSONEncoder().encode(next) { UserDefaults.standard.set(data, forKey: firedKey) }
        return true
    }
    // Three times a day, chosen by the role: the first trigger within two hours after a time checks for sure, each time once.
    private func dailyPlanDue(_ config: Configuration, now: Date) -> Bool {
        let fired = (UserDefaults.standard.data(forKey: firedKey)).flatMap { try? JSONDecoder().decode(Fired.self, from: $0) }
        let last = fired?.last ?? .distantPast
        let plans = (config.plans ?? []).map { Date(timeIntervalSince1970: $0 / 1_000) }
        guard plans.contains(where: { $0 <= now && now.timeIntervalSince($0) < 2 * 3_600 && last < $0 }) else { return false }
        let day = Self.dayText(now)
        let count = fired?.day == day ? fired?.count ?? 0 : 0
        let next = Fired(day: day, count: count + 1, last: now)
        if let data = try? JSONEncoder().encode(next) { UserDefaults.standard.set(data, forKey: firedKey) }
        return true
    }
    private static func dayText(_ date: Date) -> String {
        let parts = Calendar.current.dateComponents([.year, .month, .day], from: date)
        return "\(parts.year ?? 0)-\(parts.month ?? 0)-\(parts.day ?? 0)"
    }

    /// nil means this trigger passes quietly: no prompt, and the screenshot that follows is discarded.
    func prepareOpening() throws -> Opening? {
        UserDefaults.standard.removeObject(forKey: approvalKey) // A cancelled second prompt must never reuse an earlier approval.
        guard let config = configuration() else {
            throw CheckInError("先在小手机的快捷指令与查岗页面选择角色、生成开场白并开启截屏")
        }
        guard config.enabled, !config.lines.isEmpty, roleWantsNow(config) else { return nil }
        let previousLine = UserDefaults.standard.string(forKey: previousKey) ?? ""
        let choices = config.lines.filter { $0 != previousLine }
        guard let line = (choices.isEmpty ? config.lines : choices).randomElement() else {
            throw CheckInError("还没有角色写的开场白，请先在小手机生成")
        }
        UserDefaults.standard.set(line, forKey: previousKey)
        return Opening(scope: config.scope, line: line)
    }

    func approve(scope: String) throws {
        guard let config = configuration(), config.enabled, config.scope == scope else {
            throw CheckInError("查岗设置已改变，请重新运行快捷指令")
        }
        let data = try JSONEncoder().encode(Approval(scope: scope, at: Date()))
        UserDefaults.standard.set(data, forKey: approvalKey)
    }

    private func directory() throws -> URL {
        guard let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first else {
            throw CheckInError("截图暂存目录不可用")
        }
        var folder = base.appendingPathComponent("CheckIn", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try folder.setResourceValues(values)
        return folder
    }

    /// nil when nothing was confirmed for this run: the image is dropped without being written anywhere.
    func save(imageData: Data) throws -> String? {
        guard let config = configuration(), config.enabled, let permitted = approval(),
              permitted.scope == config.scope, Date().timeIntervalSince(permitted.at) >= 0,
              Date().timeIntervalSince(permitted.at) <= 120 else { return nil }
        UserDefaults.standard.removeObject(forKey: approvalKey) // One confirmation authorizes exactly one screenshot, never an ongoing feed.
        guard !imageData.isEmpty, imageData.count <= 20 * 1_024 * 1_024,
              let source = CGImageSourceCreateWithData(imageData as CFData, nil),
              let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [
                kCGImageSourceCreateThumbnailFromImageAlways: true,
                kCGImageSourceCreateThumbnailWithTransform: true,
                kCGImageSourceThumbnailMaxPixelSize: 1_440,
                kCGImageSourceShouldCacheImmediately: true
              ] as CFDictionary) else { throw CheckInError("截图读取失败，请确认上一步是「截屏」且图片不超过20MB") }
        let output = NSMutableData()
        guard let destination = CGImageDestinationCreateWithData(output, UTType.jpeg.identifier as CFString, 1, nil) else {
            throw CheckInError("截图转换失败")
        }
        CGImageDestinationAddImage(destination, image, [kCGImageDestinationLossyCompressionQuality: 0.8] as CFDictionary)
        guard CGImageDestinationFinalize(destination) else { throw CheckInError("截图保存失败") }
        let at = Date().timeIntervalSince1970 * 1_000
        let id = "\(Int64(at))-\(UUID().uuidString.prefix(8))"
        let metadata = Metadata(id: id, at: at, account: config.account, cid: config.cid, scope: config.scope,
            line: UserDefaults.standard.string(forKey: previousKey))
        let folder = try directory()
        let metaURL = folder.appendingPathComponent(id + ".json")
        try JSONEncoder().encode(metadata).write(to: metaURL, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        do { try (output as Data).write(to: folder.appendingPathComponent(id + ".jpg"), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]) }
        catch { try? FileManager.default.removeItem(at: metaURL); throw error }
        prune(folder)
        return id
    }

    private func validID(_ id: String) -> Bool {
        id.range(of: "^[0-9]{10,16}-[0-9A-Fa-f]{8}$", options: .regularExpression) != nil
    }
    private func metadata(_ id: String, in folder: URL) -> Metadata? {
        guard validID(id), let data = try? Data(contentsOf: folder.appendingPathComponent(id + ".json")),
              let value = try? JSONDecoder().decode(Metadata.self, from: data), value.id == id else { return nil }
        return value
    }
    private func imageFiles(_ folder: URL) -> [URL] {
        ((try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [])
            .filter { $0.pathExtension == "jpg" }.sorted { $0.lastPathComponent < $1.lastPathComponent }
    }
    private func erase(_ id: String, in folder: URL) -> Bool {
        guard validID(id) else { return false }
        do {
            for ext in ["jpg", "json"] {
                let file = folder.appendingPathComponent(id + "." + ext)
                if FileManager.default.fileExists(atPath: file.path) { try FileManager.default.removeItem(at: file) }
            }
            return true
        } catch { return false }
    }
    private func prune(_ folder: URL) {
        let files = imageFiles(folder), now = Date().timeIntervalSince1970 * 1_000
        for (index, file) in files.enumerated() {
            let id = file.deletingPathExtension().lastPathComponent
            guard let item = metadata(id, in: folder) else { _ = erase(id, in: folder); continue }
            if now - item.at > maximumAge * 1_000 || item.at > now + 60_000 || index < files.count - 6 { _ = erase(id, in: folder) }
        }
    }
    func oldest(scope: String) -> Pending? {
        guard let config = configuration(), config.enabled, config.scope == scope,
              let folder = try? directory() else { return nil }
        prune(folder)
        for file in imageFiles(folder) {
            let id = file.deletingPathExtension().lastPathComponent
            guard let item = metadata(id, in: folder), item.scope == scope,
                  item.account == config.account, item.cid == config.cid,
                  let data = try? Data(contentsOf: file) else { continue }
            return Pending(metadata: item, data: data)
        }
        return nil
    }
    func remove(id: String, scope: String) -> Bool {
        guard validID(id), let folder = try? directory() else { return false }
        if !FileManager.default.fileExists(atPath: folder.appendingPathComponent(id + ".jpg").path) { return true }
        guard let item = metadata(id, in: folder), item.scope == scope else { return false }
        return erase(id, in: folder)
    }
}

struct CheckInError: Error, CustomLocalizedStringResourceConvertible {
    let message: String
    init(_ message: String) { self.message = message }
    var localizedStringResource: LocalizedStringResource { LocalizedStringResource(stringLiteral: message) }
}

struct CheckInOpenerIntent: AppIntent {
    static var title: LocalizedStringResource = "小手机·查岗开场"
    static var description = IntentDescription("弹出角色写的开场白。取消会停止快捷指令；确认仅允许本次截屏。")
    static var openAppWhenRun = false
    @MainActor
    // Not checking returns no value at all (empty text still counts as "有任何值" in Shortcuts), so a
    // 如果「查岗开场」有任何值 around 截屏 skips the screenshot and the screen does not flash.
    func perform() async throws -> some IntentResult & ReturnsValue<String?> {
        guard let opening = try await CheckInStore.shared.prepareOpening() else { return .result(value: nil) }
        try await requestConfirmation(actionName: .continue, dialog: IntentDialog(stringLiteral: opening.line))
        try await CheckInStore.shared.approve(scope: opening.scope)
        // Let the prompt finish closing so the next "截屏" step captures the screen, not the prompt.
        try? await Task.sleep(nanoseconds: 900_000_000)
        return .result(value: opening.line)
    }
}

struct CheckInScreenshotIntent: AppIntent {
    static var title: LocalizedStringResource = "交给小手机查岗"
    static var description = IntentDescription("接收上一步截屏。本次确认过才保存并打开小手机，交给指定角色；没确认的截屏直接丢弃。")
    // Runs in the background; only a confirmed screenshot brings the app forward.
    static let supportedModes: IntentModes = [.background, .foreground(.dynamic)]
    @Parameter(title: "截图", supportedContentTypes: [.image]) var screenshot: IntentFile
    @MainActor
    func perform() async throws -> some IntentResult {
        guard try await CheckInStore.shared.save(imageData: screenshot.data) != nil else { return .result() }
        do { try await continueInForeground(nil, alwaysConfirm: false) }
        catch {
            // The image is already queued; a tap on this opens the app, which picks it up.
            let content = UNMutableNotificationContent()
            content.title = "查岗截图已交出"
            content.body = "点开小手机，看看TA怎么说。"
            try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "checkin-handoff", content: content, trigger: nil))
        }
        return .result()
    }
}


// PRIVATE_SHORTCUT_TOOLBOX_V1: generic named shortcuts, plus explicit background image/text handoff.
// This is independent of CheckInStore; no changes to automatic check-in approval or quotas.
actor PrivateShortcutStore {
    static let shared = PrivateShortcutStore()
    static let replyCategory = "SMALL_PHONE_DIRECT_REPLY_V1"
    static let replyAction = "SMALL_PHONE_DIRECT_REPLY_TEXT_V1"
    // DIRECT_SHARE_REPLY_DIAGNOSTICS_V1: replace only our category and inspect metadata, never message bodies.
    nonisolated static func replyCategories(keeping existing: Set<UNNotificationCategory>) -> Set<UNNotificationCategory> {
        let action = UNTextInputNotificationAction(identifier: replyAction, title: "回复", options: [.authenticationRequired], textInputButtonTitle: "发送", textInputPlaceholder: "回复角色…")
        let category = UNNotificationCategory(identifier: replyCategory, actions: [action], intentIdentifiers: [], options: [])
        var categories = Set(existing.filter { $0.identifier != replyCategory })
        categories.insert(category)
        return categories
    }
    nonisolated static func ensureReplyCategory() async {
        let center = UNUserNotificationCenter.current()
        center.setNotificationCategories(replyCategories(keeping: await center.notificationCategories()))
    }
    private let toolsKey = "smallPhone.shortcutTools.v1"
    private let runsKey = "smallPhone.shortcutRuns.v1"
    private let credentialService = "com.qianyi.smallphone.directShare.v1"
    nonisolated static func revokeLocalAccessImmediately() {
        UserDefaults.standard.set(true, forKey: "smallPhone.directShare.disabled.v1")
        UserDefaults.standard.removeObject(forKey: "smallPhone.shortcutTools.v1")
    }
    struct Tool: Codable, Sendable {
        let id: String
        let name: String
        let alias: String
        let detail: String
        let inputText: Bool
        let returnsText: Bool
        let enabled: Bool
        let roles: [String]
    }
    struct Tools: Codable, Sendable { let account: String; let scope: String; let enabled: Bool; let items: [Tool]; var shareScope: String? = nil }
    struct Run: Codable, Sendable {
        let id: String; let nonce: String; let scope: String; let account: String
        let toolID: String; let roleID: String; let name: String; let at: Double
        let returnsText: Bool; var state: String; var result: String; var error: String
    }
    struct Launch: Sendable { let id: String; let url: URL }
    struct Share: Codable, Sendable {
        let account: String; let cid: String; let scope: String; let ruleId: String
        let target: String; let roleName: String; let token: String; let url: String
    }
    private final class RedirectGuard: NSObject, URLSessionTaskDelegate {
        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) { completionHandler(nil) }
    }
    private var sending = false
    private func json(_ value: Any) throws -> Data { try JSONSerialization.data(withJSONObject: value) }
    private func tools() -> Tools? { UserDefaults.standard.data(forKey: toolsKey).flatMap { try? JSONDecoder().decode(Tools.self, from: $0) } }
    private func runs() -> [Run] { UserDefaults.standard.data(forKey: runsKey).flatMap { try? JSONDecoder().decode([Run].self, from: $0) } ?? [] }
    private func saveRuns(_ value: [Run]) throws { UserDefaults.standard.set(try JSONEncoder().encode(value), forKey: runsKey) }
    func configureTools(_ data: Data) throws {
        let value = try JSONDecoder().decode(Tools.self, from: data)
        guard !value.scope.isEmpty, value.scope.count <= 180, value.account.count <= 120, value.items.count <= 80,
              Set(value.items.map(\.id)).count == value.items.count,
              value.items.allSatisfy({ !$0.id.isEmpty && $0.id.count <= 80 && !$0.name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && $0.name.count <= 120 && $0.roles.count <= 100 }) else { throw CheckInError("快捷指令配置不完整") }
        if (value.shareScope ?? "").isEmpty { UserDefaults.standard.set(true, forKey: "smallPhone.directShare.disabled.v1") }
        else if let old = try? share(), old.scope != value.shareScope { try disableShare() }
        UserDefaults.standard.set(data, forKey: toolsKey)
    }
    func beginTool(_ data: Data, test: Bool) throws -> Launch {
        guard let config = tools(), let args = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              args["scope"] as? String == config.scope else { throw CheckInError("账号或快捷指令设置已经改变") }
        let roleID = args["roleId"] as? String ?? "", text = args["text"] as? String ?? ""
        guard text.count <= 8000 else { throw CheckInError("快捷指令输入文字过长") }
        let tool: Tool
        if test {
            guard let draft = args["draft"], JSONSerialization.isValidJSONObject(draft) else { throw CheckInError("请先填写快捷指令名称") }
            tool = try JSONDecoder().decode(Tool.self, from: json(draft))
            guard !tool.name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, tool.name.count <= 120 else { throw CheckInError("快捷指令名称无效") }
        } else {
            guard config.enabled, let selected = config.items.first(where: { $0.id == args["id"] as? String && $0.enabled && $0.roles.contains(roleID) }) else { throw CheckInError("这位角色没有运行此快捷指令的权限") }
            tool = selected
        }
        var stored = runs().filter { Date().timeIntervalSince1970 * 1000 - $0.at < 7 * 86400_000 }
        guard !stored.contains(where: { $0.state == "pending" && Date().timeIntervalSince1970 * 1000 - $0.at < 120_000 }) else { throw CheckInError("上一条快捷指令仍在等待结果，请先完成或取消") }
        let id = UUID().uuidString.lowercased(), nonce = UUID().uuidString.replacingOccurrences(of: "-", with: "") + UUID().uuidString.replacingOccurrences(of: "-", with: "")
        var url = URLComponents(); url.scheme = "shortcuts"; url.host = "x-callback-url"; url.path = "/run-shortcut"
        func callback(_ state: String) -> String { var c = URLComponents(); c.scheme = "smallphone-private"; c.host = "shortcut-result"; c.queryItems = [URLQueryItem(name: "nonce", value: nonce), URLQueryItem(name: "state", value: state)]; return c.string! }
        url.queryItems = [URLQueryItem(name: "name", value: tool.name), URLQueryItem(name: "x-success", value: callback("completed")), URLQueryItem(name: "x-cancel", value: callback("canceled")), URLQueryItem(name: "x-error", value: callback("failed"))]
        if tool.inputText { url.queryItems! += [URLQueryItem(name: "input", value: "text"), URLQueryItem(name: "text", value: text)] }
        guard let launchURL = url.url else { throw CheckInError("快捷指令名称无法使用") }
        stored.append(Run(id: id, nonce: nonce, scope: config.scope, account: config.account, toolID: tool.id, roleID: roleID, name: tool.name, at: Date().timeIntervalSince1970 * 1000, returnsText: tool.returnsText, state: "pending", result: "", error: ""))
        try saveRuns(Array(stored.suffix(80)))
        return Launch(id: id, url: launchURL)
    }
    func launchFailed(_ id: String) throws { var stored = runs(); if let i = stored.firstIndex(where: { $0.id == id && $0.state == "pending" }) { stored[i].state = "failed"; stored[i].error = "系统没有打开快捷指令 App"; try saveRuns(stored) } }
    func receiveCallback(_ url: URL) throws -> Bool {
        guard url.scheme == "smallphone-private", url.host == "shortcut-result", let parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return false }
        let values = parts.queryItems ?? []
        func value(_ key: String) -> String? { let list = values.filter { $0.name == key }; return list.count == 1 ? list[0].value : nil }
        guard let nonce = value("nonce"), let state = value("state"), ["completed", "canceled", "failed"].contains(state) else { return false }
        var stored = runs()
        guard let i = stored.firstIndex(where: { $0.nonce == nonce && $0.state == "pending" }), Date().timeIntervalSince1970 * 1000 - stored[i].at < 600_000,
              let config = tools(), stored[i].scope == config.scope, stored[i].account == config.account else { return false }
        stored[i].state = state
        stored[i].result = stored[i].returnsText ? String((value("result") ?? "").prefix(16000)) : ""
        stored[i].error = String((value("errorMessage") ?? (state == "canceled" ? "已在系统快捷指令中取消" : "")).prefix(600))
        try saveRuns(stored); return true
    }
    func toolStatus(_ id: String, scope: String) throws -> Data {
        guard let config = tools(), config.scope == scope, let run = runs().first(where: { $0.id == id && $0.scope == scope && $0.account == config.account }) else { throw CheckInError("本次快捷指令不属于当前账号") }
        return try json(["id": run.id, "state": run.state, "result": run.result, "error": run.error, "name": run.name])
    }
    private func share() throws -> Share? {
        if UserDefaults.standard.bool(forKey: "smallPhone.directShare.disabled.v1") { return nil }
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: credentialService, kSecAttrAccount as String: "connection", kSecReturnData as String: true, kSecMatchLimit as String: kSecMatchLimitOne]
        var result: CFTypeRef?; let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = result as? Data else { throw CheckInError("系统暂时无法读取分享凭据，请解锁手机后再试") }
        return try JSONDecoder().decode(Share.self, from: data)
    }
    func configureShare(_ data: Data) throws -> Data {
        let args = try JSONSerialization.jsonObject(with: data) as? [String: Any] ?? [:]
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: credentialService, kSecAttrAccount as String: "connection"]
        if args["enabled"] as? Bool == false { UserDefaults.standard.set(true, forKey: "smallPhone.directShare.disabled.v1"); let status = SecItemDelete(query as CFDictionary); guard status == errSecSuccess || status == errSecItemNotFound else { throw CheckInError("分享凭据暂时无法关闭") }; return try json(["configured": false]) }
        let config = try JSONDecoder().decode(Share.self, from: data)
        guard config.url == "https://qvuahlqimcfgeoetosnl.supabase.co/functions/v1/phone-shortcuts", config.token.range(of: "^[a-f0-9]{64}$", options: .regularExpression) != nil,
              config.scope.range(of: "^[A-Za-z0-9_-]{8,120}$", options: .regularExpression) != nil, !config.account.isEmpty, config.account.count <= 120, !config.cid.isEmpty, config.cid.count <= 120, !config.target.isEmpty, config.target.count <= 120 else { throw CheckInError("分享连接无效") }
        let encoded = try JSONEncoder().encode(config), attributes: [String: Any] = [kSecValueData as String: encoded, kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly]
        var status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        if status == errSecItemNotFound { var insert = query; attributes.forEach { insert[$0.key] = $0.value }; status = SecItemAdd(insert as CFDictionary, nil) }
        guard status == errSecSuccess else { throw CheckInError("分享凭据没有保存成功") }
        UserDefaults.standard.set(false, forKey: "smallPhone.directShare.disabled.v1")
        return try json(["configured": true, "scope": config.scope, "ruleId": config.ruleId])
    }
    func shareStatus() async throws -> Data {
        let config = try share(), center = UNUserNotificationCenter.current()
        let categories = await center.notificationCategories()
        let registered = categories.contains { $0.identifier == Self.replyCategory && $0.actions.contains { $0.identifier == Self.replyAction && $0 is UNTextInputNotificationAction } }
        var latest = "none"
        if let config {
            let delivered = await center.deliveredNotifications()
            if let notification = delivered.filter({ (($0.request.content.userInfo["rolePush"] as? [String: Any])?["roleId"] as? String) == config.cid }).max(by: { $0.date < $1.date }) {
                let content = notification.request.content
                let push = content.userInfo["rolePush"] as? [String: Any]
                let binding = push?["directShare"] as? [String: String]
                if content.categoryIdentifier != Self.replyCategory { latest = "missing-category" }
                else if binding == nil { latest = "missing-binding" }
                else if binding?["target"] != config.target || binding?["ruleId"] != config.ruleId || binding?["scope"] != config.scope { latest = "stale-binding" }
                else { latest = "ready" }
            }
        }
        return try json(["configured": config != nil, "scope": config?.scope ?? "", "ruleId": config?.ruleId ?? "", "cid": config?.cid ?? "", "account": config?.account ?? "", "replyActionRegistered": registered, "latestReplyStatus": latest])
    }
    func clearAccess() async throws {
        let old = try? share()
        Self.revokeLocalAccessImmediately()
        try disableShare()
        if let old {
            var request = URLRequest(url: URL(string: old.url)!); request.httpMethod = "POST"; request.timeoutInterval = 5; request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try json(["action": "share_disconnect", "token": old.token])
            let session = URLSession(configuration: .ephemeral, delegate: RedirectGuard(), delegateQueue: nil)
            defer { session.finishTasksAndInvalidate() }
            _ = try? await session.data(for: request)
        }
    }
    func disableShare() throws { _ = try configureShare(json(["enabled": false])) }
    private func pendingDirectory(_ scope: String) throws -> URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
        var directory = base.appendingPathComponent("CheckIn/ManualShare", isDirectory: true).appendingPathComponent(scope, isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        var values = URLResourceValues(); values.isExcludedFromBackup = true; try directory.setResourceValues(values)
        return directory
    }
    private func pendingFiles(_ scope: String) throws -> [URL] { try FileManager.default.contentsOfDirectory(at: pendingDirectory(scope), includingPropertiesForKeys: nil).filter { $0.pathExtension == "json" }.sorted { $0.lastPathComponent < $1.lastPathComponent } }
    func pendingShare(scope: String) throws -> Data {
        guard let config = try share(), config.scope == scope else { return try json(["found": false]) }
        for url in try pendingFiles(scope) { if let data = try? Data(contentsOf: url), var item = try? JSONSerialization.jsonObject(with: data) as? [String: Any], item["scope"] as? String == scope, item["account"] as? String == config.account, item["cid"] as? String == config.cid { item["found"] = true; return try json(item) } }
        return try json(["found": false])
    }
    func acknowledgePending(_ id: String, scope: String) throws -> Bool {
        guard UUID(uuidString: id) != nil, let config = try share(), config.scope == scope else { return false }
        let file = try pendingDirectory(scope).appendingPathComponent(id.lowercased() + ".json")
        guard let data = try? Data(contentsOf: file), let item = try JSONSerialization.jsonObject(with: data) as? [String: Any], item["scope"] as? String == scope else { return false }
        try FileManager.default.removeItem(at: file); return true
    }
    private func jpeg(_ data: Data) throws -> String {
        guard !data.isEmpty, data.count <= 20 * 1024 * 1024, let source = CGImageSourceCreateWithData(data as CFData, nil), let image = CGImageSourceCreateThumbnailAtIndex(source, 0, [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true, kCGImageSourceThumbnailMaxPixelSize: 1440] as CFDictionary) else { throw CheckInError("图片无法读取，请传入不超过20MB的截图或照片") }
        let output = NSMutableData(); guard let destination = CGImageDestinationCreateWithData(output, UTType.jpeg.identifier as CFString, 1, nil) else { throw CheckInError("图片转换失败") }
        CGImageDestinationAddImage(destination, image, [kCGImageDestinationLossyCompressionQuality: 0.75] as CFDictionary)
        guard CGImageDestinationFinalize(destination), output.length <= 1_700_000 else { throw CheckInError("图片压缩后仍过大，请换一张图片") }
        return "data:image/jpeg;base64," + (output as Data).base64EncodedString()
    }
    func send(image: Data?, text: String, replyTo: String = "", notificationBinding: [String: String]? = nil) async throws {
        guard !sending else { throw CheckInError("上一条分享正在提交，请稍等") }
        guard let config = try share() else { throw CheckInError("先在小手机的快捷指令页开启随手分享，并选择角色") }
        if let binding = notificationBinding { guard binding["target"] == config.target, binding["ruleId"] == config.ruleId, binding["scope"] == config.scope, binding["roleId"] == config.cid else { throw CheckInError("这条通知的角色或账号设置已改变，请回小手机核对") } }
        let clean = text.trimmingCharacters(in: .whitespacesAndNewlines)
        guard clean.count <= 4000, image != nil || !clean.isEmpty else { throw CheckInError("请传入图片或文字") }
        sending = true; defer { sending = false }
        var input: [String: Any] = ["kind": image == nil ? "text" : "image", "text": clean]
        if let image { input["image"] = try jpeg(image) }; if !replyTo.isEmpty { input["replyTo"] = replyTo }
        guard try pendingFiles(config.scope).count < 6 else { throw CheckInError("有6条未确认的分享，请先回小手机保留或处理后再发送") }
        let eventID = UUID().uuidString.lowercased(), file = try pendingDirectory(config.scope).appendingPathComponent(eventID + ".json")
        let item: [String: Any] = ["eventId": eventID, "at": Date().timeIntervalSince1970 * 1000, "account": config.account, "cid": config.cid, "scope": config.scope, "input": input]
        try json(item).write(to: file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        guard let live = try share(), live.scope == config.scope, live.ruleId == config.ruleId else { throw CheckInError("分享设置已改变，图片已保留") }
        var request = URLRequest(url: URL(string: config.url)!); request.httpMethod = "POST"; request.timeoutInterval = 25
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try json(["action": "share_trigger", "token": config.token, "eventId": eventID, "input": input])
        let sessionConfiguration = URLSessionConfiguration.ephemeral; sessionConfiguration.urlCache = nil; sessionConfiguration.httpCookieStorage = nil
        let session = URLSession(configuration: sessionConfiguration, delegate: RedirectGuard(), delegateQueue: nil); defer { session.finishTasksAndInvalidate() }
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode), let result = try JSONSerialization.jsonObject(with: data) as? [String: Any], result["ok"] as? Bool == true, let jobID = result["jobId"] as? String, UUID(uuidString: jobID) != nil else { throw CheckInError("这次分享未确认送达，原内容已保留；请回小手机核对，不要连续重发") }
        // Accepted means the encrypted source is now durable in the cloud, not that the model replied.
        try? FileManager.default.removeItem(at: file)
    }
    func failureNotification(_ message: String) async {
        let content = UNMutableNotificationContent(); content.title = "分享暂未完成"; content.body = message
        try? await UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "direct-share-failure", content: content, trigger: nil))
    }
}

struct DirectShareToRoleIntent: AppIntent {
    static var title: LocalizedStringResource = "交给小手机"
    static var description = IntentDescription("把本次明确传入的图片或文字交给已选角色，在后台处理并通过通知回复，不打开小手机。")
    static let supportedModes: IntentModes = [.background]
    // DIRECT_SHARE_SILENT_INPUT_V1: connect the prior image without opening the photo library.
    @Parameter(title: "图片", supportedContentTypes: [.image], inputConnectionBehavior: .connectToPreviousIntentResult) var image: IntentFile?
    @Parameter(title: "文字") var text: String?
    func perform() async throws -> some IntentResult {
        do { try await PrivateShortcutStore.shared.send(image: image?.data, text: text ?? "") }
        catch {
            let message = (error as? CheckInError)?.message ?? "本次分享未确认送达，请回小手机核对；不会自动重发。"
            await PrivateShortcutStore.shared.failureNotification(message)
            throw error
        }
        return .result()
    }
}

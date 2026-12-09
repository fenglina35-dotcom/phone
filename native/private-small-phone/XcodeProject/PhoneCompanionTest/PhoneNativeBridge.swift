import Foundation
import SQLite3
import Security
#if os(iOS)
import AVFoundation
import CoreLocation
import CryptoKit
import Photos
import PhotosUI
import Speech
import UIKit
import UniformTypeIdentifiers
import UserNotifications
import WebKit

// PRIVATE_NATIVE_ACCOUNT_STORAGE_V1: account namespaces keep local recovery files inside their owner boundary.
struct PrivateNativeStorageScope: Equatable, Sendable {
    let owner: String?
    let epoch: Int

    init?(owner: String?, epoch: Int) {
        if let owner {
            guard let identity = UUID(uuidString: owner) else { return nil }
            self.owner = identity.uuidString.lowercased()
        } else { self.owner = nil }
        self.epoch = epoch
    }

    var folder: String { owner ?? "Guest" }

    nonisolated static func == (lhs: Self, rhs: Self) -> Bool {
        lhs.owner == rhs.owner && lhs.epoch == rhs.epoch
    }
}

enum PrivateNativeStorageNamespace {
    private static let lock = NSLock()

    static func approvedCoreDigest(support: URL, scope: PrivateNativeStorageScope) -> String? {
        let path = support.appendingPathComponent("SmallPhonePrivateAccounts/sync-source.v2.json")
        guard let data = try? Data(contentsOf: path),
              let selection = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              selection["version"] as? Int == 2, selection["source"] as? String == "legacy",
              let owner = scope.owner, selection["owner"] as? String == owner,
              let digest = selection["approvedCoreSHA256"] as? String,
              digest.range(of: "^[a-f0-9]{64}$", options: .regularExpression) != nil else { return nil }
        return digest
    }

    static func recordedLegacyOwner(support: URL) -> String? {
        lock.lock()
        defer { lock.unlock() }
        let marker = support.appendingPathComponent("SmallPhonePrivateAccounts/legacy-owner.v1")
        guard FileManager.default.fileExists(atPath: marker.path) else { return nil }
        guard let recorded = try? String(contentsOf: marker, encoding: .utf8),
              recorded == "Guest" || UUID(uuidString: recorded) != nil else { return "Guest" }
        return recorded
    }

    static func directory(support: URL, scope: PrivateNativeStorageScope, legacyOwner: String?) throws -> URL {
        lock.lock()
        defer { lock.unlock() }
        let files = FileManager.default
        let root = support.appendingPathComponent("SmallPhonePrivateAccounts", isDirectory: true)
        try files.createDirectory(at: root, withIntermediateDirectories: true)
        let marker = root.appendingPathComponent("legacy-owner.v1")
        if !files.fileExists(atPath: marker.path) {
            let owner = legacyOwner.flatMap(UUID.init(uuidString:))?.uuidString.lowercased() ?? "Guest"
            try Data(owner.utf8).write(to: marker, options: .atomic)
        }
        let recorded = try String(contentsOf: marker, encoding: .utf8)
        guard recorded == "Guest" || UUID(uuidString: recorded) != nil else {
            throw NSError(domain: "PrivateNativeStorage", code: 422)
        }
        let old = support.appendingPathComponent("SmallPhonePrivateStore", isDirectory: true)
        let firstOwner = root.appendingPathComponent(recorded, isDirectory: true)
        // A reviewed installer may pin the still-active 577 directory. The pin
        // never moves/replaces either source and never redirects another account.
        let selection = root.appendingPathComponent("sync-source.v2.json")
        if scope.folder == recorded, files.fileExists(atPath: selection.path) {
            guard approvedCoreDigest(support: support, scope: scope) != nil, files.fileExists(atPath: old.path) else {
                throw NSError(domain: "PrivateNativeStorage", code: 409)
            }
            return old
        }
        // PRIVATE_STORAGE_SOURCE_COLLISION_V1: a rollback may recreate the legacy
        // path while a previous candidate still owns a different account directory.
        // Neither mtime nor a later autosave proves which contents are authoritative.
        if scope.folder == recorded, files.fileExists(atPath: old.path), files.fileExists(atPath: firstOwner.path) {
            throw NSError(domain: "PrivateNativeStorage", code: 409,
                userInfo: [NSLocalizedDescriptionKey: "发现两份并存的本机存档，已停止自动迁移以保护数据，请先核实恢复来源"])
        }
        // A whole-directory rename is atomic on the same app volume. Never replace an existing owner store.
        if files.fileExists(atPath: old.path), !files.fileExists(atPath: firstOwner.path) {
            try files.moveItem(at: old, to: firstOwner)
        }
        let own = root.appendingPathComponent(scope.folder, isDirectory: true)
        try files.createDirectory(at: own, withIntermediateDirectories: true)
        return own
    }
}

// PRIVATE_ACCOUNT_WEBSTORE_V1: the original owner retains default WebKit data; other identities never share it.
enum PrivateNativeWebsiteStoreIdentity {
    // PRIVATE_SNAPSHOT_SCOPED_WEBROOT_V1: WebKit uses canonical lowercase UUID folders.
    // An uppercase legacy spelling is accepted only for the same UUID, never another account/default store.
    static func snapshotDirectory(library: URL, identifier: UUID?) -> URL {
        guard let identifier else { return library.appendingPathComponent("WebKit/WebsiteData") }
        let parent = library.appendingPathComponent("WebKit/WebsiteDataStore")
        let lower = parent.appendingPathComponent(identifier.uuidString.lowercased())
        let upper = parent.appendingPathComponent(identifier.uuidString)
        return FileManager.default.fileExists(atPath: lower.path) ? lower
            : FileManager.default.fileExists(atPath: upper.path) ? upper : lower
    }
    static func identifier(owner: String?, legacyOwner: String?) -> UUID? {
        let current = owner.flatMap(UUID.init(uuidString:))
        let legacy = legacyOwner.flatMap(UUID.init(uuidString:))
        if current == legacy { return nil }
        return current ?? UUID(uuidString: "fa6b94ed-d839-4b99-a924-7cf6b41cac33")!
    }
}

extension Notification.Name {
    static let smallPhoneAccountDocumentChanged = Notification.Name("SmallPhoneAccountDocumentChanged")
}

enum SmallPhoneDiagnosticsStore {
    private static let queue = DispatchQueue(
        label: "com.smallphone.private-diagnostics",
        qos: .utility
    )
    private static let maximumBytes = 256 * 1_024
    private static let maximumLines = 200
    private static let build = "1.0.625 (625)"
    // Accessed only from `queue`; caching the line count avoids rereading and
    // atomically rewriting the whole bounded log for every event.
    private static var cachedLineCount: Int?

    static func append(
        _ event: String,
        fields: [String: Any] = [:]
    ) {
        var safeFields: [String: Any] = [:]
        for (rawKey, value) in fields.prefix(8) {
            let key = String(rawKey.prefix(40))
            if let number = value as? NSNumber {
                safeFields[key] = number
            } else if let text = value as? String {
                safeFields[key] = String(text.prefix(160))
            }
        }
        let record: [String: Any] = [
            "at": Int64(Date().timeIntervalSince1970 * 1_000),
            "event": String(event.prefix(80)),
            "build": build,
            "fields": safeFields
        ]
        guard JSONSerialization.isValidJSONObject(record),
              let line = try? JSONSerialization.data(withJSONObject: record) else {
            return
        }
        queue.async {
            appendLine(line)
        }
    }

    static func appendScriptPayload(_ payload: [String: Any]) {
        let event = payload["event"] as? String ?? "js.event"
        let fields = payload["fields"] as? [String: Any] ?? [:]
        append(event, fields: fields)
    }

    static func recentText(limit: Int = 24) -> String {
        queue.sync {
            guard let url = fileURL(),
                  let data = try? Data(contentsOf: url),
                  let text = String(data: data, encoding: .utf8) else {
                return ""
            }
            return text
                .split(separator: "\n", omittingEmptySubsequences: true)
                .suffix(max(1, min(limit, maximumLines)))
                .joined(separator: "\n")
        }
    }

    static func clear() {
        queue.async {
            guard let url = fileURL() else { return }
            try? FileManager.default.removeItem(at: url)
            cachedLineCount = 0
        }
    }

    private static func fileURL() -> URL? {
        guard let directory = FileManager.default.urls(
            for: .applicationSupportDirectory,
            in: .userDomainMask
        ).first else { return nil }
        try? FileManager.default.createDirectory(
            at: directory,
            withIntermediateDirectories: true
        )
        return directory.appendingPathComponent(
            "small-phone-runtime-diagnostics-v1.jsonl",
            isDirectory: false
        )
    }

    private static func appendLine(_ line: Data) {
        guard let url = fileURL() else { return }
        let manager = FileManager.default
        let needsMetadata = cachedLineCount == nil ||
            !manager.fileExists(atPath: url.path)
        if !manager.fileExists(atPath: url.path) {
            _ = manager.createFile(atPath: url.path, contents: nil)
        }
        if cachedLineCount == nil {
            let existing = (try? Data(contentsOf: url)) ?? Data()
            cachedLineCount = existing.reduce(into: 0) { count, byte in
                if byte == 0x0A { count += 1 }
            }
        }

        var appended = false
        do {
            let handle = try FileHandle(forWritingTo: url)
            defer { try? handle.close() }
            try handle.seekToEnd()
            try handle.write(contentsOf: line)
            try handle.write(contentsOf: Data([0x0A]))
            appended = true
        } catch {
            // Keep diagnostics best-effort. A failed append must never block
            // the App or change any business/storage path.
        }
        guard appended else { return }
        cachedLineCount = (cachedLineCount ?? 0) + 1
        let fileSize = (try? url.resourceValues(
            forKeys: [.fileSizeKey]
        ).fileSize) ?? 0
        if fileSize > maximumBytes ||
            (cachedLineCount ?? 0) > maximumLines {
            compact(url)
        }
        if needsMetadata {
            excludeFromBackup(url)
        }
    }

    private static func compact(_ url: URL) {
        var data = (try? Data(contentsOf: url)) ?? Data()
        let text = String(data: data, encoding: .utf8) ?? ""
        let lines = text.split(
            separator: "\n",
            omittingEmptySubsequences: true
        )
        var finalLineCount = lines.count
        if data.count > maximumBytes || lines.count > maximumLines {
            var kept: [Substring] = []
            var keptBytes = 1
            for row in lines.reversed() {
                let rowBytes = row.utf8.count + 1
                if kept.count >= maximumLines ||
                    keptBytes + rowBytes > maximumBytes {
                    break
                }
                kept.append(row)
                keptBytes += rowBytes
            }
            let bounded = kept.reversed().joined(separator: "\n")
            data = Data((bounded + "\n").utf8)
            finalLineCount = kept.count
        }
        try? data.write(to: url, options: .atomic)
        cachedLineCount = finalLineCount
        excludeFromBackup(url)
    }

    private static func excludeFromBackup(_ url: URL) {
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        var mutableURL = url
        try? mutableURL.setResourceValues(values)
    }
}

enum SmallPhoneRecoveryLaunchStore {
    private static let key = "smallPhone.recoveryLaunchRequested.v1"

    static func request() {
        UserDefaults.standard.set(true, forKey: key)
    }

    static func isRequested() -> Bool {
        UserDefaults.standard.bool(forKey: key)
    }

    static func acknowledge() {
        UserDefaults.standard.removeObject(forKey: key)
    }
}

// PRIVATE_READONLY_SNAPSHOT_V1: never checkpoint, replace or restore any live file.
// The source read transactions remain pinned until all external blobs have been copied.
enum PrivateReadOnlySnapshot {
    static func failure(_ reason: String) -> NSError {
        NSError(domain: "PrivateReadOnlySnapshot", code: 409,
                userInfo: [NSLocalizedDescriptionKey: reason])
    }
    static func digest(_ url: URL, check: () throws -> Void = {}) throws -> String {
        let input = try FileHandle(forReadingFrom: url)
        defer { try? input.close() }
        var hash = SHA256()
        // PRIVATE_SNAPSHOT_HASH_POOL_V1: Foundation's NSData temporaries must drain per block.
        // One work-item pool otherwise retains the entire multi-GB input on iPhone.
        while try autoreleasepool(invoking: {
            try check()
            guard let block = try input.read(upToCount: 1024 * 1024), !block.isEmpty else { return false }
            hash.update(data: block)
            return true
        }) {}
        return hash.finalize().map { String(format: "%02x", $0) }.joined()
    }
    static func checked(_ url: URL, inside root: URL) throws -> URL {
        let path = url.standardizedFileURL
        guard path.path.hasPrefix(root.standardizedFileURL.path + "/"),
              path.resolvingSymlinksInPath().path == path.path else {
            throw failure("备份路径异常，未读取其他位置")
        }
        return path
    }
    static func inventory(_ root: URL, library: URL, web: Bool) throws -> [URL] {
        let files = FileManager.default
        var enumerationError: Error?
        guard files.fileExists(atPath: root.path),
              let walker = files.enumerator(at: root, includingPropertiesForKeys: [.isRegularFileKey, .isSymbolicLinkKey],
                errorHandler: { _, error in enumerationError = error; return false }) else { throw failure("备份源目录不可读取") }
        var result: [URL] = []
        for case let url as URL in walker {
            _ = try checked(url, inside: library)
            let attributes = try url.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey])
            guard attributes.isSymbolicLink != true else { throw failure("备份源包含链接，已停止") }
            guard attributes.isRegularFile == true else { continue }
            if web && !(url.path.contains("/IndexedDB/") || url.path.contains("/LocalStorage/") || ["origin", "salt"].contains(url.lastPathComponent)) { continue }
            if url.path.hasSuffix("-wal") || url.path.hasSuffix("-shm") || url.path.hasSuffix("-journal") { continue }
            result.append(url)
        }
        if let enumerationError { throw enumerationError }
        return result.sorted { $0.path < $1.path }
    }
    static func openRead(_ url: URL) throws -> OpaquePointer {
        var db: OpaquePointer?
        guard sqlite3_open_v2(url.path, &db, SQLITE_OPEN_READONLY | SQLITE_OPEN_FULLMUTEX, nil) == SQLITE_OK,
              let opened = db else { if let db { sqlite3_close(db) }; throw failure("数据库暂不可读，原件已保留") }
        sqlite3_busy_timeout(opened, 1500)
        guard sqlite3_exec(opened, "BEGIN; SELECT count(*) FROM sqlite_master;", nil, nil, nil) == SQLITE_OK else {
            sqlite3_close(opened); throw failure("数据库快照未能固定")
        }
        return opened
    }
    static func copyDatabase(_ source: OpaquePointer, to url: URL, check: () throws -> Void) throws {
        var output: OpaquePointer?
        guard sqlite3_open_v2(url.path, &output, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE, nil) == SQLITE_OK,
              let output else { if let output { sqlite3_close(output) }; throw failure("备份空间不可写") }
        defer { sqlite3_close(output) }
        guard let backup = sqlite3_backup_init(output, "main", source, "main") else { throw failure("数据库快照创建失败") }
        var finished = false
        defer { if !finished { sqlite3_backup_finish(backup) } }
        var step = SQLITE_OK, busy = 0
        repeat {
            try check()
            step = sqlite3_backup_step(backup, 256)
            if step == SQLITE_BUSY || step == SQLITE_LOCKED {
                busy += 1
                guard busy < 40 else { throw failure("数据库持续忙碌，请空闲时再备份") }
                Thread.sleep(forTimeInterval: 0.05)
            }
        } while step == SQLITE_OK || step == SQLITE_BUSY || step == SQLITE_LOCKED
        let finish = sqlite3_backup_finish(backup); finished = true
        guard step == SQLITE_DONE, finish == SQLITE_OK else { throw failure("数据库快照未完成，原件已保留") }
        guard sqlite3_exec(output, "PRAGMA journal_mode=DELETE", nil, nil, nil) == SQLITE_OK else { throw failure("快照日志归并失败") }
        var statement: OpaquePointer?
        guard sqlite3_prepare_v2(output, "PRAGMA quick_check", -1, &statement, nil) == SQLITE_OK else { throw failure("快照校验失败") }
        defer { sqlite3_finalize(statement) }
        guard sqlite3_step(statement) == SQLITE_ROW, let text = sqlite3_column_text(statement, 0),
              String(cString: text) == "ok", sqlite3_step(statement) == SQLITE_DONE else { throw failure("快照数据库校验未通过") }
        // Check actual referenced WebKit external blobs, not merely copied file counts.
        var table: OpaquePointer?
        if sqlite3_prepare_v2(output, "SELECT fileName FROM BlobFiles", -1, &table, nil) == SQLITE_OK {
            defer { sqlite3_finalize(table) }
            var row = sqlite3_step(table)
            while row == SQLITE_ROW {
                guard let text = sqlite3_column_text(table, 0) else { throw failure("媒体索引异常") }
                let name = String(cString: text)
                guard !name.isEmpty, name == URL(fileURLWithPath: name).lastPathComponent,
                      FileManager.default.fileExists(atPath: url.deletingLastPathComponent().appendingPathComponent(name).path) else {
                    throw failure("数据库引用的媒体原件缺失，未认证完整备份")
                }
                row = sqlite3_step(table)
            }
            guard row == SQLITE_DONE else { throw failure("媒体索引校验失败") }
        }
    }
    static func create(library: URL, store: URL, webRoot: URL, extras: [URL], destination: URL,
                       owner: String, check: () throws -> Void, progress: (Int, Int) -> Void) throws {
        let files = FileManager.default
        guard UUID(uuidString: owner)?.uuidString.lowercased() == owner,
              !files.fileExists(atPath: destination.path) else { throw failure("备份位置已有内容，未覆盖") }
        _ = try checked(store, inside: library); _ = try checked(webRoot, inside: library)
        let core = store.appendingPathComponent("__core_state.json")
        let original = try Data(contentsOf: checked(core, inside: library))
        guard let record = try JSONSerialization.jsonObject(with: original) as? [String: Any],
              let json = record["json"] as? String,
              let state = try JSONSerialization.jsonObject(with: Data(json.utf8)) as? [String: Any],
              state["_deviceSyncOwner"] as? String == owner else { throw failure("当前账号与主存档不一致，未备份") }
        let list = try inventory(store, library: library, web: false) + inventory(webRoot, library: library, web: true) + extras
        let estimated = try list.reduce(Int64(0)) { sum, url in
            sum + ((try files.attributesOfItem(atPath: url.path)[.size] as? NSNumber)?.int64Value ?? 0)
        }
        if let available = try library.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]).volumeAvailableCapacityForImportantUsage,
           available < estimated * 3 + 1024 * 1024 * 1024 { throw failure("独立备份空间不足，原件已保留；请预留副本和压缩包空间") }
        guard list.contains(where: { $0.lastPathComponent == "IndexedDB.sqlite3" }) else { throw failure("当前账号媒体数据库未找到") }
        var readers: [String: OpaquePointer] = [:]
        defer { for db in readers.values { sqlite3_exec(db, "ROLLBACK", nil, nil, nil); sqlite3_close(db) } }
        for url in list where url.pathExtension == "sqlite3" {
            _ = try checked(url, inside: library); readers[url.path] = try openRead(url)
        }
        try check()
        guard try Data(contentsOf: core) == original else { throw failure("存档正在变化，请空闲时重新生成备份") }
        try files.createDirectory(at: destination, withIntermediateDirectories: false)
        var success = false
        defer { if !success { try? files.removeItem(at: destination) } }
        var rows: [[String: Any]] = []
        // External files first: copyItem uses a local copy, never a hard link to mutable originals.
        let ordered = list.filter { readers[$0.path] == nil } + list.filter { readers[$0.path] != nil }
        for (index, url) in ordered.enumerated() {
            try check(); _ = try checked(url, inside: library)
            let relative = "Library/" + url.standardizedFileURL.path.dropFirst(library.standardizedFileURL.path.count + 1)
            let target = destination.appendingPathComponent(String(relative))
            try files.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
            if let db = readers[url.path] { try copyDatabase(db, to: target, check: check) }
            else {
                let before = try digest(url, check: check)
                try files.copyItem(at: url, to: target)
                guard try digest(target, check: check) == before, try digest(url, check: check) == before else { throw failure("媒体文件在复制时变化，未认证完整备份") }
            }
            try files.setAttributes([.posixPermissions: 0o600], ofItemAtPath: target.path)
            let bytes = (try files.attributesOfItem(atPath: target.path)[.size] as? NSNumber)?.int64Value ?? 0
            rows.append(["path": String(relative), "bytes": bytes, "sha256": try digest(target, check: check)])
            progress(index + 1, ordered.count)
        }
        try check()
        guard try Data(contentsOf: core) == original else { throw failure("备份期间主存档变化，请空闲时重新生成") }
        let currentFiles = try inventory(store, library: library, web: false) + inventory(webRoot, library: library, web: true) + extras
        guard Set(currentFiles.map(\.path)) == Set(list.map(\.path)) else {
            throw failure("备份期间媒体清单变化，请空闲时重新生成")
        }
        // Detect an overwrite after an earlier non-database file was copied.
        for url in ordered where readers[url.path] == nil {
            let relative = "Library/" + url.standardizedFileURL.path.dropFirst(library.standardizedFileURL.path.count + 1)
            guard try digest(url, check: check) == rows.first(where: { $0["path"] as? String == String(relative) })?["sha256"] as? String else {
                throw failure("备份源变化，未认证完整备份")
            }
        }
        let proof: [String: Any] = ["format": "smallphone-primary-preservation-v1", "verified": true,
            "owner": owner, "capturedAt": Date().timeIntervalSince1970 * 1000,
            "source": "readonly-sqlite-snapshot", "files": rows,
            "purpose": "独立原库保全，不是普通JSON导入文件；历史缺失媒体仍需单独检查"]
        try JSONSerialization.data(withJSONObject: proof, options: [.sortedKeys]).write(
            to: destination.appendingPathComponent("backup-manifest.json"), options: [.atomic])
        success = true
    }
}

// One foreground-only job for the entire App, including multiple page bridges.
final class PrivateReadOnlySnapshotJobs: @unchecked Sendable {
    static let shared = PrivateReadOnlySnapshotJobs()
    private let lock = NSLock()
    private let worker = DispatchQueue(label: "com.smallphone.readonly-snapshot", qos: .utility)
    private var owner = "", token = "", phase = "idle", detail = ""
    private var done = 0, total = 0, cancelled = false
    private var capturedAt: Double = 0
    private var canRetryPreservingFailure = false
    private var directory: URL?
    private var observers: [NSObjectProtocol] = []
    private init() {
        #if os(iOS)
        for name in [UIApplication.didEnterBackgroundNotification, .smallPhoneAccountDocumentChanged] {
            observers.append(NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in self?.cancelActive() })
        }
        #endif
    }
    private func cancelActive() {
        lock.lock(); defer { lock.unlock() }
        if phase == "copying" || phase == "packaging" { cancelled = true }
    }
    func status(owner: String, token: String? = nil) throws -> [String: Any] {
        lock.lock(); defer { lock.unlock() }
        guard owner == self.owner, token == nil || token == self.token else { throw PrivateReadOnlySnapshot.failure("备份账号或任务已变化") }
        return ["ok": true, "token": self.token, "phase": phase, "done": done, "total": total, "detail": detail, "capturedAt": capturedAt, "canRetry": canRetryPreservingFailure]
    }
    func cancel(owner: String, token: String) throws {
        lock.lock(); defer { lock.unlock() }
        guard owner == self.owner, token == self.token else { throw PrivateReadOnlySnapshot.failure("备份账号或任务已变化") }
        cancelled = true
    }
    private func check() throws {
        lock.lock(); let stop = cancelled; lock.unlock()
        if stop { throw PrivateReadOnlySnapshot.failure("备份已停止；本机原件未改动") }
    }
    private func update(_ phase: String, detail: String = "", done: Int = 0, total: Int = 0) {
        lock.lock(); self.phase = phase; self.detail = detail; self.done = done; self.total = total; if phase != "failed" { canRetryPreservingFailure = false }; lock.unlock()
    }
    func begin(library: URL, store: URL, webRoot: URL, extras: [URL], owner: String, retryFailed: Bool = false) throws -> [String: Any] {
        lock.lock()
        if ["copying", "packaging", "sharing", "removing"].contains(phase) {
            let same = self.owner == owner; lock.unlock()
            guard same else { throw PrivateReadOnlySnapshot.failure("另一账号的备份尚未结束") }
            return try status(owner: owner)
        }
        let root = library.appendingPathComponent("Application Support/SmallPhoneReadOnlyBackup", isDirectory: true)
        if self.owner == owner, directory == root, phase == "ready" { lock.unlock(); return try status(owner: owner) }
        canRetryPreservingFailure = false
        var held = true
        do {
            _ = try PrivateReadOnlySnapshot.checked(root, inside: library)
            let files = FileManager.default
            let receipt = root.appendingPathComponent("job.json")
            let stage = root.appendingPathComponent("Snapshot", isDirectory: true)
            let archive = root.appendingPathComponent("SmallPhone-Independent-Backup.zip")
            if files.fileExists(atPath: root.path) {
                guard let data = try? Data(contentsOf: receipt),
                      let previous = try JSONSerialization.jsonObject(with: data) as? [String: Any],
                      previous["owner"] as? String == owner else { throw PrivateReadOnlySnapshot.failure("已有备份来源不一致，已保留且未覆盖") }
                // PRIVATE_SNAPSHOT_RETRY_PRESERVE_V1: explicit retry keeps one failed generation in place.
                if retryFailed {
                    let failed = root.appendingPathComponent("FailedSnapshot", isDirectory: true)
                    let failedReceipt = root.appendingPathComponent("FailedJob.json")
                    let failedArchive = root.appendingPathComponent("FailedArchive.zip")
                    let proof = (try? Data(contentsOf: stage.appendingPathComponent("backup-manifest.json")))
                        .flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
                    guard previous["complete"] as? Bool != true, proof?["verified"] as? Bool != true,
                          files.fileExists(atPath: stage.path) || files.fileExists(atPath: archive.path),
                          !files.fileExists(atPath: failed.path), !files.fileExists(atPath: failedReceipt.path),
                          !files.fileExists(atPath: failedArchive.path) else {
                        throw PrivateReadOnlySnapshot.failure("已有副本需要核查，未覆盖或删除；不能重复保留失败副本")
                    }
                    // Renames stay on the same volume. Partial rename failures still preserve every byte.
                    if files.fileExists(atPath: stage.path) { try files.moveItem(at: stage, to: failed) }
                    if files.fileExists(atPath: archive.path) { try files.moveItem(at: archive, to: failedArchive) }
                    try files.moveItem(at: receipt, to: failedReceipt)
                }
                if files.fileExists(atPath: stage.path) || files.fileExists(atPath: archive.path) {
                    let proofData = try? Data(contentsOf: stage.appendingPathComponent("backup-manifest.json"))
                    let proof = proofData.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
                    self.owner = owner; self.token = UUID().uuidString; directory = root; cancelled = false; capturedAt = 0
                    guard proof?["verified"] as? Bool == true, proof?["owner"] as? String == owner,
                          files.fileExists(atPath: archive.path), previous["complete"] as? Bool == true,
                          let archiveHash = previous["archiveSHA256"] as? String, archiveHash.count == 64,
                          let manifestHash = previous["manifestSHA256"] as? String else {
                        canRetryPreservingFailure = previous["complete"] as? Bool != true && proof?["verified"] as? Bool != true
                            && !files.fileExists(atPath: root.appendingPathComponent("FailedSnapshot").path)
                            && !files.fileExists(atPath: root.appendingPathComponent("FailedJob.json").path)
                            && !files.fileExists(atPath: root.appendingPathComponent("FailedArchive.zip").path)
                        phase = "failed"; detail = canRetryPreservingFailure
                            ? "上次生成中断，旧副本和原件已保留；点下面按钮即可保留失败副本并重新生成"
                            : "已有副本的完整性尚未确认，原件和已有副本均保留，未覆盖任何文件"
                        lock.unlock(); held = false; return try status(owner: owner)
                    }
                    capturedAt = (proof?["capturedAt"] as? NSNumber)?.doubleValue ?? 0
                    _ = try PrivateReadOnlySnapshot.checked(archive, inside: library)
                    self.owner = owner; self.token = UUID().uuidString; directory = root; phase = "copying"; cancelled = false
                    detail = "正在校验已有独立备份"; lock.unlock(); held = false
                    worker.async { [self] in
                        do {
                            guard try PrivateReadOnlySnapshot.digest(archive, check: { try self.check() }) == archiveHash,
                                  try PrivateReadOnlySnapshot.digest(stage.appendingPathComponent("backup-manifest.json")) == manifestHash else {
                                throw PrivateReadOnlySnapshot.failure("已有备份文件校验不一致，已保留且未覆盖")
                            }
                            try check(); update("ready", detail: "已有独立备份校验通过；这是生成时的固定副本")
                        } catch { update("failed", detail: error.localizedDescription) }
                    }
                    return try status(owner: owner)
                }
            }
            try files.createDirectory(at: root, withIntermediateDirectories: true)
            try files.setAttributes([.posixPermissions: 0o700], ofItemAtPath: root.path)
            #if os(iOS)
            try files.setAttributes([.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: root.path)
            #endif
            var values = URLResourceValues(); values.isExcludedFromBackup = true; var excluded = root; try excluded.setResourceValues(values)
            try JSONSerialization.data(withJSONObject: ["owner": owner, "purpose": "readonly-independent-backup"]).write(to: receipt, options: .atomic)
            self.owner = owner; token = UUID().uuidString; directory = root; phase = "copying"; detail = "正在生成固定副本，请保持前台并暂停聊天"; cancelled = false; done = 0; total = 0; capturedAt = 0
            lock.unlock(); held = false
            worker.async { [self] in
                do {
                    try PrivateReadOnlySnapshot.create(library: library, store: store, webRoot: webRoot, extras: extras,
                        destination: stage, owner: owner, check: { try self.check() },
                        progress: { self.update("copying", detail: "正在校验存档和媒体原件", done: $0, total: $1) })
                    let proof = try JSONSerialization.jsonObject(with: Data(contentsOf: stage.appendingPathComponent("backup-manifest.json"))) as? [String: Any]
                    lock.lock(); capturedAt = (proof?["capturedAt"] as? NSNumber)?.doubleValue ?? 0; lock.unlock()
                    try check(); update("packaging", detail: "固定副本已生成，正在打包")
                    var coordinationError: NSError?, copyError: Error?
                    NSFileCoordinator().coordinate(readingItemAt: stage, options: .forUploading, error: &coordinationError) { zipped in
                        do { try self.check(); try files.copyItem(at: zipped, to: archive) } catch { copyError = error }
                    }
                    if let error = coordinationError ?? (copyError as NSError?) { throw error }
                    try check()
                    guard files.fileExists(atPath: archive.path) else { throw PrivateReadOnlySnapshot.failure("备份压缩文件未生成") }
                    try files.setAttributes([.posixPermissions: 0o600], ofItemAtPath: archive.path)
                    let archiveHash = try PrivateReadOnlySnapshot.digest(archive, check: { try self.check() })
                    let manifestHash = try PrivateReadOnlySnapshot.digest(stage.appendingPathComponent("backup-manifest.json"))
                    try check()
                    try JSONSerialization.data(withJSONObject: ["owner": owner, "purpose": "readonly-independent-backup", "complete": true,
                        "archiveSHA256": archiveHash, "manifestSHA256": manifestHash]).write(to: receipt, options: .atomic)
                    update("ready", detail: "独立备份已生成；请点保存，尚未复制到手机外")
                } catch {
                    // A completed fixed snapshot is evidence; packaging failure never removes it.
                    update("failed", detail: error is CocoaError ? "备份读取或空间不足，原件已保留" : error.localizedDescription)
                }
            }
            return try status(owner: owner)
        } catch { if held { lock.unlock() }; throw error }
    }
    func archive(owner: String, token: String, beginSharing: Bool = false) throws -> URL {
        lock.lock(); defer { lock.unlock() }
        guard owner == self.owner, token == self.token, phase == "ready", let directory else {
            throw PrivateReadOnlySnapshot.failure("独立备份尚未完成")
        }
        if beginSharing { phase = "sharing" }
        return directory.appendingPathComponent("SmallPhone-Independent-Backup.zip")
    }
    func finishSharing(owner: String, token: String) {
        lock.lock(); defer { lock.unlock() }
        if self.owner == owner, self.token == token, phase == "sharing" { phase = "ready" }
    }
    // Explicit user cleanup of this generated copy only; no caller-supplied path is accepted.
    func remove(owner: String, token: String, confirmed: Bool) throws {
        lock.lock(); defer { lock.unlock() }
        guard confirmed, self.owner == owner, self.token == token,
              ["ready", "failed"].contains(phase), let directory,
              directory.lastPathComponent == "SmallPhoneReadOnlyBackup",
              directory.deletingLastPathComponent().lastPathComponent == "Application Support",
              let receipt = try JSONSerialization.jsonObject(with: Data(contentsOf: directory.appendingPathComponent("job.json"))) as? [String: Any],
              receipt["owner"] as? String == owner else { throw PrivateReadOnlySnapshot.failure("副本移除尚未确认或任务仍在使用") }
        phase = "removing"; detail = "正在移除这次生成的本机副本，原存档保留"
        worker.async { [self] in
            do { try FileManager.default.removeItem(at: directory); lock.lock(); capturedAt = 0; lock.unlock(); update("idle", detail: "本机备份副本已移除；原存档保留，可重新生成") }
            catch { update("failed", detail: "副本未能移除，已保留") }
        }
    }
}

// PRIVATE_NATIVE_CAS_GLOBAL_QUEUE_V1: all page bridges serialize the complete read/compare/write transaction.
enum PrivateNativeStorageWork {
    nonisolated static let shared = DispatchQueue(label: "com.smallphone.private-storage", qos: .utility)
}

@MainActor
final class PhoneNativeBridge: NSObject, WKScriptMessageHandler {
    static let handlerName = "smallPhoneNative"
    static let contractVersion = 42
    static let roleCallActiveDefaultsKey =
        "smallPhone.roleCallActive.v1"

    weak var webView: WKWebView? {
        didSet {
            for request in mcpNetworkRequests.values { request.cancel() }
            mcpNetworkRequests.removeAll()
            for card in officialCardViews.values { card.dispose() }
            officialCardViews.removeAll()
            ScreenShareCoordinator.shared.attach(to: webView)
            CallPictureInPictureController.shared.attach(to: webView)
        }
    }
    func resetOfficialCards() {
        for card in officialCardViews.values { card.dispose() }
        officialCardViews.removeAll()
    }
    var openDeviceManagement: (() -> Void)?
    private let nativeSpeech = NativeSpeechRecognitionController()
    private let robotSpeech = RobotFileSpeechRecognizer()
    private lazy var homeKitLights = HomeKitLightBridge.shared
    private lazy var homeKitClimates = HomeKitClimateBridge.shared
    private lazy var homeKitLocks: HomeKitLockBridge = {
        let bridge = HomeKitLockBridge.shared
        bridge.eventHandler = { [weak self] event in
            self?.emitHomeKitLockEvent(event)
        }
        return bridge
    }()
    private let storageQueue = PrivateNativeStorageWork.shared
    private struct NativeStorageReadSession {
        let data: Data
        let expiresAt: TimeInterval
        let scope: PrivateNativeStorageScope
    }
    // Access is serialized exclusively by storageQueue. Keeping this outside
    // MainActor prevents a multi-megabyte restored core from bouncing through
    // the UI actor between bounded bridge chunks.
    nonisolated(unsafe) private var storageReadSessions:
        [String: NativeStorageReadSession] = [:]
    private var legacyStorageOwnerCaptured = false
    private var legacyStorageOwner: String?
    private var legacyStorageNamespaceReady = false

    override init() {
        super.init()
        captureLegacyStorageOwnerIfNeeded()
    }

    private func captureLegacyStorageOwnerIfNeeded() {
        guard !legacyStorageNamespaceReady else { return }
        if !legacyStorageOwnerCaptured {
            legacyStorageOwnerCaptured = true
            if let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first,
               let recorded = PrivateNativeStorageNamespace.recordedLegacyOwner(support: support) {
                legacyStorageOwner = recorded == "Guest" ? nil : recorded
            } else { legacyStorageOwner = loadPrivateAccountSession()?.userID }
        }
        // Persist the first identity before a later login can recreate the bridge with another account.
        if let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first,
           let scope = PrivateNativeStorageScope(owner: legacyStorageOwner, epoch: 0) {
            do {
                _ = try PrivateNativeStorageNamespace.directory(support: support, scope: scope, legacyOwner: legacyStorageOwner)
                legacyStorageNamespaceReady = true
            } catch { legacyStorageNamespaceReady = false }
        }
    }

    func accountWebsiteDataStore() -> WKWebsiteDataStore {
        captureLegacyStorageOwnerIfNeeded()
        guard legacyStorageNamespaceReady else { return .nonPersistent() }
        guard let identifier = PrivateNativeWebsiteStoreIdentity.identifier(
            owner: loadPrivateAccountSession()?.userID, legacyOwner: legacyStorageOwner
        ) else { return .default() }
        if #available(iOS 17.0, *) { return WKWebsiteDataStore(forIdentifier: identifier) }
        // Older unsupported systems must never fall back to another account's default store.
        return .nonPersistent()
    }

    func publicAccountBootstrapScript() -> String {
        captureLegacyStorageOwnerIfNeeded()
        let owner = (loadPrivateAccountSession()?.userID).flatMap { UUID(uuidString: $0)?.uuidString.lowercased() } ?? ""
        let legacy = legacyStorageOwner.flatMap { UUID(uuidString: $0)?.uuidString.lowercased() } ?? "guest"
        let identity: [String: Any] = ["userId": owner, "legacyOwner": legacy, "platform": "iOS", "storageReady": legacyStorageNamespaceReady]
        guard let data = try? JSONSerialization.data(withJSONObject: identity),
              let json = String(data: data, encoding: .utf8) else { return "" }
        return """
        (()=>{const identity=Object.freeze(\(json));Object.defineProperty(window,'__SMALL_PHONE_NATIVE_ACCOUNT__',{value:identity,writable:false,configurable:false});Object.defineProperty(window,'__SMALL_PHONE_LEGACY_OWNER__',{value:identity.legacyOwner,writable:false,configurable:false});})();
        """
    }

    private func currentNativeStorageScope() -> PrivateNativeStorageScope? {
        PrivateNativeStorageScope(owner: loadPrivateAccountSession()?.userID, epoch: privateAccountEpoch)
    }

    private func nativeStorageReplyAllowed(_ scope: PrivateNativeStorageScope?) -> Bool {
        scope == nil || scope == currentNativeStorageScope()
    }
    private var pendingSpeechEvents: [[String: Any]] = []
    // NATIVE_IMAGE_PICKER_V1: photos picked for the sticker store, kept until the web side has read them.
    private var pickedImages: (session: String, items: [(mime: String, data: Data)])?
    private var pickImagesDelegate: PickedImagesDelegate?
    // MCP_OFFICIAL_NATIVE_V1: user-authorized views have no SmallPhone system bridge.
    private var officialCardViews: [String: PrivateMCPCardView] = [:]
    private var mcpNetworkRequests: [String: PrivateMCPNetworkRequest] = [:]
    private var visionBackgroundTasks: [String: UIBackgroundTaskIdentifier] = [:]

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.name == Self.handlerName,
              let payload = message.body as? [String: Any],
              let action = payload["action"] as? String else {
            return
        }

        if action == "diagnostics.append" {
            let diagnostic = payload["payload"] as? [String: Any] ?? [:]
            SmallPhoneDiagnosticsStore.appendScriptPayload(diagnostic)
            return
        }

        guard let requestID = payload["requestId"] as? String else {
            return
        }

        switch action {
        case "diagnostics.read":
            reply(
                requestID: requestID,
                result: [
                    "text": SmallPhoneDiagnosticsStore.recentText(limit: 80),
                    "bounded": true,
                    "maximumBytes": 256 * 1_024
                ]
            )
        case "diagnostics.clear":
            SmallPhoneDiagnosticsStore.clear()
            reply(requestID: requestID, result: ["cleared": true])
        case "recovery.launch.peek":
            reply(
                requestID: requestID,
                result: [
                    "requested": SmallPhoneRecoveryLaunchStore.isRequested()
                ]
            )
        case "recovery.launch.ack":
            SmallPhoneRecoveryLaunchStore.acknowledge()
            reply(requestID: requestID, result: ["acknowledged": true])
        case "bridge.info":
            reply(
                requestID: requestID,
                result: [
                    "contractVersion": Self.contractVersion,
                    "appKind": "private-small-phone",
                    "isBundledApp": true
                ]
            )
        // CODE_GAME_WINDOW_V1: additive entry; existing bridge permissions stay unchanged.
        case "code.game.open":
            guard message.frameInfo.isMainFrame,
                  let arguments = payload["payload"] as? [String: Any],
                  let html = arguments["html"] as? String,
                  !html.isEmpty, html.utf8.count <= 2_000_000 else {
                reply(requestID: requestID, error: "invalid_game_document")
                return
            }
            var presenter = webView?.window?.rootViewController
            while let next = presenter?.presentedViewController { presenter = next }
            guard let presenter else {
                reply(requestID: requestID, error: "no_presenter")
                return
            }
            let game = PrivateCodeGameController(html: html, title: arguments["name"] as? String ?? "小游戏", hideTitleBar: arguments["hideTitleBar"] as? Bool ?? false)
            let navigation = UINavigationController(rootViewController: game)
            navigation.modalPresentationStyle = .fullScreen
            presenter.present(navigation, animated: true)
            reply(requestID: requestID, result: ["opened": true])
        case "native.management.open":
            openDeviceManagement?()
            reply(requestID: requestID, result: ["opened": true])
        case "appearance.statusBar":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let requested = arguments["theme"] as? String ?? "black"
            let allowed = Set(["black", "pink", "blue", "gray", "white"])
            let theme = allowed.contains(requested) ? requested : "black"
            let rawColor = arguments["color"] as? String ?? ""
            let color = rawColor.range(of: "^#[0-9a-fA-F]{6}$", options: .regularExpression) != nil ? rawColor : ""
            let previous = UserDefaults.standard.string(forKey: "smallPhone.statusBarTheme.v1") ?? "black"
            let previousColor = UserDefaults.standard.string(forKey: "smallPhone.statusBarColor.v1") ?? ""
            UserDefaults.standard.set(theme, forKey: "smallPhone.statusBarTheme.v1")
            UserDefaults.standard.set(color, forKey: "smallPhone.statusBarColor.v1")
            if previous != theme || previousColor != color {
                NotificationCenter.default.post(name: .smallPhoneStatusBarThemeChanged, object: nil, userInfo: ["theme": theme, "color": color])
            }
            reply(requestID: requestID, result: ["theme": theme, "color": color])
        case "tasknotes.reminders":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let rows = arguments["items"] as? [[String: Any]] ?? []
            Task { [weak self] in
                let count = await Self.syncTaskNoteReminders(rows)
                self?.reply(requestID: requestID, result: ["scheduled": count])
            }
        case "alarm.sync":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performAlarmSync(requestID: requestID, arguments: arguments)
        case "location.current":
            performNativeLocation(requestID: requestID)
        case "shortcut.tools.configure", "shortcut.run", "shortcut.test", "shortcut.status", "share.configure", "share.status", "share.pending", "share.pending.ack":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            Task { @MainActor [weak self] in
                guard let self else { return }
                do {
                    let encoded = try JSONSerialization.data(withJSONObject: arguments)
                    switch action {
                    case "shortcut.tools.configure":
                        try await PrivateShortcutStore.shared.configureTools(encoded)
                        self.reply(requestID: requestID, result: ["configured": true])
                    case "shortcut.run", "shortcut.test":
                        guard UIApplication.shared.applicationState == .active else { throw CheckInError("请回到小手机后运行这条系统快捷指令") }
                        let launch = try await PrivateShortcutStore.shared.beginTool(encoded, test: action == "shortcut.test")
                        let opened = await UIApplication.shared.open(launch.url)
                        if !opened { try await PrivateShortcutStore.shared.launchFailed(launch.id) }
                        self.reply(requestID: requestID, result: ["runId": launch.id, "opened": opened])
                    case "shortcut.status":
                        let result = try await PrivateShortcutStore.shared.toolStatus(arguments["id"] as? String ?? "", scope: arguments["scope"] as? String ?? "")
                        self.reply(requestID: requestID, result: try JSONSerialization.jsonObject(with: result) as? [String: Any])
                    case "share.configure":
                        if arguments["enabled"] as? Bool != false { await PrivateShortcutStore.ensureReplyCategory() }
                        let result = try await PrivateShortcutStore.shared.configureShare(encoded)
                        var value = try JSONSerialization.jsonObject(with: result) as? [String: Any] ?? [:]
                        if arguments["enabled"] as? Bool != false {
                            let granted = try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge])
                            value["notificationsAllowed"] = granted
                            if granted { UIApplication.shared.registerForRemoteNotifications() }
                        }
                        self.reply(requestID: requestID, result: value)
                    case "share.status":
                        let result = try await PrivateShortcutStore.shared.shareStatus()
                        let value = try JSONSerialization.jsonObject(with: result) as? [String: Any] ?? [:]
                        SmallPhoneDiagnosticsStore.append("shortcut.reply-status", fields: ["registered": value["replyActionRegistered"] as? Bool ?? false, "latest": value["latestReplyStatus"] as? String ?? "unknown"])
                        self.reply(requestID: requestID, result: value)
                    case "share.pending":
                        let result = try await PrivateShortcutStore.shared.pendingShare(scope: arguments["scope"] as? String ?? "")
                        self.reply(requestID: requestID, result: try JSONSerialization.jsonObject(with: result) as? [String: Any])
                    default:
                        let removed = try await PrivateShortcutStore.shared.acknowledgePending(arguments["id"] as? String ?? "", scope: arguments["scope"] as? String ?? "")
                        self.reply(requestID: requestID, result: ["removed": removed])
                    }
                } catch { self.reply(requestID: requestID, error: error.localizedDescription) }
            }
        case "checkin.configure", "checkin.openers.set":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let config = CheckInStore.Configuration(
                enabled: arguments["enabled"] as? Bool ?? false,
                account: arguments["account"] as? String ?? "",
                cid: arguments["cid"] as? String ?? "",
                scope: arguments["scope"] as? String ?? "",
                lines: arguments["lines"] as? [String] ?? [],
                mode: arguments["mode"] as? String,
                want: (arguments["want"] as? NSNumber)?.intValue,
                wantAt: (arguments["wantAt"] as? NSNumber)?.doubleValue,
                planAt: (arguments["planAt"] as? NSNumber)?.doubleValue,
                plans: (arguments["plans"] as? [NSNumber])?.map { $0.doubleValue }
            )
            Task { [weak self] in
                let count = await CheckInStore.shared.configure(config)
                self?.reply(requestID: requestID, result: ["count": count, "configured": true])
            }
        case "checkin.take":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performCheckInTake(requestID: requestID, scope: arguments["scope"] as? String ?? "")
        case "checkin.ack":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let id = arguments["id"] as? String ?? ""
            let scope = arguments["scope"] as? String ?? ""
            Task { [weak self] in
                let removed = await CheckInStore.shared.remove(id: id, scope: scope)
                self?.reply(requestID: requestID, result: ["removed": removed])
            }
        case "media.resolveBilibiliShort":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performBilibiliShortResolve(
                requestID: requestID,
                arguments: arguments
            )
        case "media.photo.save":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performPhotoSave(requestID: requestID, arguments: arguments)
        case "media.pickImages":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performPickImages(requestID: requestID, arguments: arguments)
        case "media.pickImages.read":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performPickImagesRead(requestID: requestID, arguments: arguments)
        case "media.pickImages.clear":
            pickedImages = nil
            reply(requestID: requestID, result: ["cleared": true])
        case "device.snapshot":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performLocalDeviceSnapshot(
                requestID: requestID,
                arguments: arguments
            )
        case "device.autoUnlock":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let externalID = arguments["externalAppId"] as? String ?? ""
            let unlockAt = (arguments["unlockAt"] as? NSNumber)?.doubleValue ?? 0
            Task { @MainActor [weak self] in
                let scheduled = !externalID.isEmpty && unlockAt > 0 && CompanionSyncService.shared
                    .scheduleAutoUnlock(externalID: externalID, at: Date(timeIntervalSince1970: unlockAt / 1_000))
                self?.reply(requestID: requestID, result: ["scheduled": scheduled])
            }
        case "device.command":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performLocalDeviceCommand(
                requestID: requestID,
                arguments: arguments
            )
        case "homekit.lights.snapshot":
            homeKitLights.snapshot { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.light.command":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            homeKitLights.command(arguments: arguments) { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.climates.snapshot":
            homeKitClimates.snapshot { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.climate.command":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            homeKitClimates.command(arguments: arguments) { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.locks.snapshot":
            homeKitLocks.snapshot { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.lock.command":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            homeKitLocks.command(arguments: arguments) { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.locks.events":
            homeKitLocks.events { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "homekit.locks.events.ack":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            homeKitLocks.acknowledgeEvents(arguments: arguments) { [weak self] result in
                self?.reply(requestID: requestID, result: result)
            }
        case "license.request":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performLicenseRequest(requestID: requestID, arguments: arguments)
        case "account.status", "account.password.signup",
             "account.password.signin",
             "account.signout", "account.backup.info", "account.backup.capabilities", "account.sync", "account.mcp",
             "account.backup.upload", "account.backup.restore",
             "account.backup.file.begin", "account.backup.file.chunk",
             "account.backup.file.commit", "account.backup.file.progress",
             "account.backup.file.abort",
             "companion.controller.claim":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performPrivateAccountAction(
                requestID: requestID,
                action: action,
                arguments: arguments
            )
        case "robot.speech.transcribe":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            robotSpeech.transcribe(arguments["audio"] as? String ?? "") { [weak self] result in
                switch result {
                case .success(let text): self?.reply(requestID: requestID, result: ["text": text])
                case .failure(let error): self?.reply(requestID: requestID, error: error.localizedDescription)
                }
            }
        case "speech.start":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performSpeechStart(requestID: requestID, arguments: arguments)
        case "speech.pause":
            nativeSpeech.pause()
            reply(requestID: requestID, result: ["paused": true])
        case "speech.resume":
            do {
                try nativeSpeech.resume()
                reply(requestID: requestID, result: ["resumed": true])
            } catch {
                reply(requestID: requestID, error: "native_speech_resume_failed")
            }
        case "speech.rebuild":
            do {
                try nativeSpeech.rebuild()
                reply(requestID: requestID, result: ["rebuilt": true])
            } catch {
                reply(requestID: requestID, error: "native_speech_rebuild_failed")
            }
        case "speech.stop", "speech.abort":
            nativeSpeech.stop(notify: false)
            reply(requestID: requestID, result: ["stopped": true])
        case "speech.pending":
            let events = pendingSpeechEvents
            pendingSpeechEvents.removeAll(keepingCapacity: true)
            reply(requestID: requestID, result: ["events": events])
        case "screenShare.start", "screenShare.stopPrompt":
            let opened = ScreenShareCoordinator.shared.presentSystemPicker()
            reply(requestID: requestID, result: ["pickerPresented": opened])
        case "screenShare.stop":
            ScreenShareCoordinator.shared.requestStop()
            reply(requestID: requestID, result: ["stopRequested": true])
        case "screenShare.robot.configure":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let configured = ScreenShareCoordinator.shared.configureRobotUpload(
                url: arguments["url"] as? String,
                token: arguments["token"] as? String
            )
            reply(requestID: requestID, result: ["configured": configured])
        case "screenShare.robot.clear":
            ScreenShareCoordinator.shared.clearRobotUpload()
            reply(requestID: requestID, result: ["cleared": true])
        case "screenShare.robot.status":
            reply(requestID: requestID, result: ScreenShareCoordinator.shared.robotUploadStatus())
        case "screenShare.status":
            reply(requestID: requestID, result: ScreenShareCoordinator.shared.status())
        case "screenShare.frame":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let frozenToken = arguments["token"] as? String
            guard let dataURL = ScreenShareCoordinator.shared.latestFrameDataURL(
                frozenToken: frozenToken
            ) else {
                reply(requestID: requestID, error: "screen_share_frame_unavailable")
                return
            }
            reply(requestID: requestID, result: ["dataURL": dataURL])
        case "screenShare.realtime.frame":
            guard let frozen = ScreenShareCoordinator.shared.freezeLatestFrame(),
                  let token = frozen["screenFrameToken"] as? String,
                  let dataURL = ScreenShareCoordinator.shared.latestFrameDataURL(
                      frozenToken: token
                  ) else {
                reply(requestID: requestID, error: "screen_share_frame_unavailable")
                return
            }
            beginVisionBackgroundTask(token: token)
            reply(
                requestID: requestID,
                result: [
                    "dataURL": dataURL,
                    "token": token,
                    "sequence": frozen["screenFrameSequence"] as? Int ?? 0,
                    "frameAt": frozen["screenFrameAt"] as? Double ?? 0,
                    "source": frozen["screenFrameSource"] as? String ?? "latest"
                ]
            )
        case "screenShare.vision.complete":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let token = arguments["token"] as? String ?? ""
            finishVisionBackgroundTask(token: token)
            reply(requestID: requestID, result: ["finished": true])
        case "call.pip.start":
            UserDefaults.standard.set(
                true,
                forKey: Self.roleCallActiveDefaultsKey
            )
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let name = arguments["name"] as? String ?? "角色"
            let kind = arguments["kind"] as? String ?? "video"
            let subtitle = arguments["subtitle"] as? String ?? ""
            let subtitleWho = arguments["subtitleWho"] as? String ?? "them"
            let subtitleMotion = arguments["subtitleMotion"] as? [String: Any] ?? [:]
            let sharing = arguments["screenSharing"] as? Bool ?? false
            let supported = CallPictureInPictureController.shared.start(
                name: name,
                kind: kind,
                subtitle: subtitle,
                subtitleWho: subtitleWho,
                subtitleMotion: subtitleMotion
            )
            CallPictureInPictureController.shared.update(
                name: name,
                kind: kind,
                subtitle: subtitle,
                subtitleWho: subtitleWho,
                subtitleMotion: subtitleMotion,
                screenSharing: sharing
            )
            reply(requestID: requestID, result: ["supported": supported])
        case "call.pip.update":
            UserDefaults.standard.set(
                true,
                forKey: Self.roleCallActiveDefaultsKey
            )
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            CallPictureInPictureController.shared.update(
                name: arguments["name"] as? String ?? "角色",
                kind: arguments["kind"] as? String ?? "video",
                subtitle: arguments["subtitle"] as? String ?? "",
                subtitleWho: arguments["subtitleWho"] as? String ?? "them",
                subtitleMotion: arguments["subtitleMotion"] as? [String: Any] ?? [:],
                screenSharing: arguments["screenSharing"] as? Bool ?? false
            )
            reply(requestID: requestID, result: ["updated": true])
        case "call.pip.end":
            UserDefaults.standard.set(
                false,
                forKey: Self.roleCallActiveDefaultsKey
            )
            CallPictureInPictureController.shared.end()
            reply(requestID: requestID, result: ["ended": true])
        case "call.audio.play":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            guard let base64 = arguments["base64"] as? String,
                  let data = Data(base64Encoded: base64) else {
                reply(requestID: requestID, error: "invalid_call_audio")
                return
            }
            let volume = Float(arguments["volume"] as? Double ?? 1)
            let mime = arguments["mime"] as? String ?? "audio/mpeg"
            let mixMode = arguments["mixMode"] as? String ?? "call"
            let mixWithMedia = mixMode == "cinema" || mixMode == "screenShare" || mixMode == "camera"
            CallPictureInPictureController.shared.playAudio(
                data: data,
                mime: mime,
                volume: volume,
                mixWithMedia: mixWithMedia,
                preserveCurrentSession: mixWithMedia
            ) { [weak self] success in
                self?.reply(requestID: requestID, result: ["played": success])
            }
        case "call.audio.stop":
            CallPictureInPictureController.shared.stopAudio()
            reply(requestID: requestID, result: ["stopped": true])
        // MCP_NATIVE_HTTP_V1: separately authorized transport, never a general URL proxy.
        case "mcp.http.request":
            guard message.frameInfo.isMainFrame, message.webView === webView,
                  webView?.url?.isFileURL == true,
                  let arguments = payload["payload"] as? [String: Any],
                  let id = arguments["id"] as? String, id.hasPrefix("mcpnet"), id.count <= 80,
                  mcpNetworkRequests[id] == nil, mcpNetworkRequests.count < 4 else {
                reply(requestID: requestID, error: "mcp_invalid_request"); return
            }
            let owner = message.webView
            do {
                let request = try PrivateMCPNetworkRequest(arguments: arguments) { [weak self, weak owner] result, error in
                    Task { @MainActor [weak self, weak owner] in
                        guard let self else { return }
                        self.mcpNetworkRequests.removeValue(forKey: id)
                        guard self.webView === owner else { return }
                        if let result { self.reply(requestID: requestID, result: result) }
                        else { self.reply(requestID: requestID, error: error ?? "mcp_network_failed") }
                    }
                }
                mcpNetworkRequests[id] = request
                request.start()
            } catch { reply(requestID: requestID, error: "mcp_invalid_destination_or_payload") }
        case "mcp.http.cancel":
            guard message.frameInfo.isMainFrame, message.webView === webView,
                  webView?.url?.isFileURL == true,
                  let arguments = payload["payload"] as? [String: Any],
                  let id = arguments["id"] as? String else {
                reply(requestID: requestID, error: "mcp_invalid_request"); return
            }
            mcpNetworkRequests.removeValue(forKey: id)?.cancel()
            reply(requestID: requestID, result: ["cancelled": true])
        case "mcp.card.sync":
            guard message.frameInfo.isMainFrame, message.webView === webView,
                  let arguments = payload["payload"] as? [String: Any],
                  let views = arguments["views"] as? [[String: Any]], views.count <= 16,
                  let host = webView, let parent = host.superview else {
                reply(requestID: requestID, error: "invalid_card_container"); return
            }
            let ids = Set(views.compactMap { $0["id"] as? String })
            for id in Array(officialCardViews.keys) where !ids.contains(id) {
                officialCardViews.removeValue(forKey: id)?.dispose()
            }
            for item in views {
                guard let id = item["id"] as? String, id.hasPrefix("mcpv"),
                      id.count == 24, id.dropFirst(4).allSatisfy({ $0.isHexDigit }),
                      let html = item["html"] as? String, html.utf8.count <= 24_000 else { continue }
                let card: PrivateMCPCardView
                if let existing = officialCardViews[id] { card = existing }
                else {
                    card = PrivateMCPCardView(id: id, host: host, html: html)
                    officialCardViews[id] = card; parent.addSubview(card)
                }
                let visible = item["visible"] as? Bool ?? false
                guard visible, let rect = item["rect"] as? [String: Double],
                      let width = item["viewportWidth"] as? Double, width.isFinite, width > 0,
                      ["x", "y", "width", "height"].allSatisfy({ rect[$0]?.isFinite == true }),
                      (rect["width"] ?? 0) >= 280, (rect["height"] ?? 0) > 0 else {
                    card.isHidden = true; continue
                }
                let scale = host.bounds.width / CGFloat(width)
                func box(_ r: [String: Double]) -> CGRect {
                    CGRect(x: CGFloat(r["x"] ?? 0) * scale, y: CGFloat(r["y"] ?? 0) * scale,
                           width: CGFloat(r["width"] ?? 0) * scale, height: CGFloat(r["height"] ?? 0) * scale)
                }
                let full = box(rect)
                let clip = (item["clip"] as? [String: Double]).map(box) ?? host.bounds
                let crop = full.intersection(clip).intersection(host.bounds)
                guard !crop.isNull, crop.width > 0, crop.height > 0 else { card.isHidden = true; continue }
                card.frame = host.convert(crop, to: parent)
                card.setContentFrame(CGRect(x: full.minX - crop.minX, y: full.minY - crop.minY,
                                            width: full.width, height: full.height))
                card.isHidden = false
            }
            reply(requestID: requestID, result: ["synced": true])
        case "mcp.card.message":
            guard message.frameInfo.isMainFrame, message.webView === webView,
                  let arguments = payload["payload"] as? [String: Any],
                  let id = arguments["id"] as? String,
                  let data = arguments["data"] as? [String: Any],
                  let card = officialCardViews[id] else {
                reply(requestID: requestID, error: "card_not_available"); return
            }
            card.receive(data)
            reply(requestID: requestID, result: ["delivered": true])
        case "music.audio.activate":
            do {
                let session = AVAudioSession.sharedInstance()
                try session.setCategory(
                    .playback,
                    mode: .default,
                    options: [.mixWithOthers]
                )
                try session.setActive(true)
                reply(requestID: requestID, result: ["activated": true])
            } catch {
                reply(requestID: requestID, error: "music_audio_unavailable")
            }
        case "storage.snapshot.begin", "storage.snapshot.status", "storage.snapshot.cancel", "storage.snapshot.save", "storage.snapshot.remove":
            guard message.frameInfo.isMainFrame, message.webView === webView, webView?.url?.isFileURL == true,
                  let scope = currentNativeStorageScope(), let owner = scope.owner,
                  let arguments = payload["payload"] as? [String: Any], arguments["owner"] as? String == owner else {
                reply(requestID: requestID, error: "invalid_snapshot_document_or_owner"); return
            }
            do {
                let jobs = PrivateReadOnlySnapshotJobs.shared, token = arguments["token"] as? String ?? ""
                switch action {
                case "storage.snapshot.begin":
                    guard UIApplication.shared.applicationState == .active,
                          let library = FileManager.default.urls(for: .libraryDirectory, in: .userDomainMask).first,
                          let store = nativeStorageDirectory(scope: scope) else { throw PrivateReadOnlySnapshot.failure("请保持小手机在前台") }
                    let identity = PrivateNativeWebsiteStoreIdentity.identifier(owner: owner, legacyOwner: legacyStorageOwner)
                    let web = PrivateNativeWebsiteStoreIdentity.snapshotDirectory(library: library, identifier: identity)
                    let accounts = library.appendingPathComponent("Application Support/SmallPhonePrivateAccounts")
                    let extras = ["sync-source.v2.json", "legacy-owner.v1"].map { accounts.appendingPathComponent($0) }
                        .filter { FileManager.default.fileExists(atPath: $0.path) }
                    reply(requestID: requestID, result: try jobs.begin(library: library, store: store, webRoot: web, extras: extras, owner: owner, retryFailed: arguments["retryFailed"] as? Bool == true))
                case "storage.snapshot.status": reply(requestID: requestID, result: try jobs.status(owner: owner, token: token))
                case "storage.snapshot.cancel":
                    try jobs.cancel(owner: owner, token: token); reply(requestID: requestID, result: ["ok": true])
                case "storage.snapshot.remove":
                    try jobs.remove(owner: owner, token: token, confirmed: arguments["confirmed"] as? Bool == true)
                    reply(requestID: requestID, result: ["ok": true])
                default:
                    var presenter = webView?.window?.rootViewController
                    while let next = presenter?.presentedViewController { presenter = next }
                    guard let presenter else { throw PrivateReadOnlySnapshot.failure("保存面板暂不可用") }
                    let archive = try jobs.archive(owner: owner, token: token, beginSharing: true)
                    let share = UIActivityViewController(activityItems: [archive], applicationActivities: nil)
                    if let popover = share.popoverPresentationController { popover.sourceView = presenter.view; popover.sourceRect = CGRect(x: presenter.view.bounds.midX, y: presenter.view.bounds.midY, width: 1, height: 1) }
                    share.completionWithItemsHandler = { [weak self] _, completed, _, error in
                        jobs.finishSharing(owner: owner, token: token)
                        Task { @MainActor in
                            self?.replyScopedStorage(scope, requestID: requestID,
                                result: ["ok": error == nil, "completed": completed, "cancelled": !completed && error == nil])
                        }
                    }
                    presenter.present(share, animated: true)
                }
            } catch { reply(requestID: requestID, error: error.localizedDescription) }
        case "storage.status":
            performStorageStatus(requestID: requestID)
        case "storage.usage":
            performStorageUsage(requestID: requestID)
        case "storage.clearWebCache":
            performClearWebCache(requestID: requestID)
        case "storage.clearTemp":
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            let olderThan = max(600, (arguments["olderThan"] as? NSNumber)?.doubleValue ?? 3600)
            performClearTemp(requestID: requestID, olderThan: olderThan)
        case "storage.get", "storage.get.chunk", "storage.get.release",
             "storage.put", "storage.delete":
            guard message.frameInfo.isMainFrame, message.webView === webView,
                  webView?.url?.isFileURL == true else {
                reply(requestID: requestID, error: "invalid_storage_document")
                return
            }
            let arguments = payload["payload"] as? [String: Any] ?? [:]
            performStorageAction(
                requestID: requestID,
                action: action,
                arguments: arguments
            )
        default:
            reply(requestID: requestID, error: "unsupported_action")
        }
    }

    private func performPhotoSave(
        requestID: String,
        arguments: [String: Any]
    ) {
        guard let dataURL = arguments["dataURL"] as? String,
              let comma = dataURL.firstIndex(of: ","),
              dataURL[..<comma].lowercased().contains(";base64"),
              let data = Data(base64Encoded: String(dataURL[dataURL.index(after: comma)...])),
              let image = UIImage(data: data) else {
            reply(requestID: requestID, error: "invalid_photo_data")
            return
        }

        let save = { [weak self] in
            PHPhotoLibrary.shared().performChanges({
                PHAssetChangeRequest.creationRequestForAsset(from: image)
            }) { success, _ in
                Task { @MainActor [weak self] in
                    if success {
                        self?.reply(
                            requestID: requestID,
                            result: ["saved": true]
                        )
                    } else {
                        self?.reply(
                            requestID: requestID,
                            error: "photo_save_failed"
                        )
                    }
                }
            }
        }

        switch PHPhotoLibrary.authorizationStatus(for: .addOnly) {
        case .authorized, .limited:
            save()
        case .notDetermined:
            PHPhotoLibrary.requestAuthorization(for: .addOnly) { status in
                Task { @MainActor [weak self] in
                    if status == .authorized || status == .limited {
                        save()
                    } else {
                        self?.reply(
                            requestID: requestID,
                            error: "photo_library_denied"
                        )
                    }
                }
            }
        default:
            reply(requestID: requestID, error: "photo_library_denied")
        }
    }

    // NATIVE_IMAGE_PICKER_V1（2026-10-18 她同意加的）：表情仓库导入用的相册选图器。
    // WKWebView 自带的文件选择会把相册里的动图转成静止 JPEG；这里用 PHPicker 并要求原始格式（.current），
    // GIF / WebP 原样交给网页，HEIC 才转成 JPEG。不需要相册读取授权。先只回传张数和格式，
    // 网页再逐张读取，图片内容走 callAsyncJavaScript 的参数，不拼进脚本源码。
    private func performPickImages(requestID: String, arguments: [String: Any]) {
        guard pickImagesDelegate == nil else {
            reply(requestID: requestID, error: "picker_busy")
            return
        }
        var presenter = webView?.window?.rootViewController
        while let next = presenter?.presentedViewController { presenter = next }
        guard let presenter else {
            reply(requestID: requestID, error: "no_presenter")
            return
        }
        let limit = max(1, min(120, (arguments["limit"] as? NSNumber)?.intValue ?? 60))
        var configuration = PHPickerConfiguration()
        configuration.filter = .images
        configuration.selectionLimit = limit
        configuration.selection = .ordered
        configuration.preferredAssetRepresentationMode = .current
        let picker = PHPickerViewController(configuration: configuration)
        let delegate = PickedImagesDelegate { [weak self] results in
            Task { @MainActor [weak self] in
                self?.finishPickImages(requestID: requestID, results: results)
            }
        }
        pickImagesDelegate = delegate
        picker.delegate = delegate
        presenter.present(picker, animated: true)
    }

    private func finishPickImages(requestID: String, results: [PHPickerResult]) {
        pickImagesDelegate = nil
        let providers = results.map(\.itemProvider)
        Task { [weak self] in
            var items: [(mime: String, data: Data)] = []
            for provider in providers {
                if let item = await Self.loadPickedImage(provider) { items.append(item) }
            }
            await MainActor.run {
                guard let self else { return }
                let session = UUID().uuidString
                self.pickedImages = items.isEmpty ? nil : (session, items)
                self.reply(
                    requestID: requestID,
                    result: [
                        "session": items.isEmpty ? "" : session,
                        "picked": results.count,
                        "items": items.map { ["mime": $0.mime, "size": $0.data.count] }
                    ]
                )
            }
        }
    }

    nonisolated private static func loadPickedImage(_ provider: NSItemProvider) async -> (mime: String, data: Data)? {
        let order: [(UTType, String)] = [
            (.gif, "image/gif"), (.webP, "image/webp"), (.png, "image/png"),
            (.jpeg, "image/jpeg"), (.heic, "image/heic"), (.image, "image/other")
        ]
        for (type, mime) in order where provider.hasItemConformingToTypeIdentifier(type.identifier) {
            let data: Data? = await withCheckedContinuation { continuation in
                provider.loadDataRepresentation(forTypeIdentifier: type.identifier) { data, _ in
                    continuation.resume(returning: data)
                }
            }
            guard let data, !data.isEmpty, data.count <= 12 * 1_024 * 1_024 else { continue }
            if mime == "image/heic" || mime == "image/other" {
                guard let image = UIImage(data: data),
                      let jpeg = image.jpegData(compressionQuality: 0.9) else { continue }
                return ("image/jpeg", jpeg)
            }
            return (mime, data)
        }
        return nil
    }

    private func performPickImagesRead(requestID: String, arguments: [String: Any]) {
        let session = arguments["session"] as? String ?? ""
        let index = (arguments["index"] as? NSNumber)?.intValue ?? -1
        guard let picked = pickedImages, picked.session == session,
              index >= 0, index < picked.items.count,
              let webView else {
            reply(requestID: requestID, error: "picked_image_missing")
            return
        }
        let item = picked.items[index]
        webView.callAsyncJavaScript(
            """
            if (window.__smallPhoneNativeReply) {
              window.__smallPhoneNativeReply({
                requestId: String(requestID),
                result: { mime: String(mime), base64: String(base64 || '') }
              });
            }
            """,
            arguments: [
                "requestID": requestID,
                "mime": item.mime,
                "base64": item.data.base64EncodedString()
            ],
            in: nil,
            in: .page,
            completionHandler: { _ in }
        )
    }

    // 快捷指令查岗截屏：一次取最早的一张。图片走 callAsyncJavaScript 的参数，
    // 不拼进脚本源码（与恢复存档同理，避免 WebKit 把几百 KB 当代码解析）。
    // TASK_NOTES_V2: a quiet banner at a task's time (not the ringing system alarm). The web side sends
    // the full list each time; earlier task reminders are replaced so a removed task never fires.
    private static func syncTaskNoteReminders(_ rows: [[String: Any]]) async -> Int {
        let center = UNUserNotificationCenter.current()
        let prefix = "small-phone-task-"
        let pending = await center.pendingNotificationRequests()
        center.removePendingNotificationRequests(withIdentifiers: pending.map(\.identifier).filter { $0.hasPrefix(prefix) })
        let now = Date().timeIntervalSince1970 * 1_000
        var count = 0
        for row in rows.prefix(40) {
            let id = String((row["id"] as? String ?? "").prefix(60))
            let at = (row["at"] as? NSNumber)?.doubleValue ?? 0
            guard !id.isEmpty, at > now, at < now + 8 * 86_400_000 else { continue }
            let content = UNMutableNotificationContent()
            content.title = String((row["title"] as? String ?? "任务便签").prefix(40))
            content.body = String((row["body"] as? String ?? "").prefix(120))
            content.sound = .default
            content.threadIdentifier = "small-phone-task-notes"
            let date = Date(timeIntervalSince1970: at / 1_000)
            let parts = Calendar.autoupdatingCurrent.dateComponents([.year, .month, .day, .hour, .minute], from: date)
            let request = UNNotificationRequest(identifier: prefix + id, content: content,
                trigger: UNCalendarNotificationTrigger(dateMatching: parts, repeats: false))
            if (try? await center.add(request)) != nil { count += 1 }
        }
        return count
    }

    private func performCheckInTake(requestID: String, scope: String) {
        Task.detached(priority: .userInitiated) { [weak self] in
            let item = await CheckInStore.shared.oldest(scope: scope)
            await MainActor.run {
                guard let self, let webView = self.webView else { return }
                guard let item else {
                    self.reply(requestID: requestID, result: ["found": false])
                    return
                }
                webView.callAsyncJavaScript(
                    """
                    if (window.__smallPhoneNativeReply) {
                      window.__smallPhoneNativeReply({
                        requestId: String(requestID),
                        result: {
                          found: true,
                          id: String(id),
                          at: Number(at) || 0,
                          account: String(account),
                          cid: String(cid),
                          scope: String(scope),
                          mime: 'image/jpeg',
                          line: String(line || ''),
                          base64: String(base64 || '')
                        }
                      });
                    }
                    """,
                    arguments: [
                        "requestID": requestID,
                        "id": item.metadata.id,
                        "at": item.metadata.at,
                        "account": item.metadata.account,
                        "cid": item.metadata.cid,
                        "scope": item.metadata.scope,
                        "line": item.metadata.line ?? "",
                        "base64": item.data.base64EncodedString()
                    ],
                    in: nil,
                    in: .page,
                    completionHandler: { _ in }
                )
            }
        }
    }

    private func performNativeLocation(requestID: String) {
        let manager = LocationManager.shared
        manager.resumeTrackingIfAuthorized()
        manager.refreshCurrentLocation()

        Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: 900_000_000)
            guard let self else { return }
            guard let location = manager.currentLocation else {
                self.reply(
                    requestID: requestID,
                    error: "native_location_unavailable"
                )
                return
            }
            self.reply(
                requestID: requestID,
                result: [
                    "latitude": location.coordinate.latitude,
                    "longitude": location.coordinate.longitude,
                    "accuracy": location.horizontalAccuracy,
                    "altitude": location.altitude,
                    "timestamp": location.timestamp
                        .timeIntervalSince1970 * 1_000,
                    "place": manager.currentPlaceName
                ]
            )
        }
    }

    private func performBilibiliShortResolve(
        requestID: String,
        arguments: [String: Any]
    ) {
        let raw = (arguments["url"] as? String ?? "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        guard let input = URL(string: raw),
              input.scheme?.lowercased() == "https",
              input.host?.lowercased() == "b23.tv",
              input.user == nil,
              input.password == nil,
              input.port == nil else {
            reply(requestID: requestID, error: "invalid_bilibili_short_url")
            return
        }

        var request = URLRequest(url: input)
        request.httpMethod = "HEAD"
        request.timeoutInterval = 15
        request.cachePolicy = .reloadIgnoringLocalCacheData

        Task { [weak self] in
            guard let self else { return }
            do {
                let (_, response) = try await URLSession.shared.data(for: request)
                guard let finalURL = response.url,
                      finalURL.scheme?.lowercased() == "https" else {
                    self.reply(requestID: requestID, error: "bilibili_short_resolve_failed")
                    return
                }
                let host = finalURL.host?.lowercased() ?? ""
                let allowedHosts = Set([
                    "bilibili.com", "www.bilibili.com", "m.bilibili.com"
                ])
                let path = finalURL.path.lowercased()
                guard allowedHosts.contains(host),
                      path.contains("/video/bv") ||
                      path.contains("/video/av") ||
                      path.contains("/bangumi/play/ep") ||
                      path.contains("/bangumi/play/ss") else {
                    self.reply(requestID: requestID, error: "invalid_bilibili_redirect")
                    return
                }
                self.reply(
                    requestID: requestID,
                    result: ["url": finalURL.absoluteString]
                )
            } catch {
                self.reply(requestID: requestID, error: "bilibili_short_resolve_failed")
            }
        }
    }

    private func performAlarmSync(
        requestID: String,
        arguments: [String: Any]
    ) {
        guard #available(iOS 26.0, *) else {
            reply(
                requestID: requestID,
                result: ["supported": false, "authorized": false]
            )
            return
        }
        let alarms = arguments["alarms"] as? [[String: Any]] ?? []
        Task { @MainActor [weak self] in
            guard let self else { return }
            do {
                let result = try await NativeAlarmService.shared.synchronize(alarms)
                self.reply(requestID: requestID, result: result)
            } catch {
                self.reply(
                    requestID: requestID,
                    error: "native_alarm_sync_failed:\(error.localizedDescription)"
                )
            }
        }
    }

    private func performLocalDeviceSnapshot(
        requestID: String,
        arguments: [String: Any]
    ) {
        let focus = (arguments["focus"] as? String) ?? "手机概览"
        let focusKind: String
        if focus == "状态" {
            focusKind = "passive-status"
        } else if focus == "控制状态" {
            focusKind = "control-status"
        } else if focus == "伴生健康刷新" {
            focusKind = "panel-health"
        } else if focus.contains("全部") || focus.contains("所有") {
            focusKind = "full"
        } else {
            focusKind = "focused"
        }
        let startedAt = Date()
        SmallPhoneDiagnosticsStore.append(
            "native.deviceSnapshot.begin",
            fields: ["focus": focusKind]
        )
        Task { @MainActor [weak self] in
            guard let self else { return }
            let snapshot = await CompanionSyncService.shared.localSnapshot(
                focus: focus,
                locationManager: LocationManager.shared,
                wellnessService: CompanionWellnessService.shared
            )
            SmallPhoneDiagnosticsStore.append(
                "native.deviceSnapshot.end",
                fields: [
                    "focus": focusKind,
                    "ms": Int(
                        Date().timeIntervalSince(startedAt) * 1_000
                    )
                ]
            )
            self.reply(requestID: requestID, result: snapshot)
        }
    }

    private func performLocalDeviceCommand(
        requestID: String,
        arguments: [String: Any]
    ) {
        guard let action = arguments["action"] as? String,
              !action.isEmpty else {
            reply(requestID: requestID, error: "native_device_action_missing")
            return
        }
        let rawID = (arguments["externalAppId"] as? String) ?? ""
        let externalAppID = rawID.isEmpty ? nil : rawID
        let minutes = arguments["minutes"] as? Int
        let scope = arguments["scope"] as? String
        let actor = arguments["actor"] as? String
        let by = arguments["by"] as? String

        Task { @MainActor [weak self] in
            guard let self else { return }
            do {
                let result = try await CompanionSyncService.shared
                    .performLocalCommand(
                        action: action,
                        externalAppID: externalAppID,
                        minutes: minutes,
                        scope: scope,
                        actor: actor,
                        by: by,
                        locationManager: LocationManager.shared,
                        wellnessService: CompanionWellnessService.shared
                    )
                self.reply(requestID: requestID, result: result)
            } catch {
                self.reply(
                    requestID: requestID,
                    error: error.localizedDescription
                )
            }
        }
    }

    private func performSpeechStart(
        requestID: String,
        arguments: [String: Any]
    ) {
        let sessionID = arguments["sessionId"] as? String ?? ""
        let language = arguments["lang"] as? String ?? "zh-CN"
        guard !sessionID.isEmpty, sessionID.count <= 100 else {
            reply(requestID: requestID, error: "invalid_speech_session")
            return
        }
        nativeSpeech.start(
            sessionID: sessionID,
            language: language,
            onEvent: { [weak self] event in
                self?.emitSpeechEvent(event)
            },
            completion: { [weak self] error in
                guard let self else { return }
                if let error {
                    self.reply(requestID: requestID, error: error)
                } else {
                    self.reply(
                        requestID: requestID,
                        result: ["started": true, "sessionId": sessionID]
                    )
                }
            }
        )
    }

    private func emitSpeechEvent(_ event: [String: Any]) {
        var enriched = event
        if event["type"] as? String == "result",
           event["isFinal"] as? Bool == true {
            enriched["eventId"] = UUID().uuidString
            if let frozen = ScreenShareCoordinator.shared.freezeLatestFrame() {
                enriched.merge(frozen) { _, new in new }
                if let token = frozen["screenFrameToken"] as? String {
                    beginVisionBackgroundTask(token: token)
                }
            }
            pendingSpeechEvents.append(enriched)
            if pendingSpeechEvents.count > 8 {
                pendingSpeechEvents.removeFirst(pendingSpeechEvents.count - 8)
            }
        }
        guard JSONSerialization.isValidJSONObject(enriched),
              let data = try? JSONSerialization.data(withJSONObject: enriched),
              let json = String(data: data, encoding: .utf8) else {
            return
        }
        webView?.evaluateJavaScript(
            "window.__smallPhoneNativeSpeechEvent && window.__smallPhoneNativeSpeechEvent(\(json));"
        )
    }

    private func beginVisionBackgroundTask(token: String) {
        guard !token.isEmpty, visionBackgroundTasks[token] == nil else {
            return
        }
        var taskID = UIBackgroundTaskIdentifier.invalid
        taskID = UIApplication.shared.beginBackgroundTask(
            withName: "ScreenShareVision-\(token.prefix(8))"
        ) { [weak self] in
            Task { @MainActor in
                self?.finishVisionBackgroundTask(token: token)
            }
        }
        guard taskID != .invalid else { return }
        visionBackgroundTasks[token] = taskID
    }

    private func finishVisionBackgroundTask(token: String) {
        guard !token.isEmpty,
              let taskID = visionBackgroundTasks.removeValue(
                  forKey: token
              ) else { return }
        UIApplication.shared.endBackgroundTask(taskID)
    }

    private func performStorageAction(
        requestID: String,
        action: String,
        arguments: [String: Any]
    ) {
        guard let scope = currentNativeStorageScope(),
              let key = arguments["key"] as? String,
              let url = nativeStorageURL(for: key, scope: scope) else {
            reply(requestID: requestID, error: "invalid_storage_key")
            return
        }
        let requestedOwner = arguments["owner"] as? String
        let validOwner: Bool
        if let owner = scope.owner {
            validOwner = requestedOwner.flatMap { UUID(uuidString: $0)?.uuidString.lowercased() } == owner
        } else {
            validOwner = requestedOwner == nil || requestedOwner?.lowercased() == "guest"
        }
        guard validOwner else {
            reply(requestID: requestID, error: "storage_account_changed")
            return
        }
        let legacyOwner = legacyStorageOwner

        let legacyValue = arguments["value"] as? [String: Any]
        let putVersion = (arguments["ver"] as? NSNumber)?.intValue
            ?? (legacyValue?["ver"] as? NSNumber)?.intValue
            ?? 1
        let putSavedAt = (arguments["savedAt"] as? NSNumber)?.doubleValue
            ?? (legacyValue?["savedAt"] as? NSNumber)?.doubleValue
            ?? 0
        let putStateJSON = (arguments["stateJSON"] as? String)
            ?? (legacyValue?["json"] as? String)
        let putStats = (arguments["stats"] as? [String: Any])
            ?? (legacyValue?["stats"] as? [String: Any])
        let transferToken = arguments["transferToken"] as? String ?? ""
        let chunkOffset = (arguments["offset"] as? NSNumber)?.intValue ?? 0
        let readBackup = arguments["backup"] as? Bool ?? false
        let readPrimaryOnly = arguments["primaryOnly"] as? Bool ?? false
        let expectedSHA256 = arguments["expectedSHA256"] as? String

        storageQueue.async { [weak self] in
            guard let self else { return }
            do {
                let now = Date().timeIntervalSince1970
                self.storageReadSessions = self.storageReadSessions.filter {
                    $0.value.expiresAt > now
                }
                switch action {
                case "storage.get":
                    let stored: (data: Data, recovered: Bool)?
                    if readBackup || readPrimaryOnly {
                        let readURL = readBackup
                            ? self.nativeStorageBackupURL(for: url) : url
                        if let data = try? Data(contentsOf: readURL),
                           self.nativeStorageRecord(from: data) != nil {
                            stored = (data, false)
                        } else {
                            stored = nil
                        }
                    } else {
                        stored = self.nativeStorageDataWithRecovery(at: url)
                    }
                    guard let stored,
                          let record = self.nativeStorageRecord(
                              from: stored.data, expectedScope: scope, legacyOwner: legacyOwner
                          ), let stateJSON = record["json"] as? String else {
                        self.replyScopedStorage(scope,
                            requestID: requestID,
                            result: ["found": false, "unreadable": FileManager.default.fileExists(atPath: (readBackup ? self.nativeStorageBackupURL(for: url) : url).path)]
                        )
                        return
                    }
                    let stateData = Data(stateJSON.utf8)
                    var result: [String: Any] = [
                        "found": true,
                        "ver": (record["ver"] as? NSNumber)?.intValue ?? 1,
                        "savedAt": self.nativeStorageSavedAt(in: record),
                        "recovered": stored.recovered,
                        "backup": readBackup,
                        "primaryOnly": readPrimaryOnly
                    ]
                    result["contentSHA256"] = SHA256.hash(data: stored.data).map { String(format: "%02x", $0) }.joined()
                    result["stateSHA256"] = SHA256.hash(data: stateData).map { String(format: "%02x", $0) }.joined()
                    if let parent = record["parentSHA256"] as? String { result["parentSHA256"] = parent }
                    if key == "__core_state", readPrimaryOnly,
                       url.deletingLastPathComponent().lastPathComponent == "SmallPhonePrivateStore",
                       let approved = PrivateNativeStorageNamespace.approvedCoreDigest(support: url.deletingLastPathComponent().deletingLastPathComponent(), scope: scope),
                       SHA256.hash(data: stored.data).map({ String(format: "%02x", $0) }).joined() == approved {
                        result["sourceApproval"] = approved
                    }
                    if let stats = record["stats"],
                       JSONSerialization.isValidJSONObject(stats) {
                        result["stats"] = stats
                    }
                    if stateData.count > 131_072 {
                        let token = UUID().uuidString
                        self.storageReadSessions[token] =
                            NativeStorageReadSession(
                                data: stateData,
                                expiresAt: now + 90,
                                scope: scope
                            )
                        result["chunked"] = true
                        result["transferToken"] = token
                        result["totalBytes"] = stateData.count
                        result["chunkBytes"] = 196_608
                    } else {
                        result["stateJSON"] = stateJSON
                    }
                    self.replyScopedStorage(scope, requestID: requestID, result: result)
                case "storage.get.chunk":
                    guard !transferToken.isEmpty,
                          let session = self.storageReadSessions[transferToken],
                          session.scope == scope,
                          chunkOffset >= 0,
                          chunkOffset < session.data.count else {
                        self.replyScopedStorage(scope,
                            requestID: requestID,
                            error: "invalid_storage_transfer"
                        )
                        return
                    }
                    let end = min(session.data.count, chunkOffset + 196_608)
                    let chunk = session.data.subdata(in: chunkOffset..<end)
                    let done = end >= session.data.count
                    if done {
                        self.storageReadSessions.removeValue(
                            forKey: transferToken
                        )
                    } else {
                        self.storageReadSessions[transferToken] =
                            NativeStorageReadSession(
                                data: session.data,
                                expiresAt: now + 90,
                                scope: scope
                            )
                    }
                    self.replyScopedStorage(scope,
                        requestID: requestID,
                        result: [
                            "chunkBase64": chunk.base64EncodedString(),
                            "nextOffset": end,
                            "totalBytes": session.data.count,
                            "done": done
                        ]
                    )
                case "storage.get.release":
                    if !transferToken.isEmpty {
                        if let session = self.storageReadSessions[transferToken], session.scope != scope {
                            self.replyScopedStorage(scope, requestID: requestID, error: "invalid_storage_transfer")
                            return
                        }
                        self.storageReadSessions.removeValue(
                            forKey: transferToken
                        )
                    }
                    self.replyScopedStorage(scope,
                        requestID: requestID,
                        result: ["released": true]
                    )
                case "storage.put":
                    guard putVersion >= 1,
                          putSavedAt > 0,
                          let stateJSON = putStateJSON,
                          !stateJSON.isEmpty else {
                        self.replyScopedStorage(scope,
                            requestID: requestID,
                            error: "invalid_storage_value"
                        )
                        return
                    }
                    var record: [String: Any] = [
                        "ver": putVersion,
                        "savedAt": putSavedAt,
                        "json": stateJSON
                    ]
                    if let stats = putStats,
                       JSONSerialization.isValidJSONObject(stats) {
                        record["stats"] = stats
                    }
                    let currentData = try? Data(contentsOf: url)
                    // PRIVATE_NATIVE_CORE_CAS_V1: a late writer cannot acquire a
                    // newer timestamp and replace a different committed parent.
                    if let expected = expectedSHA256 {
                        let actual = currentData.map { SHA256.hash(data: $0).map { String(format: "%02x", $0) }.joined() } ?? "absent"
                        guard expected == actual else {
                            self.replyScopedStorage(scope, requestID: requestID, error: "storage_revision_changed")
                            return
                        }
                        record["parentSHA256"] = expected
                    }
                    let data = try JSONSerialization.data(withJSONObject: record)
                    guard self.nativeStorageRecord(from: data, expectedScope: scope, legacyOwner: legacyOwner) != nil else {
                        self.replyScopedStorage(scope,
                            requestID: requestID,
                            error: "storage_account_changed"
                        )
                        return
                    }
                    if let currentData,
                       let current = self.nativeStorageRecord(from: currentData),
                       self.nativeStorageSavedAt(in: current) > putSavedAt {
                        self.replyScopedStorage(scope,
                            requestID: requestID,
                            result: [
                                "saved": true,
                                "skippedOlderWrite": true,
                                "bytes": currentData.count
                            ]
                        )
                        return
                    }
                    if let currentData,
                       let current = self.nativeStorageRecord(from: currentData) {
                        let backupURL = self.nativeStorageBackupURL(for: url)
                        let backupData = try? Data(contentsOf: backupURL)
                        let backupRecord = backupData.flatMap {
                            self.nativeStorageRecord(from: $0)
                        }
                        let currentSavedAt = self.nativeStorageSavedAt(in: current)
                        let backupSavedAt = backupRecord.map {
                            self.nativeStorageSavedAt(in: $0)
                        } ?? 0
                        let shouldRefreshBackup = backupSavedAt <= 0 ||
                            currentSavedAt - backupSavedAt >= 300_000
                        if shouldRefreshBackup {
                            try currentData.write(to: backupURL, options: .atomic)
                            try self.applyNativeStorageProtection(to: backupURL)
                        }
                    }
                    try data.write(to: url, options: .atomic)
                    try self.applyNativeStorageProtection(to: url)
                    self.replyScopedStorage(scope,
                        requestID: requestID,
                        result: ["saved": true, "bytes": data.count,
                            "contentSHA256": SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined(),
                            "stateSHA256": SHA256.hash(data: Data(stateJSON.utf8)).map { String(format: "%02x", $0) }.joined(),
                            "parentSHA256": expectedSHA256 ?? ""]
                    )
                case "storage.delete":
                    if FileManager.default.fileExists(atPath: url.path) {
                        try FileManager.default.removeItem(at: url)
                    }
                    let backupURL = self.nativeStorageBackupURL(for: url)
                    if FileManager.default.fileExists(atPath: backupURL.path) {
                        try FileManager.default.removeItem(at: backupURL)
                    }
                    self.replyScopedStorage(scope,
                        requestID: requestID,
                        result: ["deleted": true]
                    )
                default:
                    self.replyScopedStorage(scope,
                        requestID: requestID,
                        error: "unsupported_storage_action"
                    )
                }
            } catch {
                self.replyScopedStorage(scope,
                    requestID: requestID,
                    error: "native_storage_failed"
                )
            }
        }
    }

    nonisolated private func replyScopedStorage(
        _ scope: PrivateNativeStorageScope,
        requestID: String,
        result: [String: Any]? = nil,
        error: String? = nil
    ) {
        replyStorage(requestID: requestID, result: result, error: error, scope: scope)
    }

    nonisolated private func replyStorage(
        requestID: String,
        result: [String: Any]? = nil,
        error: String? = nil,
        scope: PrivateNativeStorageScope? = nil
    ) {
        // Chunk replies remain bounded even when the stored core is huge. Use
        // WebKit arguments so each chunk is data, never JavaScript source.
        if let result,
           let chunkBase64 = result["chunkBase64"] as? String {
            let nextOffset = (result["nextOffset"] as? NSNumber)?.intValue ?? 0
            let totalBytes = (result["totalBytes"] as? NSNumber)?.intValue ?? 0
            let done = (result["done"] as? Bool) ?? false
            Task { @MainActor [weak self] in
                guard let self, let webView = self.webView else { return }
                guard self.nativeStorageReplyAllowed(scope) else {
                    self.reply(requestID: requestID, error: "storage_account_changed")
                    return
                }
                webView.callAsyncJavaScript(
                    """
                    if (window.__smallPhoneNativeReply) {
                      window.__smallPhoneNativeReply({
                        requestId: String(requestID),
                        result: {
                          chunkBase64: String(chunkBase64 || ''),
                          nextOffset: Number(nextOffset) || 0,
                          totalBytes: Number(totalBytes) || 0,
                          done: Boolean(done)
                        }
                      });
                    }
                    """,
                    arguments: [
                        "requestID": requestID,
                        "chunkBase64": chunkBase64,
                        "nextOffset": nextOffset,
                        "totalBytes": totalBytes,
                        "done": done
                    ],
                    in: nil,
                    in: .page,
                    completionHandler: { _ in }
                )
            }
            return
        }
        // A restored core can be many megabytes. Embedding that string in an
        // evaluateJavaScript source makes WebKit parse and compile the entire
        // escaped state as code on its main thread. Pass the large value as a
        // WebKit argument instead; the function body stays tiny and constant.
        if let result,
           let stateJSON = result["stateJSON"] as? String {
            let version = (result["ver"] as? NSNumber)?.intValue ?? 1
            let savedAt = (result["savedAt"] as? NSNumber)?.doubleValue ?? 0
            let recovered = (result["recovered"] as? Bool) ?? false
            let statsJSON: String
            if let stats = result["stats"],
               JSONSerialization.isValidJSONObject(stats),
               let data = try? JSONSerialization.data(withJSONObject: stats) {
                statsJSON = String(data: data, encoding: .utf8) ?? ""
            } else {
                statsJSON = ""
            }
            Task { @MainActor [weak self] in
                guard let self, let webView = self.webView else { return }
                guard self.nativeStorageReplyAllowed(scope) else {
                    self.reply(requestID: requestID, error: "storage_account_changed")
                    return
                }
                webView.callAsyncJavaScript(
                    """
                    const restored = {
                      found: true,
                      ver: Number(version) || 1,
                      savedAt: Number(savedAt) || 0,
                      stateJSON: String(stateJSON || ''),
                      recovered: Boolean(recovered)
                    };
                    if (statsJSON) {
                      try { restored.stats = JSON.parse(statsJSON); } catch (_) {}
                    }
                    if (window.__smallPhoneNativeReply) {
                      window.__smallPhoneNativeReply({
                        requestId: String(requestID),
                        result: restored
                      });
                    }
                    """,
                    arguments: [
                        "requestID": requestID,
                        "version": version,
                        "savedAt": savedAt,
                        "stateJSON": stateJSON,
                        "recovered": recovered,
                        "statsJSON": statsJSON
                    ],
                    in: nil,
                    in: .page,
                    completionHandler: { _ in }
                )
            }
            return
        }
        var payload: [String: Any] = ["requestId": requestID]
        if let result {
            payload["result"] = result
        }
        if let error {
            payload["error"] = error
        }
        guard JSONSerialization.isValidJSONObject(payload),
              let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else {
            return
        }
        Task { @MainActor [weak self] in
            guard let self else { return }
            guard self.nativeStorageReplyAllowed(scope) else {
                self.reply(requestID: requestID, error: "storage_account_changed")
                return
            }
            self.webView?.evaluateJavaScript(
                "window.__smallPhoneNativeReply && window.__smallPhoneNativeReply(\(json));"
            )
        }
    }

    private func performStorageStatus(requestID: String) {
        guard let scope = currentNativeStorageScope(),
              let directory = nativeStorageDirectory(scope: scope) else {
            reply(requestID: requestID, error: "native_storage_unavailable")
            return
        }
        let coreURL = directory.appendingPathComponent("__core_state.json")
        let recoveryURL = directory.appendingPathComponent("__recovery_state.json")
        let coreBytes = nativeStorageFileBytes(at: coreURL)
        let coreBackupBytes = nativeStorageFileBytes(
            at: nativeStorageBackupURL(for: coreURL)
        )
        let recoveryBytes = nativeStorageFileBytes(at: recoveryURL)
        let recoveryBackupBytes = nativeStorageFileBytes(
            at: nativeStorageBackupURL(for: recoveryURL)
        )
        let home = URL(fileURLWithPath: NSHomeDirectory(), isDirectory: true)
        let values = try? home.resourceValues(
            forKeys: [
                .volumeAvailableCapacityForImportantUsageKey,
                .volumeTotalCapacityKey
            ]
        )
        let availableBytes = values?.volumeAvailableCapacityForImportantUsage ?? 0
        let totalBytes = Int64(values?.volumeTotalCapacity ?? 0)
        replyScopedStorage(scope,
            requestID: requestID,
            result: [
                "kind": "native-application-support",
                "coreBytes": coreBytes,
                "coreBackupBytes": coreBackupBytes,
                "recoveryBytes": recoveryBytes,
                "recoveryBackupBytes": recoveryBackupBytes,
                "usedBytes": coreBytes + coreBackupBytes
                    + recoveryBytes + recoveryBackupBytes,
                "availableBytes": availableBytes,
                "totalBytes": totalBytes,
                "atomic": true,
                "protected": true
            ]
        )
    }

    /// Folder sizes inside the app container, measured off the main thread.
    /// Only file metadata is read; no file content is loaded.
    private func performStorageUsage(requestID: String) {
        DispatchQueue.global(qos: .utility).async {
            let result = Self.nativeContainerUsage()
            Task { @MainActor [weak self] in
                self?.reply(requestID: requestID, result: result)
            }
        }
    }

    nonisolated private static func nativeFolderBytes(_ url: URL) -> Int64 {
        let keys: [URLResourceKey] = [
            .isRegularFileKey,
            .totalFileAllocatedSizeKey,
            .fileAllocatedSizeKey
        ]
        guard let enumerator = FileManager.default.enumerator(
            at: url,
            includingPropertiesForKeys: keys,
            options: [],
            errorHandler: { _, _ in true }
        ) else { return 0 }
        var total: Int64 = 0
        while let file = enumerator.nextObject() as? URL {
            guard let values = try? file.resourceValues(forKeys: Set(keys)),
                  values.isRegularFile == true else { continue }
            total += Int64(values.totalFileAllocatedSize ?? values.fileAllocatedSize ?? 0)
        }
        return total
    }

    nonisolated private static func nativeContainerUsage() -> [String: Any] {
        let home = URL(fileURLWithPath: NSHomeDirectory(), isDirectory: true)
        let library = home.appendingPathComponent("Library", isDirectory: true)
        return [
            "webkitBytes": nativeFolderBytes(library.appendingPathComponent("WebKit", isDirectory: true)),
            "cachesBytes": nativeFolderBytes(library.appendingPathComponent("Caches", isDirectory: true)),
            "supportBytes": nativeFolderBytes(library.appendingPathComponent("Application Support", isDirectory: true)),
            "documentsBytes": nativeFolderBytes(home.appendingPathComponent("Documents", isDirectory: true)),
            "tempBytes": nativeFolderBytes(FileManager.default.temporaryDirectory),
            "containerBytes": nativeFolderBytes(home)
        ]
    }

    /// Deletes files in tmp that have not changed for `olderThan` seconds
    /// (media playback and upload copies the system leaves behind). Files
    /// still being written are newer than the cutoff and are kept.
    private func performClearTemp(requestID: String, olderThan: TimeInterval) {
        DispatchQueue.global(qos: .utility).async {
            let freed = Self.nativeClearTemporaryFiles(olderThan: olderThan)
            Task { @MainActor [weak self] in
                self?.reply(requestID: requestID, result: ["freedBytes": freed])
            }
        }
    }

    nonisolated private static func nativeClearTemporaryFiles(olderThan: TimeInterval) -> Int64 {
        let fileManager = FileManager.default
        let cutoff = Date().addingTimeInterval(-olderThan)
        let keys: [URLResourceKey] = [
            .isRegularFileKey,
            .contentModificationDateKey,
            .totalFileAllocatedSizeKey,
            .fileAllocatedSizeKey
        ]
        guard let enumerator = fileManager.enumerator(
            at: fileManager.temporaryDirectory,
            includingPropertiesForKeys: keys,
            options: [],
            errorHandler: { _, _ in true }
        ) else { return 0 }
        var freed: Int64 = 0
        while let file = enumerator.nextObject() as? URL {
            // A backup upload manages (and cleans) its own staging folder.
            if file.path.contains("/NorthPrivateBackupStaging/") { continue }
            guard let values = try? file.resourceValues(forKeys: Set(keys)),
                  values.isRegularFile == true,
                  let modified = values.contentModificationDate,
                  modified < cutoff else { continue }
            let size = Int64(values.totalFileAllocatedSize ?? values.fileAllocatedSize ?? 0)
            do {
                try fileManager.removeItem(at: file)
                freed += size
            } catch {
                continue
            }
        }
        return freed
    }

    /// Clears only WebKit HTTP caches. IndexedDB, localStorage and the native
    /// archive (chats, pictures, music, videos) are never touched.
    private func performClearWebCache(requestID: String) {
        let types: Set<String> = [
            WKWebsiteDataTypeDiskCache,
            WKWebsiteDataTypeMemoryCache,
            WKWebsiteDataTypeFetchCache
        ]
        WKWebsiteDataStore.default().removeData(
            ofTypes: types,
            modifiedSince: Date(timeIntervalSince1970: 0)
        ) {
            Task { @MainActor [weak self] in
                self?.reply(requestID: requestID, result: ["cleared": true])
            }
        }
    }

    nonisolated private func nativeStorageDataWithRecovery(
        at url: URL
    ) -> (data: Data, recovered: Bool)? {
        if let data = try? Data(contentsOf: url),
           nativeStorageRecord(from: data) != nil {
            return (data, false)
        }
        let backupURL = nativeStorageBackupURL(for: url)
        guard let backup = try? Data(contentsOf: backupURL),
              nativeStorageRecord(from: backup) != nil else {
            return nil
        }
        try? backup.write(to: url, options: .atomic)
        try? applyNativeStorageProtection(to: url)
        return (backup, true)
    }

    nonisolated private func nativeStorageRecord(
        from data: Data,
        expectedScope: PrivateNativeStorageScope? = nil,
        legacyOwner: String? = nil
    ) -> [String: Any]? {
        guard let object = try? JSONSerialization.jsonObject(with: data),
              let record = object as? [String: Any],
              let version = record["ver"] as? NSNumber,
              version.intValue >= 1,
              nativeStorageSavedAt(in: record) > 0,
              let stateJSON = record["json"] as? String,
              let stateData = stateJSON.data(using: .utf8),
              let stateObject = try? JSONSerialization.jsonObject(with: stateData),
              let state = stateObject as? [String: Any],
              state["settings"] != nil else {
            return nil
        }
        if let expectedScope {
            if let marker = state["_deviceSyncOwner"] {
                guard let value = marker as? String,
                      let identity = UUID(uuidString: value),
                      identity.uuidString.lowercased() == expectedScope.owner else { return nil }
            } else if let owner = expectedScope.owner {
                guard legacyOwner.flatMap({ UUID(uuidString: $0)?.uuidString.lowercased() }) == owner else { return nil }
            }
        }
        return record
    }

    nonisolated private func nativeStorageSavedAt(in value: Any) -> Double {
        guard let record = value as? [String: Any] else { return 0 }
        return (record["savedAt"] as? NSNumber)?.doubleValue ?? 0
    }

    nonisolated private func nativeStorageFileBytes(at url: URL) -> Int64 {
        guard let attributes = try? FileManager.default.attributesOfItem(
            atPath: url.path
        ) else { return 0 }
        return (attributes[.size] as? NSNumber)?.int64Value ?? 0
    }

    nonisolated private func nativeStorageBackupURL(for url: URL) -> URL {
        url.deletingPathExtension()
            .appendingPathExtension("backup.json")
    }

    nonisolated private func applyNativeStorageProtection(to url: URL) throws {
        try FileManager.default.setAttributes(
            [
                .protectionKey:
                    FileProtectionType.completeUntilFirstUserAuthentication
            ],
            ofItemAtPath: url.path
        )
    }

    private func nativeStorageDirectory(scope: PrivateNativeStorageScope) -> URL? {
        guard let support = FileManager.default.urls(
            for: .applicationSupportDirectory,
            in: .userDomainMask
        ).first else {
            return nil
        }
        do {
            return try PrivateNativeStorageNamespace.directory(support: support, scope: scope, legacyOwner: legacyStorageOwner)
        } catch {
            return nil
        }
    }

    private func nativeStorageURL(for key: String, scope: PrivateNativeStorageScope) -> URL? {
        let allowed = CharacterSet.alphanumerics.union(
            CharacterSet(charactersIn: "._-")
        )
        guard !key.isEmpty,
              key.count <= 80,
              key.unicodeScalars.allSatisfy({ allowed.contains($0) }),
              let directory = nativeStorageDirectory(scope: scope) else {
            return nil
        }
        return directory.appendingPathComponent(key + ".json")
    }

    private func performLicenseRequest(
        requestID: String,
        arguments: [String: Any]
    ) {
        let baseURL = (arguments["baseUrl"] as? String ?? "")
            .trimmingCharacters(in: .whitespacesAndNewlines)
        let apiKey = arguments["apiKey"] as? String ?? ""
        let action = arguments["action"] as? String ?? ""
        let body = arguments["body"] as? [String: Any] ?? [:]
        let timeoutMS = arguments["timeoutMs"] as? Double ?? 25_000

        guard var components = URLComponents(string: baseURL),
              components.scheme == "https",
              Set([
                "lkhlyfpssmrjkkzhuzag.supabase.co",
                "lovbzibismsjqvjujilz.supabase.co"
              ]).contains(components.host ?? ""),
              !apiKey.isEmpty,
              !action.isEmpty else {
            reply(requestID: requestID, error: "invalid_license_request")
            return
        }
        components.path = "/functions/v1/phone-license"
        components.query = nil
        components.fragment = nil
        guard let url = components.url else {
            reply(requestID: requestID, error: "invalid_license_url")
            return
        }

        var requestBody = body
        requestBody["action"] = action
        guard JSONSerialization.isValidJSONObject(requestBody),
              let data = try? JSONSerialization.data(withJSONObject: requestBody) else {
            reply(requestID: requestID, error: "invalid_license_body")
            return
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = data
        request.timeoutInterval = min(60, max(5, timeoutMS / 1_000))
        request.setValue(apiKey, forHTTPHeaderField: "apikey")
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")

        let diagnosticAction = String(action.prefix(40))
        let startedAt = ProcessInfo.processInfo.systemUptime
        SmallPhoneDiagnosticsStore.append(
            "native.license.request.begin",
            fields: [
                "action": diagnosticAction,
                "timeoutMs": Int(timeoutMS)
            ]
        )
        URLSession.shared.dataTask(with: request) { [weak self] data, response, error in
            let networkMS = Int(max(
                0,
                (ProcessInfo.processInfo.systemUptime - startedAt) * 1_000
            ).rounded())
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            SmallPhoneDiagnosticsStore.append(
                "native.license.request.networkEnd",
                fields: [
                    "action": diagnosticAction,
                    "ms": networkMS,
                    "status": status,
                    "bytes": data?.count ?? 0,
                    "outcome": error == nil ? "response" : "network-error"
                ]
            )

            let decodeStartedAt = ProcessInfo.processInfo.systemUptime
            var replyPayload: [String: Any] = ["requestId": requestID]
            var outcome = "ok"
            if error != nil {
                outcome = "network-error"
                replyPayload["error"] = "license_network_unavailable"
            } else if let data,
                      let http = response as? HTTPURLResponse,
                      let object = try? JSONSerialization.jsonObject(with: data),
                      let responseBody = object as? [String: Any] {
                replyPayload["result"] = [
                    "status": http.statusCode,
                    "payload": responseBody
                ]
            } else {
                outcome = "invalid-response"
                replyPayload["error"] = "invalid_license_response"
            }
            let decodeMS = Int(max(
                0,
                (ProcessInfo.processInfo.systemUptime - decodeStartedAt) * 1_000
            ).rounded())
            SmallPhoneDiagnosticsStore.append(
                "native.license.request.decodeEnd",
                fields: [
                    "action": diagnosticAction,
                    "ms": decodeMS,
                    "status": status,
                    "outcome": outcome
                ]
            )
            guard JSONSerialization.isValidJSONObject(replyPayload),
                  let replyData = try? JSONSerialization.data(
                    withJSONObject: replyPayload
                  ),
                  let replyJSON = String(data: replyData, encoding: .utf8) else {
                SmallPhoneDiagnosticsStore.append(
                    "native.license.request.replyCompleted",
                    fields: [
                        "action": diagnosticAction,
                        "status": status,
                        "outcome": "encode-error"
                    ]
                )
                return
            }
            Task { @MainActor [weak self] in
                self?.replyLicensePayload(
                    replyJSON,
                    action: diagnosticAction,
                    status: status,
                    outcome: outcome,
                    requestStartedAt: startedAt
                )
            }
        }.resume()
    }

    private func replyLicensePayload(
        _ json: String,
        action: String,
        status: Int,
        outcome: String,
        requestStartedAt: TimeInterval
    ) {
        let totalMS = Int(max(
            0,
            (ProcessInfo.processInfo.systemUptime - requestStartedAt) * 1_000
        ).rounded())
        SmallPhoneDiagnosticsStore.append(
            "native.license.request.replyDispatched",
            fields: [
                "action": action,
                "status": status,
                "outcome": outcome,
                "totalMs": totalMS
            ]
        )
        guard let webView else {
            SmallPhoneDiagnosticsStore.append(
                "native.license.request.replyCompleted",
                fields: [
                    "action": action,
                    "status": status,
                    "outcome": "webview-unavailable",
                    "totalMs": totalMS
                ]
            )
            return
        }
        let replyStartedAt = ProcessInfo.processInfo.systemUptime
        webView.evaluateJavaScript(
            "window.__smallPhoneNativeReply && window.__smallPhoneNativeReply(\(json));"
        ) { _, error in
            let replyMS = Int(max(
                0,
                (ProcessInfo.processInfo.systemUptime - replyStartedAt) * 1_000
            ).rounded())
            let finishedMS = Int(max(
                0,
                (ProcessInfo.processInfo.systemUptime - requestStartedAt) * 1_000
            ).rounded())
            SmallPhoneDiagnosticsStore.append(
                "native.license.request.replyCompleted",
                fields: [
                    "action": action,
                    "status": status,
                    "outcome": error == nil ? outcome : "webcontent-error",
                    "replyMs": replyMS,
                    "totalMs": finishedMS
                ]
            )
        }
    }

    private struct PrivateAccountSession: Codable {
        let accessToken: String
        let refreshToken: String
        let expiresAt: TimeInterval
        let userID: String
        let phone: String
    }

    private var privateAccountRenewal: Task<PrivateAccountSession, Error>?
    private var privateAccountEpoch = 0

    private static let privateAccountBaseURL =
        "https://qvuahlqimcfgeoetosnl.supabase.co"
    private static let privateAccountAPIKey =
        "sb_publishable_Q2j6uyn2_cFA3RdHHnG7sw_b7vqXaz0"
    private static let privateBackupBucket = "private-phone-backups"
    private static let privateBackupChunkBytes = 4 * 1_024 * 1_024
    private static let privateAccountKeychainService =
        "com.qianyi.smallphone.private.account.v1"
    private static let privateControllerKeychainService =
        "com.qianyi.smallphone.private.controller.v1"

    private func performPrivateAccountAction(
        requestID: String,
        action: String,
        arguments: [String: Any]
    ) {
        if action == "account.status" {
            let session = loadPrivateAccountSession()
            if privateAccountSessionReadError != nil {
                reply(requestID: requestID, result: ["ok": false,
                    "code": "account_credentials_unavailable",
                    "message": "暂时无法读取本机登录凭证，请解锁手机后重试；原登录未清除"])
                return
            }
            reply(
                requestID: requestID,
                result: privateAccountStatus(session)
            )
            return
        }

        Task { [weak self] in
            guard let self else { return }
            do {
                switch action {
                case "account.password.signup", "account.password.signin":
                    self.captureLegacyStorageOwnerIfNeeded()
                    guard self.legacyStorageNamespaceReady else {
                        throw NSError(domain: "PrivateNativeStorage", code: 503,
                            userInfo: [NSLocalizedDescriptionKey: "本机账号存储尚未就绪，请检查可用空间后重试；原数据已保留"])
                    }
                    let phone = self.normalizedPrivatePhone(
                        arguments["phone"] as? String ?? ""
                    )
                    let password = arguments["password"] as? String ?? ""
                    guard let phone else {
                        self.reply(
                            requestID: requestID,
                            result: [
                                "ok": false,
                                "code": "invalid_phone",
                                "message": "请输入正确的中国大陆手机号"
                            ]
                        )
                        return
                    }
                    guard password.count >= 8, password.count <= 72 else {
                        self.reply(
                            requestID: requestID,
                            result: [
                                "ok": false,
                                "code": "invalid_password",
                                "message": "密码需要 8 至 72 位"
                            ]
                        )
                        return
                    }
                    let isSignup = action == "account.password.signup"
                    self.privateAccountEpoch += 1
                    let epoch = self.privateAccountEpoch
                    self.privateAccountRenewal?.cancel()
                    self.privateAccountRenewal = nil
                    let response = try await self.privateAccountJSONRequest(
                        path: isSignup
                            ? "/auth/v1/signup"
                            : "/auth/v1/token?grant_type=password",
                        method: "POST",
                        body: [
                            "email": self.privateAccountLoginEmail(phone),
                            "password": password
                        ]
                    )
                    guard response.status >= 200, response.status < 300,
                          let session = self.privateAccountSession(
                            from: response.body,
                            fallbackPhone: phone
                          ) else {
                        var result = self.privateAccountPublicResult(response)
                        if isSignup, response.status >= 200, response.status < 300 {
                            result["ok"] = false
                            result["code"] = "signup_session_missing"
                            result["message"] = "账号已创建，但未能自动登录，请点登录并恢复"
                        }
                        self.reply(requestID: requestID, result: result)
                        return
                    }
                    guard epoch == self.privateAccountEpoch else { throw NSError(domain: "PrivatePhoneAccount", code: 409) }
                    try self.savePrivateAccountSession(session)
                    var result = self.privateAccountStatus(session)
                    result["ok"] = true
                    self.reply(requestID: requestID, result: result)
                    NotificationCenter.default.post(name: .smallPhoneAccountDocumentChanged, object: nil)
                case "account.signout":
                    try? await PrivateShortcutStore.shared.clearAccess()
                    let previous = self.loadPrivateAccountSession()
                    self.privateAccountEpoch += 1
                    self.privateAccountRenewal?.cancel()
                    self.privateAccountRenewal = nil
                    self.deletePrivateAccountSession()
                    NotificationCenter.default.post(name: .smallPhoneAccountDocumentChanged, object: nil)
                    if let session = previous {
                        _ = try? await self.privateAccountJSONRequest(
                            path: "/auth/v1/logout?scope=local",
                            method: "POST",
                            bearer: session.accessToken
                        )
                    }
                    self.reply(
                        requestID: requestID,
                        result: self.privateAccountStatus(self.loadPrivateAccountSession())
                    )
                case "account.sync", "account.mcp":
                    let epoch = self.privateAccountEpoch
                    let session = try await self.validPrivateAccountSession()
                    if action == "account.sync", arguments["action"] as? String != "register" {
                        throw NSError(domain: "PrivateDeviceSync", code: 410, userInfo: [NSLocalizedDescriptionKey: "设备数据同步已移除，本机资料保留"])
                    }
                    let result = try await PrivateDeviceSyncHTTP.request(arguments, platform: "iOS", bearer: session.accessToken,
                        kind: action == "account.mcp" ? .mcp : .sync)
                    guard epoch == self.privateAccountEpoch,
                          self.loadPrivateAccountSession()?.userID == session.userID else {
                        throw NSError(domain: "PrivatePhoneAccount", code: 409)
                    }
                    self.reply(requestID: requestID, result: result)
                case "account.backup.capabilities":
                    let session = try await self.validPrivateAccountSession()
                    let response = try await self.privateAccountJSONRequest(path: "/rest/v1/rpc/private_phone_backup_info_v2", method: "POST", body: [:], bearer: session.accessToken)
                    guard response.status >= 200, response.status < 300,
                          let info = response.body as? [String: Any], info["preservationVersion"] as? Int == 1 else {
                        throw NSError(domain: "PrivateBackupManifest", code: response.status, userInfo: [NSLocalizedDescriptionKey: "云端安全备份规则尚未确认可用，旧备份保留"])
                    }
                    guard (info["owner"] as? String)?.lowercased() == session.userID.lowercased(),
                          info["deviceSyncRetired"] as? Bool == true else {
                        throw NSError(domain: "PrivateBackupManifest", code: 409, userInfo: [NSLocalizedDescriptionKey: "云备份身份暂未确认，本机数据保留"])
                    }
                    self.reply(requestID: requestID, result: ["ok": true, "preservationVersion": 1, "owner": session.userID, "deviceSyncRetired": true])
                case "account.backup.info":
                    let session = try await self.validPrivateAccountSession()
                    if let fileRow = try await self.privateBackupFileMetadata(
                        session: session
                    ) {
                        self.reply(
                            requestID: requestID,
                            result: [
                                "ok": true,
                                "found": true,
                                "backup": fileRow
                            ]
                        )
                        return
                    }
                    let response = try await self.privateAccountJSONRequest(
                        path: "/rest/v1/private_phone_backups" +
                            "?select=revision,captured_at,uploaded_at,source_build,checksum,byte_count" +
                            "&order=captured_at.desc&limit=1",
                        method: "GET",
                        bearer: session.accessToken
                    )
                    self.reply(
                        requestID: requestID,
                        result: self.privateBackupResult(response, includesPayload: false)
                    )
                case "account.backup.file.begin":
                    let session = try await self.validPrivateAccountSession()
                    let size = (arguments["bytes"] as? NSNumber)?.int64Value ?? 0
                    let captured = (arguments["capturedAt"] as? NSNumber)?.doubleValue ?? 0
                    let token = try await PrivateBackupFileStore.shared.begin(
                        owner: session.userID, size: size, capturedAt: captured,
                        build: String((arguments["sourceBuild"] as? String ?? "").prefix(80)),
                        missingImages: (arguments["missingImages"] as? NSNumber)?.intValue ?? 0)
                    SmallPhoneDiagnosticsStore.append("backup.file.begin", fields: ["bytes": size])
                    self.reply(requestID: requestID, result: ["ok": true, "token": token])
                case "account.backup.file.chunk":
                    guard let session = self.loadPrivateAccountSession() else {
                        throw NSError(domain: "PrivateBackup", code: 401)
                    }
                    let offset = (arguments["offset"] as? NSNumber)?.int64Value ?? -1
                    try await PrivateBackupFileStore.shared.append(
                        token: arguments["token"] as? String ?? "", owner: session.userID,
                        offset: offset, base64: arguments["base64"] as? String ?? "")
                    self.reply(requestID: requestID, result: ["ok": true])
                case "account.backup.file.abort":
                    await PrivateBackupFileStore.shared.remove(token: arguments["token"] as? String ?? "")
                    self.reply(requestID: requestID, result: ["ok": true])
                case "account.backup.file.progress":
                    guard let session = self.loadPrivateAccountSession() else {
                        throw NSError(domain: "PrivateBackup", code: 401)
                    }
                    let progress = try await PrivateBackupFileStore.shared.progress(
                        token: arguments["token"] as? String ?? "",
                        owner: session.userID
                    )
                    self.reply(requestID: requestID, result: [
                        "ok": true,
                        "phase": progress.phase,
                        "sentBytes": progress.sentBytes,
                        "expectedBytes": progress.expectedBytes
                    ])
                case "account.backup.file.commit":
                    let token = arguments["token"] as? String ?? ""
                    var uploadStarted = false
                    var manifestSubmitted = false
                    var uploadedPrefix = ""
                    var uploadedPartCount = 0
                    do {
                        let session = try await self.validPrivateAccountSession()
                        let file = try await PrivateBackupFileStore.shared.prepare(token: token, owner: session.userID)
                        let began = Date()
                        SmallPhoneDiagnosticsStore.append("backup.upload.begin", fields: ["bytes": file.bytes])
                        let chunkSize = Self.privateBackupChunkBytes
                        let partCount = Int(
                            (file.bytes + Int64(chunkSize) - 1) /
                                Int64(chunkSize)
                        )
                        let backupID = UUID().uuidString.lowercased()
                        uploadedPrefix = session.userID + "/" + backupID
                        let config = URLSessionConfiguration.ephemeral
                        config.timeoutIntervalForRequest = 180
                        config.timeoutIntervalForResource = 600
                        let uploader = URLSession(configuration: config)
                        defer { uploader.invalidateAndCancel() }
                        let uploadOwner = session.userID
                        uploadStarted = true
                        for partIndex in 0..<partCount {
                            let offset = Int64(partIndex * chunkSize)
                            let part = try await PrivateBackupFileStore.shared.readPart(
                                token: token,
                                owner: uploadOwner,
                                offset: offset,
                                maximumBytes: chunkSize
                            )
                            let objectName = self.privateBackupObjectName(
                                prefix: uploadedPrefix,
                                partIndex: partIndex
                            )
                            var request = URLRequest(
                                url: self.privateBackupStorageURL(
                                    objectName: objectName
                                )
                            )
                            request.httpMethod = "POST"
                            request.timeoutInterval = 180
                            request.setValue(
                                Self.privateAccountAPIKey,
                                forHTTPHeaderField: "apikey"
                            )
                            request.setValue(
                                "Bearer " + session.accessToken,
                                forHTTPHeaderField: "Authorization"
                            )
                            request.setValue(
                                "application/octet-stream",
                                forHTTPHeaderField: "Content-Type"
                            )
                            request.setValue("false", forHTTPHeaderField: "x-upsert")
                            let progressDelegate = PrivateBackupUploadProgressDelegate {
                                sentBytes, _ in
                                Task {
                                    await PrivateBackupFileStore.shared.updateUploadProgress(
                                        token: token,
                                        owner: uploadOwner,
                                        sentBytes: min(
                                            file.bytes,
                                            offset + sentBytes
                                        ),
                                        expectedBytes: file.bytes
                                    )
                                }
                            }
                            let (responseData, response) = try await uploader.upload(
                                for: request,
                                from: part,
                                delegate: progressDelegate
                            )
                            let status =
                                (response as? HTTPURLResponse)?.statusCode ?? 0
                            guard status >= 200, status < 300 else {
                                let detail = String(
                                    data: responseData,
                                    encoding: .utf8
                                ) ?? ""
                                throw NSError(
                                    domain: "PrivateBackupStorage",
                                    code: status,
                                    userInfo: [
                                        NSLocalizedDescriptionKey:
                                            "备份分块 \(partIndex + 1)/\(partCount) 保存失败" +
                                            (detail.isEmpty ? "" : "：" + String(detail.prefix(160)))
                                    ]
                                )
                            }
                            uploadedPartCount = partIndex + 1
                        }
                        let formatter = ISO8601DateFormatter()
                        formatter.formatOptions = [
                            .withInternetDateTime,
                            .withFractionalSeconds
                        ]
                        // PRIVATE_BACKUP_UNKNOWN_COMMIT_V1: a missing reply never authorizes deleting submitted data.
                        manifestSubmitted = true
                        let manifestResponse = try await self.privateAccountJSONRequest(
                            path: "/rest/v1/rpc/save_private_phone_backup_manifest_v2",
                            method: "POST",
                            body: [
                                "p_captured_at": formatter.string(
                                    from: Date(
                                        timeIntervalSince1970:
                                            file.capturedAt / 1_000
                                    )
                                ),
                                "p_source_build": file.build,
                                "p_checksum": file.checksum,
                                "p_byte_count": file.bytes,
                                "p_storage_prefix": uploadedPrefix,
                                "p_part_count": partCount,
                                "p_chunk_size": chunkSize,
                                "p_missing_images": file.missingImages
                            ],
                            bearer: session.accessToken
                        )
                        let rows = manifestResponse.body as? [[String: Any]]
                        let row = rows?.first
                        let saved = manifestResponse.status >= 200 &&
                            manifestResponse.status < 300 &&
                            row?["saved"] as? Bool == true
                        guard saved else {
                            throw NSError(
                                domain: "PrivateBackupManifest",
                                code: manifestResponse.status,
                                userInfo: [
                                    NSLocalizedDescriptionKey:
                                        "备份文件已上传，但云端索引未确认保存"
                                ]
                            )
                        }
                        SmallPhoneDiagnosticsStore.append("backup.upload.end", fields: ["status": manifestResponse.status, "saved": true, "parts": partCount, "ms": Int(Date().timeIntervalSince(began) * 1000)])
                        await PrivateBackupFileStore.shared.remove(token: token)
                        self.reply(requestID: requestID, result: [
                            "ok": true,
                            "saved": true,
                            "byteCount": file.bytes,
                            "missingImages": file.missingImages,
                            "message": file.missingImages > 0 ? "当前资料已单独备份；缺失图片未恢复，旧备份保留" : "云备份已保存；上一份保留"
                        ])
                        let previousPrefix = row?["previous_storage_prefix"] as? String ?? ""
                        let previousParts = (row?["previous_part_count"] as? NSNumber)?.intValue ?? 0
                        if !previousPrefix.isEmpty,
                           previousPrefix != uploadedPrefix,
                           previousParts > 0 {
                            Task { [weak self] in
                                await self?.deletePrivateBackupParts(
                                    prefix: previousPrefix,
                                    partCount: previousParts,
                                    session: session
                                )
                            }
                        }
                    } catch {
                        await PrivateBackupFileStore.shared.remove(token: token)
                        if !manifestSubmitted, !uploadedPrefix.isEmpty, uploadedPartCount > 0 {
                            let cleanupSession = self.loadPrivateAccountSession()
                            let cleanupPrefix = uploadedPrefix
                            let cleanupPartCount = uploadedPartCount
                            Task { [weak self] in
                                guard let self, let cleanupSession else { return }
                                await self.deletePrivateBackupParts(
                                    prefix: cleanupPrefix,
                                    partCount: cleanupPartCount,
                                    session: cleanupSession
                                )
                            }
                        }
                        let nativeError = error as NSError
                        SmallPhoneDiagnosticsStore.append("backup.upload.error", fields: [
                            "code": nativeError.code,
                            "domain": nativeError.domain,
                            "phase": uploadStarted ? "upload" : "authentication"
                        ])
                        if uploadStarted,
                           nativeError.domain == NSURLErrorDomain,
                           nativeError.code == URLError.timedOut.rawValue {
                            self.reply(requestID: requestID, result: [
                                "ok": false,
                                "code": "backup_upload_timeout",
                                "message": "备份上传或云端保存超过 10 分钟仍未完成；旧云备份已保留，请等云端恢复后重试"
                            ])
                            return
                        }
                        if nativeError.domain == "PrivateBackupStorage" ||
                           nativeError.domain == "PrivateBackupManifest" {
                            self.reply(requestID: requestID, result: [
                                "ok": false,
                                "code": "backup_storage_failed",
                                "message": nativeError.localizedDescription + "；旧云备份已保留"
                            ])
                            return
                        }
                        throw error
                    }
                case "account.backup.upload":
                    let session = try await self.validPrivateAccountSession()
                    guard let snapshot = arguments["snapshot"],
                          JSONSerialization.isValidJSONObject(snapshot) else {
                        self.reply(requestID: requestID, error: "invalid_backup_payload")
                        return
                    }
                    let snapshotData = try JSONSerialization.data(withJSONObject: snapshot)
                    let checksum = SHA256.hash(data: snapshotData)
                        .map { String(format: "%02x", $0) }
                        .joined()
                    let capturedMilliseconds =
                        (arguments["capturedAt"] as? NSNumber)?.doubleValue ??
                        Date().timeIntervalSince1970 * 1_000
                    let capturedDate = Date(
                        timeIntervalSince1970: capturedMilliseconds / 1_000
                    )
                    let formatter = ISO8601DateFormatter()
                    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
                    let body: [String: Any] = [
                        "p_payload": snapshot,
                        "p_captured_at": formatter.string(from: capturedDate),
                        "p_source_build": String(
                            (arguments["sourceBuild"] as? String ?? "").prefix(80)
                        ),
                        "p_checksum": checksum,
                        "p_byte_count": snapshotData.count
                    ]
                    let response = try await self.privateAccountJSONRequest(
                        path: "/rest/v1/rpc/save_private_phone_backup",
                        method: "POST",
                        body: body,
                        bearer: session.accessToken
                    )
                    var result = self.privateAccountPublicResult(response)
                    if response.status >= 200, response.status < 300 {
                        result["ok"] = true
                        result["byteCount"] = snapshotData.count
                        result["checksum"] = checksum
                        if let rows = response.body as? [[String: Any]], let row = rows.first {
                            result["backup"] = row
                        }
                    }
                    self.reply(requestID: requestID, result: result)
                case "account.backup.restore":
                    let session = try await self.validPrivateAccountSession()
                    if let fileRow = try await self.privateBackupFileMetadata(
                        session: session
                    ) {
                        let restored = try await self.restorePrivateBackupFile(
                            metadata: fileRow,
                            session: session
                        )
                        self.reply(requestID: requestID, result: restored)
                        return
                    }
                    let response = try await self.privateAccountJSONRequest(
                        path: "/rest/v1/private_phone_backups" +
                            "?select=revision,captured_at,uploaded_at,source_build,checksum,byte_count,payload" +
                            "&order=captured_at.desc&limit=1",
                        method: "GET",
                        bearer: session.accessToken
                    )
                    self.reply(
                        requestID: requestID,
                        result: self.privateBackupResult(response, includesPayload: true)
                    )
                case "companion.controller.claim":
                    let session = try await self.validPrivateAccountSession()
                    let target = (arguments["target"] as? String ?? "")
                        .trimmingCharacters(in: .whitespacesAndNewlines)
                    let ownerSecret = arguments["ownerSecret"] as? String ?? ""
                    guard target.range(
                        of: "^yb_[a-z0-9]{20,96}$",
                        options: .regularExpression
                    ) != nil, ownerSecret.count >= 24 else {
                        self.reply(requestID: requestID, error: "invalid_controller_claim")
                        return
                    }
                    let instanceID = try self.privateControllerInstanceID()
                    let identity = CompanionSyncService.shared
                        .privateControllerDeviceIdentity()
                    let seed = Data((instanceID + ":" + target).utf8)
                    let generatedDeviceSecret = Data(
                        SHA256.hash(data: seed)
                    ).base64EncodedString()
                        .replacingOccurrences(of: "+", with: "-")
                        .replacingOccurrences(of: "/", with: "_")
                        .replacingOccurrences(of: "=", with: "")
                    let deviceSecret = CompanionSecretStore.load(
                        account: target
                    ) ?? generatedDeviceSecret
                    let push = CompanionPushCoordinator.shared
                    let response = try await self.privateAccountJSONRequest(
                        path: "/rest/v1/rpc/claim_private_phone_unified_controller",
                        method: "POST",
                        body: [
                            "p_target": target,
                            "p_new_owner_secret": ownerSecret,
                            "p_controller_instance_id": instanceID,
                            "p_device_secret": deviceSecret,
                            "p_device_id": identity["deviceId"] ?? "",
                            "p_device_name": identity["deviceName"] ?? "iPhone",
                            "p_apns_token": push.deviceToken,
                            "p_apns_environment": push.environment
                        ],
                        bearer: session.accessToken
                    )
                    var result = self.privateAccountPublicResult(response)
                    if response.status >= 200, response.status < 300,
                       let claimed = response.body as? [String: Any] {
                        try CompanionSyncService.shared.adoptPrivateController(
                            target: target,
                            deviceSecret: deviceSecret
                        )
                        await CompanionSyncService.shared
                            .registerPushTokenIfAvailable(
                                token: push.deviceToken,
                                environment: push.environment,
                                quiet: true
                            )
                        result = claimed
                        result["ok"] = true
                    }
                    self.reply(requestID: requestID, result: result)
                default:
                    self.reply(requestID: requestID, error: "unsupported_account_action")
                }
            } catch {
                self.reply(
                    requestID: requestID,
                    result: self.privateAccountFailureResult(error)
                )
            }
        }
    }

    private func normalizedPrivatePhone(_ raw: String) -> String? {
        let digits = raw.filter { $0.isNumber }
        let local: String
        if digits.hasPrefix("86"), digits.count == 13 {
            local = String(digits.dropFirst(2))
        } else {
            local = digits
        }
        guard local.range(of: "^1[3-9][0-9]{9}$", options: .regularExpression) != nil else {
            return nil
        }
        return "+86" + local
    }

    private func privateAccountLoginEmail(_ phone: String) -> String {
        let digits = phone.filter { $0.isNumber }
        return "smallphone." + digits + "@example.com"
    }

    private func privateAccountStatus(
        _ session: PrivateAccountSession?
    ) -> [String: Any] {
        guard let session else {
            return ["ok": true, "loggedIn": false]
        }
        let local = String(session.phone.suffix(11))
        let prefix = String(local.prefix(3))
        let suffix = String(local.suffix(4))
        return [
            "ok": true,
            "loggedIn": true,
            "maskedPhone": prefix + "****" + suffix,
            "userId": session.userID
        ]
    }

    private func privateAccountSession(
        from body: Any?,
        fallbackPhone: String? = nil
    ) -> PrivateAccountSession? {
        guard let json = body as? [String: Any],
              let accessToken = json["access_token"] as? String,
              let refreshToken = json["refresh_token"] as? String,
              let user = json["user"] as? [String: Any],
              let userID = user["id"] as? String else {
            return nil
        }
        let absoluteExpiry = (json["expires_at"] as? NSNumber)?.doubleValue
        let lifetime = (json["expires_in"] as? NSNumber)?.doubleValue ?? 3_600
        let expiresAt = absoluteExpiry ?? (Date().timeIntervalSince1970 + lifetime)
        let phone = (user["phone"] as? String).flatMap { $0.isEmpty ? nil : $0 } ??
            fallbackPhone ?? ""
        return PrivateAccountSession(
            accessToken: accessToken,
            refreshToken: refreshToken,
            expiresAt: expiresAt,
            userID: userID,
            phone: phone
        )
    }

    private func validPrivateAccountSession() async throws -> PrivateAccountSession {
        guard let current = loadPrivateAccountSession() else {
            throw NSError(domain: "PrivatePhoneAccount", code: 401)
        }
        if current.expiresAt > Date().timeIntervalSince1970 + 120 {
            return current
        }
        if let privateAccountRenewal { return try await privateAccountRenewal.value }
        let epoch = privateAccountEpoch
        let task = Task { () throws -> PrivateAccountSession in
            let response = try await self.privateAccountJSONRequest(
                path: "/auth/v1/token?grant_type=refresh_token",
                method: "POST",
                body: ["refresh_token": current.refreshToken]
            )
            guard response.status >= 200, response.status < 300,
                  let refreshed = self.privateAccountSession(
                    from: response.body,
                    fallbackPhone: current.phone
                  ) else {
                // A gateway outage can return a temporary 401 while the refresh
                // token is still valid. Never destroy the only local recovery
                // credential because a remote refresh attempt failed. Explicit
                // sign-out remains the sole path that removes this Keychain item.
                throw NSError(
                    domain: "PrivatePhoneAccount",
                    code: response.status,
                    userInfo: [
                        NSLocalizedDescriptionKey:
                            "云端暂时无法验证，手机号登录已保留，请稍后重试"
                    ]
                )
            }
            guard epoch == self.privateAccountEpoch,
                  self.loadPrivateAccountSession()?.refreshToken == current.refreshToken else {
                throw NSError(domain: "PrivatePhoneAccount", code: 409)
            }
            try self.savePrivateAccountSession(refreshed)
            return refreshed
        }
        privateAccountRenewal = task
        defer { if epoch == privateAccountEpoch { privateAccountRenewal = nil } }
        return try await task.value
    }

    private struct PrivateAccountHTTPResponse {
        let status: Int
        let body: Any?
    }

    private func privateBackupFileMetadata(
        session: PrivateAccountSession
    ) async throws -> [String: Any]? {
        let protected = try await privateAccountJSONRequest(
            path: "/rest/v1/rpc/private_phone_backup_info_v2", method: "POST", body: [:], bearer: session.accessToken)
        if protected.status >= 200, protected.status < 300,
           let info = protected.body as? [String: Any], info["preservationVersion"] as? Int == 1 {
            return info["backup"] as? [String: Any]
        }
        guard protected.status == 404 else {
            throw NSError(domain: "PrivateBackupManifest", code: protected.status,
                userInfo: [NSLocalizedDescriptionKey: "云备份索引暂时无法确认，未认定为空"])
        }
        let response = try await privateAccountJSONRequest(
            path: "/rest/v1/private_phone_backup_files" +
                "?select=revision,captured_at,uploaded_at,source_build,checksum,byte_count,storage_prefix,part_count,chunk_size" +
                "&order=captured_at.desc&limit=1",
            method: "GET",
            bearer: session.accessToken
        )
        // Old servers do not have the file manifest table yet.  Keeping this
        // fallback lets the shipped App restore the untouched legacy jsonb row
        // until the migration is deployed.
        if response.status == 404 { return nil }
        guard response.status >= 200, response.status < 300 else {
            throw NSError(
                domain: "PrivateBackupManifest",
                code: response.status,
                userInfo: [
                    NSLocalizedDescriptionKey:
                        "云备份索引暂时无法读取；旧备份仍保留"
                ]
            )
        }
        return (response.body as? [[String: Any]])?.first
    }

    private func privateBackupObjectName(
        prefix: String,
        partIndex: Int
    ) -> String {
        prefix + "/part-" + String(format: "%05d", partIndex) + ".bin"
    }

    private func privateBackupStorageURL(objectName: String) -> URL {
        let allowed = CharacterSet.urlPathAllowed.subtracting(
            CharacterSet(charactersIn: "?#")
        )
        let encoded = objectName
            .split(separator: "/", omittingEmptySubsequences: true)
            .map {
                String($0).addingPercentEncoding(
                    withAllowedCharacters: allowed
                ) ?? String($0)
            }
            .joined(separator: "/")
        return URL(
            string: Self.privateAccountBaseURL +
                "/storage/v1/object/" +
                Self.privateBackupBucket + "/" + encoded
        )!
    }

    private func privateBackupStorageRequest(
        objectName: String,
        method: String,
        session: PrivateAccountSession
    ) -> URLRequest {
        var request = URLRequest(
            url: privateBackupStorageURL(objectName: objectName)
        )
        request.httpMethod = method
        request.timeoutInterval = 120
        request.setValue(
            Self.privateAccountAPIKey,
            forHTTPHeaderField: "apikey"
        )
        request.setValue(
            "Bearer " + session.accessToken,
            forHTTPHeaderField: "Authorization"
        )
        return request
    }

    private func restorePrivateBackupFile(
        metadata: [String: Any],
        session: PrivateAccountSession
    ) async throws -> [String: Any] {
        let prefix = metadata["storage_prefix"] as? String ?? ""
        let partCount = (metadata["part_count"] as? NSNumber)?.intValue ?? 0
        let byteCount = (metadata["byte_count"] as? NSNumber)?.int64Value ?? 0
        let expectedChecksum = metadata["checksum"] as? String ?? ""
        guard prefix.hasPrefix(session.userID + "/"),
              !prefix.contains(".."),
              partCount > 0,
              partCount <= 256,
              byteCount > 0,
              expectedChecksum.range(
                of: "^[0-9a-f]{64}$",
                options: .regularExpression
              ) != nil else {
            throw NSError(
                domain: "PrivateBackupRestore",
                code: 400,
                userInfo: [
                    NSLocalizedDescriptionKey: "云备份索引不完整，未改动本机数据"
                ]
            )
        }
        var archive = Data()
        if byteCount <= Int64(Int.max) {
            archive.reserveCapacity(Int(byteCount))
        }
        for partIndex in 0..<partCount {
            let objectName = privateBackupObjectName(
                prefix: prefix,
                partIndex: partIndex
            )
            let request = privateBackupStorageRequest(
                objectName: objectName,
                method: "GET",
                session: session
            )
            let (part, response) = try await URLSession.shared.data(for: request)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard status >= 200, status < 300, !part.isEmpty else {
                throw NSError(
                    domain: "PrivateBackupRestore",
                    code: status,
                    userInfo: [
                        NSLocalizedDescriptionKey:
                            "云备份第 \(partIndex + 1)/\(partCount) 段读取失败；旧备份仍保留"
                    ]
                )
            }
            archive.append(part)
            guard Int64(archive.count) <= byteCount else {
                throw NSError(
                    domain: "PrivateBackupRestore",
                    code: 422,
                    userInfo: [
                        NSLocalizedDescriptionKey: "云备份长度校验失败，未改动本机数据"
                    ]
                )
            }
        }
        guard Int64(archive.count) == byteCount else {
            throw NSError(
                domain: "PrivateBackupRestore",
                code: 422,
                userInfo: [
                    NSLocalizedDescriptionKey: "云备份内容不完整，未改动本机数据"
                ]
            )
        }
        let actualChecksum = SHA256.hash(data: archive)
            .map { String(format: "%02x", $0) }
            .joined()
        guard actualChecksum == expectedChecksum,
              let payload = try? JSONSerialization.jsonObject(with: archive),
              payload is [String: Any] else {
            throw NSError(
                domain: "PrivateBackupRestore",
                code: 422,
                userInfo: [
                    NSLocalizedDescriptionKey: "云备份校验失败，未改动本机数据"
                ]
            )
        }
        var row = metadata
        row["payload"] = payload
        return ["ok": true, "found": true, "backup": row]
    }

    private func deletePrivateBackupParts(
        prefix: String,
        partCount: Int,
        session: PrivateAccountSession
    ) async {
        guard prefix.hasPrefix(session.userID + "/"),
              !prefix.contains(".."),
              partCount > 0,
              partCount <= 256 else { return }
        for partIndex in 0..<partCount {
            let request = privateBackupStorageRequest(
                objectName: privateBackupObjectName(
                    prefix: prefix,
                    partIndex: partIndex
                ),
                method: "DELETE",
                session: session
            )
            _ = try? await URLSession.shared.data(for: request)
        }
    }

    private func privateAccountJSONRequest(
        path: String,
        method: String,
        body: [String: Any]? = nil,
        bearer: String? = nil
    ) async throws -> PrivateAccountHTTPResponse {
        guard let url = URL(string: Self.privateAccountBaseURL + path) else {
            throw NSError(domain: "PrivatePhoneAccount", code: 400)
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 45
        request.setValue(Self.privateAccountAPIKey, forHTTPHeaderField: "apikey")
        request.setValue(
            "Bearer " + (bearer ?? Self.privateAccountAPIKey),
            forHTTPHeaderField: "Authorization"
        )
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let body {
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        let object = data.isEmpty ? nil : try? JSONSerialization.jsonObject(with: data)
        return PrivateAccountHTTPResponse(status: status, body: object)
    }

    private func privateAccountFailureResult(_ error: Error) -> [String: Any] {
        let nsError = error as NSError
        let detail = nsError.localizedDescription
        if detail.contains("手机号登录已保留") || detail.contains("云端暂时无法验证") {
            return [
                "ok": false,
                "code": "account_auth_temporarily_unavailable",
                "message": detail
            ]
        }
        if nsError.domain == NSURLErrorDomain {
            if nsError.code == URLError.timedOut.rawValue {
                return [
                    "ok": false,
                    "code": "account_auth_timeout",
                    "message": "账号认证服务器响应超时；手机号登录凭证仍保留在本机，请稍后刷新"
                ]
            }
            if [
                URLError.notConnectedToInternet.rawValue,
                URLError.networkConnectionLost.rawValue,
                URLError.cannotConnectToHost.rawValue,
                URLError.cannotFindHost.rawValue,
                URLError.dnsLookupFailed.rawValue
            ].contains(nsError.code) {
                return [
                    "ok": false,
                    "code": "account_network_unavailable",
                    "message": "当前网络无法连接账号服务器；手机号登录凭证仍保留在本机"
                ]
            }
        }
        return [
            "ok": false,
            "code": "account_request_failed",
            "message": "账号服务器暂时不可用；手机号登录凭证仍保留在本机，请稍后刷新"
        ]
    }

    private func privateAccountPublicResult(
        _ response: PrivateAccountHTTPResponse
    ) -> [String: Any] {
        let ok = response.status >= 200 && response.status < 300
        let json = response.body as? [String: Any]
        let rawMessage = (json?["msg"] as? String) ??
            (json?["message"] as? String) ??
            (json?["error_description"] as? String) ?? ""
        let message: String
        if ok {
            message = "操作成功"
        } else if response.status == 429 {
            message = "登录尝试太频繁，请稍后再试"
        } else if rawMessage.localizedCaseInsensitiveContains("invalid login") ||
                    rawMessage.localizedCaseInsensitiveContains("invalid credentials") {
            message = "手机号或密码不正确"
        } else if rawMessage.localizedCaseInsensitiveContains("email not confirmed") {
            message = "私人账号尚未确认，请检查 Supabase 用户状态"
        } else {
            message = rawMessage.isEmpty ? "账号服务请求失败" : rawMessage
        }
        return [
            "ok": ok,
            "status": response.status,
            "code": (json?["error_code"] as? String) ?? "",
            "message": message
        ]
    }

    private func privateBackupResult(
        _ response: PrivateAccountHTTPResponse,
        includesPayload: Bool
    ) -> [String: Any] {
        guard response.status >= 200, response.status < 300 else {
            return privateAccountPublicResult(response)
        }
        guard let rows = response.body as? [[String: Any]], let row = rows.first else {
            return ["ok": true, "found": false]
        }
        var result: [String: Any] = ["ok": true, "found": true, "backup": row]
        if includesPayload, row["payload"] == nil {
            result = ["ok": false, "found": false, "message": "云备份内容不完整"]
        }
        return result
    }

    private var privateAccountSessionReadError: OSStatus?

    private func loadPrivateAccountSession() -> PrivateAccountSession? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.privateAccountKeychainService,
            kSecAttrAccount as String: "primary",
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        privateAccountSessionReadError = status == errSecSuccess || status == errSecItemNotFound ? nil : status
        guard status == errSecSuccess, let data = result as? Data else { return nil }
        guard let session = try? JSONDecoder().decode(PrivateAccountSession.self, from: data) else {
            privateAccountSessionReadError = errSecDecode
            return nil
        }
        return session
    }

    private func savePrivateAccountSession(_ session: PrivateAccountSession) throws {
        let previousUserID = loadPrivateAccountSession()?.userID
        let data = try JSONEncoder().encode(session)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.privateAccountKeychainService,
            kSecAttrAccount as String: "primary"
        ]
        // PRIVATE_ACCOUNT_ATOMIC_CREDENTIAL_V1: a failed renewal must retain the previous session.
        let attributes: [String: Any] = [kSecValueData as String: data]
        var status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        if status == errSecItemNotFound {
            var item = query
            item[kSecValueData as String] = data
            item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            status = SecItemAdd(item as CFDictionary, nil)
        }
        guard status == errSecSuccess else {
            throw NSError(domain: NSOSStatusErrorDomain, code: Int(status))
        }
        if previousUserID != session.userID { PrivateShortcutStore.revokeLocalAccessImmediately() }
    }

    private func deletePrivateAccountSession() {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.privateAccountKeychainService,
            kSecAttrAccount as String: "primary"
        ]
        SecItemDelete(query as CFDictionary)
    }

    private func privateControllerInstanceID() throws -> String {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.privateControllerKeychainService,
            kSecAttrAccount as String: "instance",
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: CFTypeRef?
        if SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
           let data = result as? Data,
           let saved = String(data: data, encoding: .utf8),
           saved.count >= 16 {
            return saved
        }

        let instanceID = "private-ios-" + UUID().uuidString.lowercased()
        var insert = query
        insert.removeValue(forKey: kSecReturnData as String)
        insert.removeValue(forKey: kSecMatchLimit as String)
        insert[kSecValueData as String] = Data(instanceID.utf8)
        insert[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let deleteQuery: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: Self.privateControllerKeychainService,
            kSecAttrAccount as String: "instance"
        ]
        SecItemDelete(deleteQuery as CFDictionary)
        let status = SecItemAdd(insert as CFDictionary, nil)
        guard status == errSecSuccess else {
            throw NSError(domain: NSOSStatusErrorDomain, code: Int(status))
        }
        return instanceID
    }

    private func emitHomeKitLockEvent(_ event: [String: Any]) {
        guard JSONSerialization.isValidJSONObject(event),
              let data = try? JSONSerialization.data(withJSONObject: event),
              let json = String(data: data, encoding: .utf8) else {
            return
        }
        webView?.evaluateJavaScript(
            "window.dispatchEvent(new CustomEvent('small-phone-homekit-lock-event', { detail: \(json) }));"
        )
    }

    func announceReady() {
        let script = """
        window.dispatchEvent(new CustomEvent('small-phone-native-ready', {
          detail: { contractVersion: \(Self.contractVersion), appKind: 'private-small-phone' }
        }));
        """
        webView?.evaluateJavaScript(script)
    }

    private func reply(
        requestID: String,
        result: [String: Any]? = nil,
        error: String? = nil
    ) {
        var payload: [String: Any] = ["requestId": requestID]
        if let result {
            payload["result"] = result
        }
        if let error {
            payload["error"] = error
        }
        guard JSONSerialization.isValidJSONObject(payload),
              let data = try? JSONSerialization.data(withJSONObject: payload),
              let json = String(data: data, encoding: .utf8) else {
            return
        }
        webView?.evaluateJavaScript(
            "window.__smallPhoneNativeReply && window.__smallPhoneNativeReply(\(json));"
        )
    }
}

@MainActor
// Remote K recordings only. Never starts AVAudioEngine or the iPhone microphone.
private final class RobotFileSpeechRecognizer {
    private var jobID = UUID()
    private var task: SFSpeechRecognitionTask?
    private var recognizer: SFSpeechRecognizer?
    private var completion: ((Result<String, Error>) -> Void)?
    private var file: URL?
    private var timeout: DispatchWorkItem?

    private func failure(_ text: String) -> NSError {
        NSError(domain: "RobotSpeech", code: 1, userInfo: [NSLocalizedDescriptionKey: text])
    }
    func transcribe(_ base64: String, completion: @escaping (Result<String, Error>) -> Void) {
        guard self.completion == nil else { completion(.failure(failure("上一段小 K 语音仍在识别"))); return }
        guard base64.count <= 1_280_060, let data = Data(base64Encoded: base64), data.count >= 44,
              data.count <= 960_044, String(data: data.prefix(4), encoding: .ascii) == "RIFF",
              String(data: data.subdata(in: 8..<12), encoding: .ascii) == "WAVE" else {
            completion(.failure(failure("小 K 上传的录音不是有效 WAV 文件"))); return
        }
        self.completion = completion
        let job = UUID(); self.jobID = job
        let deadline = DispatchWorkItem { [weak self] in
            guard let self = self, self.jobID == job else { return }
            self.finish(.failure(self.failure("中文语音识别等待超过 50 秒")))
        }
        timeout = deadline
        DispatchQueue.main.asyncAfter(deadline: .now() + 50, execute: deadline)
        SFSpeechRecognizer.requestAuthorization { status in
            DispatchQueue.main.async { [weak self] in
                guard let self = self, self.completion != nil, self.jobID == job else { return }
                guard status == .authorized else {
                    self.finish(.failure(self.failure("小手机没有获得语音识别权限"))); return
                }
                guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "zh-CN")), recognizer.isAvailable else {
                    self.finish(.failure(self.failure("系统中文语音识别当前不可用"))); return
                }
                do {
                    let url = FileManager.default.temporaryDirectory.appendingPathComponent("k-speech-\(UUID().uuidString).wav")
                    self.file = url
                    try data.write(to: url, options: [.atomic, .completeFileProtection])
                    let request = SFSpeechURLRecognitionRequest(url: url)
                    request.shouldReportPartialResults = false
                    self.recognizer = recognizer
                    self.task = recognizer.recognitionTask(with: request) { [weak self] result, error in
                        DispatchQueue.main.async {
                            guard let self = self, self.completion != nil, self.jobID == job else { return }
                            if let result = result, result.isFinal {
                                let text = result.bestTranscription.formattedString.trimmingCharacters(in: .whitespacesAndNewlines)
                                self.finish(text.isEmpty ? .failure(self.failure("中文语音识别没有返回文字")) : .success(text))
                            } else if let error = error { self.finish(.failure(error)) }
                        }
                    }
                } catch { self.finish(.failure(error)) }
            }
        }
    }
    private func finish(_ result: Result<String, Error>) {
        guard let done = completion else { return }
        completion = nil; timeout?.cancel(); timeout = nil
        task?.cancel(); task = nil; recognizer = nil
        if let file = file { try? FileManager.default.removeItem(at: file) }
        file = nil; done(result)
    }
}

@MainActor
private final class NativeSpeechRecognitionController {
    private var audioEngine: AVAudioEngine?
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var sessionID = ""
    private var eventHandler: (([String: Any]) -> Void)?
    private var startToken = UUID()
    private var tapInstalled = false
    private var partialCommitTask: Task<Void, Never>?
    private var restartTask: Task<Void, Never>?
    private var latestTranscript = ""
    private var language = "zh-CN"
    private var recognitionGeneration = UUID()
    private var isActive = false
    private var isPaused = false
    private var restartFailures = 0

    func start(
        sessionID: String,
        language: String,
        onEvent: @escaping ([String: Any]) -> Void,
        completion: @escaping (String?) -> Void
    ) {
        stop(notify: false)
        let token = UUID()
        startToken = token
        self.sessionID = sessionID
        self.language = language
        eventHandler = onEvent
        isActive = true
        isPaused = false

        SFSpeechRecognizer.requestAuthorization { status in
            Task { @MainActor [weak self] in
                guard let self, self.startToken == token else { return }
                guard status == .authorized else {
                    completion("speech_permission_denied")
                    self.stop(notify: false)
                    return
                }
                AVAudioApplication.requestRecordPermission { allowed in
                    Task { @MainActor [weak self] in
                        guard let self, self.startToken == token else { return }
                        guard allowed else {
                            completion("microphone_permission_denied")
                            self.stop(notify: false)
                            return
                        }
                        do {
                            try self.beginRecognition(language: language)
                            completion(nil)
                        } catch {
                            completion("native_speech_start_failed")
                            self.stop(notify: false)
                        }
                    }
                }
            }
        }
    }

    func stop(notify: Bool) {
        startToken = UUID()
        isActive = false
        isPaused = false
        recognitionGeneration = UUID()
        partialCommitTask?.cancel()
        partialCommitTask = nil
        restartTask?.cancel()
        restartTask = nil
        cleanupCurrentRecognition(deactivateAudioSession: true)
        if notify, !sessionID.isEmpty {
            emit(type: "end")
        }
        reset()
    }

    func pause() {
        guard isActive, !isPaused else { return }
        isPaused = true
        recognitionGeneration = UUID()
        partialCommitTask?.cancel()
        partialCommitTask = nil
        restartTask?.cancel()
        restartTask = nil
        latestTranscript = ""
        cleanupCurrentRecognition(deactivateAudioSession: true)
    }

    func resume() throws {
        guard isActive, isPaused, !sessionID.isEmpty else { return }
        isPaused = false
        do {
            try beginRecognition(language: language)
            restartFailures = 0
        } catch {
            isPaused = true
            throw error
        }
    }

    func rebuild() throws {
        guard isActive, !sessionID.isEmpty else { return }
        isPaused = true
        recognitionGeneration = UUID()
        partialCommitTask?.cancel()
        partialCommitTask = nil
        restartTask?.cancel()
        restartTask = nil
        latestTranscript = ""
        cleanupCurrentRecognition(deactivateAudioSession: true)
        isPaused = false
        do {
            try beginRecognition(language: language)
            restartFailures = 0
        } catch {
            isPaused = true
            throw error
        }
    }

    private func beginRecognition(
        language: String,
        preserveAudioSession: Bool = false
    ) throws {
        guard isActive, !isPaused, !sessionID.isEmpty else { return }
        guard let recognizer = SFSpeechRecognizer(
            locale: Locale(identifier: language)
        ), recognizer.isAvailable else {
            throw NativeSpeechError.unavailable
        }

        if !preserveAudioSession {
            let audioSession = AVAudioSession.sharedInstance()
            try audioSession.setCategory(
                .playAndRecord,
                mode: .voiceChat,
                options: [.defaultToSpeaker, .allowBluetoothHFP, .mixWithOthers]
            )
            try audioSession.setActive(true, options: .notifyOthersOnDeactivation)
        }

        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        self.request = request

        let engine = AVAudioEngine()
        audioEngine = engine
        let input = engine.inputNode
        if #available(iOS 13.0, *) {
            try input.setVoiceProcessingEnabled(true)
        }
        let format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else {
            throw NativeSpeechError.noAudioInput
        }
        input.installTap(
            onBus: 0,
            bufferSize: 1_024,
            format: format
        ) { buffer, _ in
            request.append(buffer)
        }
        tapInstalled = true
        engine.prepare()
        try engine.start()

        let generation = UUID()
        recognitionGeneration = generation
        task = recognizer.recognitionTask(with: request) { [weak self] result, error in
            Task { @MainActor in
                guard let self,
                      self.isActive,
                      !self.sessionID.isEmpty,
                      self.recognitionGeneration == generation else { return }
                if let result {
                    self.restartFailures = 0
                    let transcript = result.bestTranscription.formattedString
                    self.latestTranscript = transcript
                    self.emit(
                        type: "result",
                        transcript: transcript,
                        isFinal: result.isFinal
                    )
                    if result.isFinal {
                        self.partialCommitTask?.cancel()
                        self.partialCommitTask = nil
                        self.rotateRecognition(afterNanoseconds: 220_000_000)
                    } else {
                        self.schedulePartialCommit(transcript)
                    }
                } else if error != nil {
                    self.rotateRecognition(afterNanoseconds: 420_000_000)
                }
            }
        }
    }

    private func schedulePartialCommit(_ transcript: String) {
        partialCommitTask?.cancel()
        guard !transcript.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else {
            partialCommitTask = nil
            return
        }
        let session = sessionID
        partialCommitTask = Task { @MainActor [weak self] in
            // Give Apple's partial transcription enough time to revise the
            // last words before they are committed to the conversation.
            try? await Task.sleep(nanoseconds: 1_650_000_000)
            guard !Task.isCancelled else { return }
            guard let self,
                  self.sessionID == session,
                  !self.latestTranscript.isEmpty else { return }
            self.emit(
                type: "result",
                transcript: self.latestTranscript,
                isFinal: true
            )
            self.rotateRecognition(afterNanoseconds: 220_000_000)
        }
    }

    private func rotateRecognition(afterNanoseconds delay: UInt64) {
        guard isActive, !isPaused, !sessionID.isEmpty else { return }
        recognitionGeneration = UUID()
        partialCommitTask?.cancel()
        partialCommitTask = nil
        restartTask?.cancel()
        restartTask = nil
        latestTranscript = ""
        // Keep the play-and-record session alive between continuous chunks.
        // Deactivating it here lets iOS suspend the microphone as soon as the
        // user switches to another App during a call.
        cleanupCurrentRecognition(deactivateAudioSession: false)

        let session = sessionID
        restartTask = Task { @MainActor [weak self] in
            try? await Task.sleep(nanoseconds: delay)
            guard !Task.isCancelled,
                  let self,
                  self.isActive,
                  !self.isPaused,
                  self.sessionID == session else { return }
            do {
                // A completed sentence only rotates Speech's engine/request.
                // The active play-and-record session may also be carrying the
                // WKWebView camera preview; reapplying its category here can
                // leave the video track live while its frames stop advancing.
                try self.beginRecognition(
                    language: self.language,
                    preserveAudioSession: true
                )
                self.restartFailures = 0
            } catch {
                self.restartFailures += 1
                let retryDelay = UInt64(min(2_000, 300 + self.restartFailures * 250)) * 1_000_000
                self.rotateRecognition(afterNanoseconds: retryDelay)
            }
        }
    }

    private func cleanupCurrentRecognition(deactivateAudioSession: Bool) {
        if let engine = audioEngine {
            if engine.isRunning {
                engine.stop()
            }
            if tapInstalled {
                engine.inputNode.removeTap(onBus: 0)
                tapInstalled = false
            }
            engine.reset()
        }
        request?.endAudio()
        task?.cancel()
        request = nil
        task = nil
        audioEngine = nil
        if deactivateAudioSession {
            try? AVAudioSession.sharedInstance().setActive(
                false,
                options: .notifyOthersOnDeactivation
            )
        }
    }

    private func emit(
        type: String,
        transcript: String = "",
        isFinal: Bool = false,
        error: String = ""
    ) {
        guard !sessionID.isEmpty else { return }
        var event: [String: Any] = [
            "sessionId": sessionID,
            "type": type
        ]
        if !transcript.isEmpty {
            event["transcript"] = transcript
            event["isFinal"] = isFinal
        }
        if !error.isEmpty {
            event["error"] = error
        }
        eventHandler?(event)
    }

    private func reset() {
        partialCommitTask?.cancel()
        partialCommitTask = nil
        restartTask?.cancel()
        restartTask = nil
        request = nil
        task = nil
        sessionID = ""
        eventHandler = nil
        latestTranscript = ""
        language = "zh-CN"
        restartFailures = 0
        isPaused = false
    }

    private enum NativeSpeechError: Error {
        case unavailable
        case noAudioInput
    }
}

// File work and incremental hashing run on a dedicated actor, never on the UI actor.
private actor PrivateBackupFileStore {
    static let shared = PrivateBackupFileStore()
    struct Prepared: Sendable {
        let url: URL
        let bytes: Int64
        let capturedAt: Double
        let build: String
        let checksum: String
        let missingImages: Int
    }
    struct Progress: Sendable {
        let phase: String
        let sentBytes: Int64
        let expectedBytes: Int64
    }
    private struct Job {
        let token: String; let owner: String; let url: URL; let handle: FileHandle
        let size: Int64; let capturedAt: Double; let build: String; let missingImages: Int
        var written: Int64 = 0; var hash = SHA256(); var prepared = false
        var uploadSent: Int64 = 0; var uploadExpected: Int64 = 0
    }
    private var job: Job?
    private func failure(_ message: String) -> NSError {
        NSError(domain: "PrivateBackup", code: 400, userInfo: [NSLocalizedDescriptionKey: message])
    }
    func begin(owner: String, size: Int64, capturedAt: Double, build: String, missingImages: Int = 0) throws -> String {
        guard job == nil else { throw failure("原生备份仍在进行，请稍后刷新状态") }
        guard size > 1, capturedAt.isFinite, capturedAt > 0, (0...1_000_000).contains(missingImages) else { throw failure("备份大小或时间无效") }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent("NorthPrivateBackupStaging", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        // Only our own staging files; a process restart makes old transfers unrecoverable.
        for url in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] {
            if url.lastPathComponent.hasPrefix("backup-") { try? FileManager.default.removeItem(at: url) }
        }
        let token = UUID().uuidString, url = folder.appendingPathComponent("backup-" + token + ".json")
        guard FileManager.default.createFile(atPath: url.path, contents: nil) else { throw failure("无法创建备份临时文件") }
        do {
            let handle = try FileHandle(forWritingTo: url)
            job = Job(token: token, owner: owner, url: url, handle: handle, size: size, capturedAt: capturedAt, build: build, missingImages: missingImages)
            return token
        } catch { try? FileManager.default.removeItem(at: url); throw error }
    }
    func append(token: String, owner: String, offset: Int64, base64: String) throws {
        guard var current = job, current.token == token, current.owner == owner, !current.prepared,
              offset == current.written, base64.utf8.count <= 350000,
              let data = Data(base64Encoded: base64), !data.isEmpty, data.count <= 262144,
              Int64(data.count) <= current.size - current.written else { throw failure("备份分块顺序或账号不匹配，未上传") }
        try current.handle.write(contentsOf: data)
        current.hash.update(data: data); current.written += Int64(data.count); job = current
    }
    func prepare(token: String, owner: String) throws -> Prepared {
        guard var current = job, current.token == token, current.owner == owner,
              current.written == current.size, !current.prepared else { throw failure("备份文件未完整接收，未上传") }
        let checksum = current.hash.finalize().map { String(format: "%02x", $0) }.joined()
        try current.handle.synchronize(); try current.handle.close()
        current.prepared = true; job = current
        return Prepared(
            url: current.url,
            bytes: current.size,
            capturedAt: current.capturedAt,
            build: current.build,
            checksum: checksum,
            missingImages: current.missingImages
        )
    }
    func readPart(
        token: String,
        owner: String,
        offset: Int64,
        maximumBytes: Int
    ) throws -> Data {
        guard let current = job,
              current.token == token,
              current.owner == owner,
              current.prepared,
              offset >= 0,
              offset < current.size,
              maximumBytes > 0 else {
            throw failure("备份分块读取状态无效")
        }
        let handle = try FileHandle(forReadingFrom: current.url)
        defer { try? handle.close() }
        try handle.seek(toOffset: UInt64(offset))
        let remaining = current.size - offset
        let requested = min(Int64(maximumBytes), remaining)
        guard let data = try handle.read(upToCount: Int(requested)),
              Int64(data.count) == requested else {
            throw failure("备份分块读取不完整")
        }
        return data
    }
    func updateUploadProgress(
        token: String,
        owner: String,
        sentBytes: Int64,
        expectedBytes: Int64
    ) {
        guard var current = job,
              current.token == token,
              current.owner == owner,
              current.prepared else { return }
        current.uploadSent = max(current.uploadSent, sentBytes)
        current.uploadExpected = max(current.uploadExpected, expectedBytes)
        job = current
    }
    func progress(token: String, owner: String) throws -> Progress {
        guard let current = job,
              current.token == token,
              current.owner == owner else {
            throw failure("备份上传任务已经结束或不存在")
        }
        return Progress(
            phase: current.prepared ? "upload" : "transfer",
            sentBytes: current.uploadSent,
            expectedBytes: current.uploadExpected
        )
    }
    func remove(token: String) {
        guard let current = job, current.token == token else { return }
        try? current.handle.close(); try? FileManager.default.removeItem(at: current.url); job = nil
    }
}

private final class PrivateBackupUploadProgressDelegate: NSObject,
    URLSessionTaskDelegate, @unchecked Sendable {
    private let onProgress: @Sendable (Int64, Int64) -> Void

    init(onProgress: @escaping @Sendable (Int64, Int64) -> Void) {
        self.onProgress = onProgress
    }

    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        didSendBodyData bytesSent: Int64,
        totalBytesSent: Int64,
        totalBytesExpectedToSend: Int64
    ) {
        onProgress(totalBytesSent, totalBytesExpectedToSend)
    }
}

// NATIVE_IMAGE_PICKER_V1: closes the photo picker and hands the chosen items back to the bridge.
final class PickedImagesDelegate: NSObject, PHPickerViewControllerDelegate {
    private let onFinish: ([PHPickerResult]) -> Void
    init(onFinish: @escaping ([PHPickerResult]) -> Void) { self.onFinish = onFinish }
    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        onFinish(results)
    }
}

// User-approved isolated game viewer. No bridge, bootstrap scripts, account store or file access.
@MainActor
private final class PrivateCodeGameController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let html: String
    private let hideTitleBar: Bool
    private var gameView: WKWebView?
    init(html: String, title: String, hideTitleBar: Bool = false) {
        self.html = html
        self.hideTitleBar = hideTitleBar
        super.init(nibName: nil, bundle: nil)
        self.title = title
    }
    required init?(coder: NSCoder) { nil }
    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        // CHRISTMAS_IMMERSIVE_PLAYER_V1: only an explicitly requested tree window hides its bar.
        if hideTitleBar {
            navigationController?.setNavigationBarHidden(true, animated: false)
            view.backgroundColor = .black
            let edge = UIScreenEdgePanGestureRecognizer(target: self, action: #selector(closeFromLeftEdge(_:)))
            edge.edges = .left
            view.addGestureRecognizer(edge)
        } else {
            navigationItem.rightBarButtonItem = UIBarButtonItem(title: "关闭", style: .done, target: self, action: #selector(closeGame))
        }
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController = WKUserContentController()
        let browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(browser)
        NSLayoutConstraint.activate([
            browser.topAnchor.constraint(equalTo: hideTitleBar ? view.topAnchor : view.safeAreaLayoutGuide.topAnchor),
            browser.bottomAnchor.constraint(equalTo: hideTitleBar ? view.bottomAnchor : view.safeAreaLayoutGuide.bottomAnchor),
            browser.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            browser.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])
        gameView = browser
        browser.loadHTMLString(html, baseURL: nil)
    }
    override var prefersStatusBarHidden: Bool { hideTitleBar }
    @objc private func closeFromLeftEdge(_ gesture: UIScreenEdgePanGestureRecognizer) {
        guard hideTitleBar, gesture.state == .ended, gesture.translation(in: view).x > 60 else { return }
        closeGame()
    }
    @objc private func closeGame() {
        gameView?.stopLoading()
        gameView?.loadHTMLString("", baseURL: nil)
        gameView?.removeFromSuperview()
        gameView = nil
        dismiss(animated: true)
    }
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url
        decisionHandler(url?.scheme == "about" && navigationAction.targetFrame?.isMainFrame == true ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(.deny)
    }
}


// External cards run in a separate ephemeral WebView. The only message channel is
// protocol data routed back to the permission-checking MCP host; no system actions.
@MainActor
private final class PrivateMCPCardRelay: NSObject, WKScriptMessageHandler {
    weak var owner: PrivateMCPCardView?
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let data = message.body as? [String: Any] else { return }
        owner?.emit(data)
    }
}
@MainActor
private final class PrivateMCPCardView: UIView, WKNavigationDelegate, WKUIDelegate {
    private let id: String
    private weak var host: WKWebView?
    private var browser: WKWebView!
    init(id: String, host: WKWebView, html: String) {
        self.id = id; self.host = host
        super.init(frame: .zero)
        clipsToBounds = true; isHidden = true
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController = WKUserContentController()
        let relay = PrivateMCPCardRelay(); relay.owner = self
        config.userContentController.add(relay, name: "mcpCard")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = .all
        browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self; browser.uiDelegate = self
        browser.isOpaque = false; browser.backgroundColor = .clear
        browser.scrollView.isScrollEnabled = false
        addSubview(browser)
        browser.loadHTMLString(html, baseURL: nil)
    }
    required init?(coder: NSCoder) { nil }
    func setContentFrame(_ frame: CGRect) { browser.frame = frame }
    func dispose() {
        browser.configuration.userContentController.removeScriptMessageHandler(forName: "mcpCard")
        browser.stopLoading(); browser.loadHTMLString("", baseURL: nil)
        removeFromSuperview()
    }
    private func json(_ value: [String: Any]) -> String? {
        guard JSONSerialization.isValidJSONObject(value),
              let data = try? JSONSerialization.data(withJSONObject: value), data.count <= 1_048_576 else { return nil }
        return String(data: data, encoding: .utf8)
    }
    func emit(_ data: [String: Any]) {
        guard let encoded = json(["id": id, "data": data]) else { return }
        host?.evaluateJavaScript("window.dispatchEvent(new CustomEvent('north:mcp-card-message',{detail:\(encoded)}));", completionHandler: nil)
    }
    func receive(_ data: [String: Any]) {
        guard let encoded = json(data) else { return }
        browser.evaluateJavaScript("window.__mcpCardReceive && window.__mcpCardReceive(\(encoded));", completionHandler: nil)
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        let remote = url.scheme == "https" && url.user == nil && url.password == nil && url.host == "open.spotify.com"
        let local = ["about", "data"].contains(url.scheme ?? "")
        decisionHandler(remote || local ? .allow : .cancel)
    }
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? { nil }
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin,
                 initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType,
                 decisionHandler: @escaping (WKPermissionDecision) -> Void) { decisionHandler(.deny) }
}

// MCP_NATIVE_HTTP_V1. Only curated MCP/OAuth hosts; ephemeral, bounded, nonredirecting.
// This type uses Foundation only so the validation and streaming parser can be tested on macOS.
#endif

private final class PrivateMCPNetworkRequest: NSObject, URLSessionDataDelegate, @unchecked Sendable {
    static let hosts: Set<String> = [
        "mcp.cloudflare.com", "docs.mcp.cloudflare.com", "mcp.notion.com", "mcp.linear.app",
        "api.githubcopilot.com", "api.github.com", "github.com", "mcp.supabase.com",
        "api.supabase.com", "accounts.supabase.com", "smallphone-gmail-mcp.fenglina35.workers.dev"
    ]
    static func destination(_ raw: String) -> URL? {
        guard let u = URLComponents(string: raw), u.scheme?.lowercased() == "https",
              let host = u.host?.lowercased(), hosts.contains(host),
              u.port == nil || u.port == 443, u.user == nil, u.password == nil, u.fragment == nil,
              !(u.queryItems ?? []).contains(where: { item in
                  ["token", "key", "secret", "password", "authorization"].contains(where: { item.name.lowercased().contains($0) })
              }) else { return nil }
        return u.url
    }
    static func matchedEvent(_ text: String, id: String) -> Bool {
        for block in text.replacingOccurrences(of: "\r\n", with: "\n").components(separatedBy: "\n\n") {
            let payload = block.components(separatedBy: "\n").filter { $0.hasPrefix("data:") }
                .map { String($0.dropFirst(5)).trimmingCharacters(in: .whitespaces) }.joined(separator: "\n")
            guard let bytes = payload.data(using: .utf8),
                  let value = try? JSONSerialization.jsonObject(with: bytes) as? [String: Any],
                  value["jsonrpc"] as? String == "2.0", String(describing: value["id"] ?? "") == id,
                  value["result"] != nil || value["error"] != nil else { continue }
            return true
        }
        return false
    }
    private let request: URLRequest
    private let expectedID: String?
    private let limit: Int
    private let completed: @Sendable ([String: Any]?, String?) -> Void
    private let queue: OperationQueue
    private var session: URLSession?
    private var task: URLSessionDataTask?
    private var bytes = Data()
    private var response: HTTPURLResponse?
    private var finished = false
    init(arguments: [String: Any], completed: @escaping @Sendable ([String: Any]?, String?) -> Void) throws {
        guard let raw = arguments["url"] as? String, let url = Self.destination(raw),
              let method = arguments["method"] as? String, ["GET", "POST"].contains(method),
              let headers = arguments["headers"] as? [String: String], headers.count <= 8,
              headers.allSatisfy({ name, value in
                  ["accept", "content-type", "authorization", "mcp-protocol-version", "mcp-session-id", "mcp-method", "mcp-name"].contains(name.lowercased()) &&
                  value.utf8.count <= 16_384 && !value.unicodeScalars.contains(where: { $0.value == 13 || $0.value == 10 })
              }) else { throw URLError(.badURL) }
        let body = arguments["body"] as? String ?? ""
        guard body.utf8.count <= 131_072, method == "POST" || body.isEmpty else { throw URLError(.dataLengthExceedsMaximum) }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 45)
        request.httpMethod = method
        request.httpShouldHandleCookies = false
        for (name, value) in headers { request.setValue(value, forHTTPHeaderField: name) }
        if method == "POST" { request.httpBody = body.data(using: .utf8) }
        self.request = request
        self.expectedID = (arguments["responseId"] as? NSNumber)?.stringValue
        self.limit = min(1_048_576, max(1, arguments["limit"] as? Int ?? 1_048_576))
        self.completed = completed
        self.queue = OperationQueue(); self.queue.maxConcurrentOperationCount = 1
        super.init()
    }
    func start() {
        let config = URLSessionConfiguration.ephemeral
        config.urlCache = nil; config.urlCredentialStorage = nil; config.httpCookieStorage = nil
        config.httpShouldSetCookies = false
        config.timeoutIntervalForRequest = 45; config.timeoutIntervalForResource = 45
        session = URLSession(configuration: config, delegate: self, delegateQueue: queue)
        task = session?.dataTask(with: request); task?.resume()
    }
    func cancel() { queue.addOperation { [weak self] in self?.finish(error: "mcp_request_cancelled") } }
    private func finish(error: String? = nil) {
        guard !finished else { return }; finished = true
        var result: [String: Any]?
        if error == nil, let response, let text = String(data: bytes, encoding: .utf8) {
            var headers: [String: String] = [:]
            for name in ["Content-Type", "WWW-Authenticate", "Mcp-Session-Id", "Retry-After"] {
                if let value = response.value(forHTTPHeaderField: name) { headers[name.lowercased()] = value }
            }
            result = ["status": response.statusCode, "headers": headers, "text": text]
        }
        bytes.removeAll(); task?.cancel(); session?.invalidateAndCancel(); task = nil; session = nil
        completed(result, error ?? (result == nil ? "mcp_invalid_response" : nil))
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil) // Never forward credentials on any redirect.
    }
    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive response: URLResponse,
                    completionHandler: @escaping (URLSession.ResponseDisposition) -> Void) {
        guard let http = response as? HTTPURLResponse, !finished else { completionHandler(.cancel); return }
        self.response = http
        if http.expectedContentLength > limit { completionHandler(.cancel); finish(error: "mcp_response_too_large"); return }
        completionHandler(.allow)
    }
    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
        guard !finished else { return }
        guard data.count <= limit - bytes.count else { finish(error: "mcp_response_too_large"); return }
        bytes.append(data)
        if response?.mimeType == "text/event-stream", let expectedID,
           let text = String(data: bytes, encoding: .utf8), Self.matchedEvent(text, id: expectedID) { finish() }
    }
    func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        if let error = error as? URLError {
            finish(error: error.code == .timedOut ? "mcp_network_timeout" : "mcp_network_unavailable")
        } else { finish(error: error == nil ? nil : "mcp_network_unavailable") }
    }
}


// PRIVATE_DEVICE_SYNC_V1: one fixed account endpoint, no generic network proxy.
// PRIVATE_ACCOUNT_INSTALLATION_V1: local device identity, never supplied by JavaScript.
enum PrivateAccountInstallationID {
    private static let lock = NSLock()
    private static let service = "com.qianyi.smallphone.account.installation.v1"
    static func value() throws -> String {
        lock.lock()
        defer { lock.unlock() }
        let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service, kSecAttrAccount as String: "installation"]
        func read() throws -> String? {
            var lookup = query
            lookup[kSecReturnData as String] = true
            lookup[kSecMatchLimit as String] = kSecMatchLimitOne
            var result: CFTypeRef?
            let status = SecItemCopyMatching(lookup as CFDictionary, &result)
            if status == errSecItemNotFound { return nil }
            guard status == errSecSuccess, let data = result as? Data,
                  let text = String(data: data, encoding: .utf8), let uuid = UUID(uuidString: text) else {
                throw NSError(domain: "PrivateAccountInstallation", code: Int(status),
                    userInfo: [NSLocalizedDescriptionKey: "无法读取本机设备标识，请解锁设备后重试"])
            }
            return uuid.uuidString.lowercased()
        }
        if let stored = try read() { return stored }
        let created = UUID().uuidString.lowercased()
        var item = query
        item[kSecValueData as String] = Data(created.utf8)
        item[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(item as CFDictionary, nil)
        if status == errSecSuccess { return created }
        if status == errSecDuplicateItem, let stored = try read() { return stored }
        throw NSError(domain: "PrivateAccountInstallation", code: Int(status),
            userInfo: [NSLocalizedDescriptionKey: "无法保存本机设备标识，请解锁设备后重试"])
    }
}

private final class PrivateDeviceSyncRedirectPolicy: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

enum PrivateDeviceSyncHTTP {
    enum Kind { case sync, mcp }
    private static let network: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.urlCache = nil
        config.timeoutIntervalForRequest = 45
        config.timeoutIntervalForResource = 50
        return URLSession(configuration: config, delegate: PrivateDeviceSyncRedirectPolicy(), delegateQueue: nil)
    }()

    static func request(_ payload: [String: Any], platform: String, bearer: String, kind: Kind = .sync) async throws -> [String: Any] {
        let allowed = kind == .sync
            ? ["register", "seed", "push", "pull", "inspect", "check", "conflict", "resolve", "revoke", "primary", "media.put", "media.get", "turn.acquire", "turn.renew", "turn.finish"]
            : ["list", "put", "remove", "rpc"]
        guard let action = payload["action"] as? String, allowed.contains(action),
              !bearer.isEmpty, JSONSerialization.isValidJSONObject(payload) else {
            throw NSError(domain: "PrivateDeviceSync", code: 400, userInfo: [NSLocalizedDescriptionKey: "同步请求格式有误"])
        }
        var body = payload
        if kind == .sync { body["protocolVersion"] = 2 }
        if kind == .sync && action == "register" {
            body["installationId"] = try PrivateAccountInstallationID.value()
        }
        body["platform"] = platform
        body.removeValue(forKey: "userId")
        body.removeValue(forKey: "sessionId")
        let bytes = try JSONSerialization.data(withJSONObject: body)
        guard bytes.count <= 3_000_000 else {
            throw NSError(domain: "PrivateDeviceSync", code: 413, userInfo: [NSLocalizedDescriptionKey: "同步批次过大，请分批发送"])
        }
        let endpoint = kind == .sync ? "phone-device-sync" : "phone-mcp-vault"
        var request = URLRequest(url: URL(string: "https://qvuahlqimcfgeoetosnl.supabase.co/functions/v1/" + endpoint)!)
        request.httpMethod = "POST"
        request.httpBody = bytes
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer " + bearer, forHTTPHeaderField: "Authorization")
        request.setValue("sb_publishable_Q2j6uyn2_cFA3RdHHnG7sw_b7vqXaz0", forHTTPHeaderField: "apikey")
        let (data, response) = try await network.data(for: request)
        // PRIVATE_SYNC_STRUCTURED_FAILURE_V1: keep controlled 5xx error codes and
        // unknown execution flags; never reinterpret a failed write as safe to retry.
        guard let http = response as? HTTPURLResponse,
              (200...299).contains(http.statusCode) || (400...599).contains(http.statusCode),
              data.count <= (kind == .mcp ? 3_000_000 : 2_000_000), let result = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              result["ok"] is Bool else {
            throw NSError(domain: "PrivateDeviceSync", code: 503, userInfo: [NSLocalizedDescriptionKey: "设备同步暂时不可用，本机数据已保留"])
        }
        return result
    }
}

#if os(macOS)
@MainActor
final class MacMCPTransport {
    private var requests: [String: PrivateMCPNetworkRequest] = [:]

    func cancel(_ id: String) {
        requests.removeValue(forKey: id)?.cancel()
    }

    func request(_ arguments: [String: Any], completion: @escaping ([String: Any]?, String?) -> Void) throws {
        guard let id = arguments["id"] as? String, !id.isEmpty, id.count <= 100,
              requests[id] == nil, requests.count < 4 else {
            throw NSError(domain: "MacMCP", code: 400)
        }
        let request = try PrivateMCPNetworkRequest(arguments: arguments) { [weak self] result, error in
            DispatchQueue.main.async {
                self?.requests.removeValue(forKey: id)
                completion(result, error)
            }
        }
        requests[id] = request
        request.start()
    }
}
#endif

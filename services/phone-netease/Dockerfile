FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb AS upstream
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl python3 make g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/ncm
RUN curl -fsSL https://codeload.github.com/yanceydaisy/ncm-resonance/tar.gz/3dea79b446fc4f49dbddf5b94df967596f90a7a6 | tar -xz --strip-components=1 \
    && npm ci --registry=https://registry.npmmirror.com \
    && npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim@sha256:be979e5523c76fa4d5ca4ebd3099078f220aa47ec39c48ad5b5df9314debd6eb
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY --from=upstream /opt/ncm/dist /opt/ncm/dist
COPY --from=upstream /opt/ncm/node_modules /opt/ncm/node_modules
COPY --from=upstream /opt/ncm/package.json /opt/ncm/package.json
COPY --from=upstream /opt/ncm/LICENSE /opt/ncm/LICENSE
WORKDIR /opt/phone
COPY services/phone-netease/*.mjs services/phone-netease/
COPY native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/private-netease-data.js native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/
ENV NODE_ENV=production
USER node
EXPOSE 8080
CMD ["node", "services/phone-netease/entry.mjs"]

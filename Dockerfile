FROM node:20-slim AS builder
WORKDIR /build
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm pack

FROM ghcr.io/homebridge/homebridge:latest
WORKDIR /var/lib/homebridge
COPY --from=builder /build/*.tgz /tmp/plugin.tgz
RUN npm install /tmp/plugin.tgz && rm /tmp/plugin.tgz
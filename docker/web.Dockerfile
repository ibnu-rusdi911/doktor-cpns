# Menggunakan tag resmi Active LTS terbaru berbasis Debian Bookworm Slim (glibc-compatible untuk Cloudflare workerd/Wrangler)
FROM node:lts-bookworm-slim

# Terapkan security patch OS terbaru & bersihkan cache apt agar image tetap ringan
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace/app

# Copy manifest terlebih dahulu untuk optimalisasi layer cache Docker
COPY app/package.json app/package-lock.json* ./
RUN npm ci || npm install

# Copy entrypoint script
COPY docker/web-entrypoint.sh /usr/local/bin/web-entrypoint.sh
RUN chmod +x /usr/local/bin/web-entrypoint.sh

# Copy source code (akan di-override bind mount saat docker compose dev)
COPY app/ /workspace/app/
COPY db/ /workspace/db/

ENV HOST=0.0.0.0
ENV PORT=5173
ENV WRANGLER_SEND_METRICS=false

EXPOSE 5173

ENTRYPOINT ["/usr/local/bin/web-entrypoint.sh"]

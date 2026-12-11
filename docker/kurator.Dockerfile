# Node Active LTS + Python venv khusus microsoft/markitdown[pdf] untuk pipeline kurator offline
FROM node:lts-bookworm-slim

# Terapkan security patch OS terbaru + instal Python3 minimal untuk MarkItDown
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && apt-get install -y --no-install-recommends python3 python3-venv python3-pip \
    && rm -rf /var/lib/apt/lists/*

# Isolasi Python venv untuk microsoft/markitdown[pdf]
RUN python3 -m venv /opt/markitdown-venv \
    && /opt/markitdown-venv/bin/pip install --no-cache-dir --upgrade pip \
    && /opt/markitdown-venv/bin/pip install --no-cache-dir "markitdown[pdf]"

ENV PATH="/opt/markitdown-venv/bin:${PATH}"

WORKDIR /workspace/tools/kurator

COPY tools/kurator/package.json tools/kurator/package-lock.json* ./
RUN npm ci || npm install

COPY tools/kurator/ /workspace/tools/kurator/
COPY db/ /workspace/db/

CMD ["npm", "run", "validate"]

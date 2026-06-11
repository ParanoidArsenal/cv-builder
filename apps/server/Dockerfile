# Build context = repo root.
FROM node:24-slim

# Chromium for Puppeteer PDF export (use the system binary, not Puppeteer's bundled one).
RUN apt-get update && apt-get install -y --no-install-recommends \
      chromium fonts-liberation fonts-dejavu-core fonts-noto-core ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV PUPPETEER_SKIP_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium \
    DATABASE_URL=file:/data/cv.db \
    WEB_PRINT_BASE=http://web \
    NODE_ENV=production

WORKDIR /app
COPY . .
RUN npm install \
  && npm -w @cv/types run build \
  && (cd apps/server && npx prisma generate) \
  && npm -w @cv/server run build

WORKDIR /app/apps/server
EXPOSE 3000
# Create/sync the SQLite schema in the /data volume on start, then run the server.
CMD ["sh", "-c", "npx prisma db push --skip-generate && node dist/main.js"]

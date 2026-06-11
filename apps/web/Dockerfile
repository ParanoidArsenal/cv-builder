# Build context = repo root.
FROM node:24-slim AS build
WORKDIR /app
COPY . .
RUN PUPPETEER_SKIP_DOWNLOAD=true npm install \
  && npm -w @cv/types run build \
  && npm -w @cv/web run build

FROM nginx:alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80

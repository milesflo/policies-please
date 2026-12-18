FROM docker.io/library/node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html script.js levels.js highlight.js style.css ./
COPY vendor ./vendor
RUN npm run build

FROM docker.io/nginxinc/nginx-unprivileged:alpine
COPY --from=build /app/dist/ /usr/share/nginx/html/

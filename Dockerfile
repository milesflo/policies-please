FROM docker.io/nginxinc/nginx-unprivileged:alpine
COPY dist/ /usr/share/nginx/html/

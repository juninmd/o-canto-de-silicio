# Stage 1: Build
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# O nginx serve na raiz: com o base do GitHub Pages, o CSS e o JS apontariam para um caminho que não existe aqui
RUN SITE_BASE=/ npm run docs:build

# Stage 2: Serve (nginx-unprivileged já roda como UID 101, sem root)
FROM nginxinc/nginx-unprivileged:alpine
COPY --from=builder /app/docs/.vitepress/dist /usr/share/nginx/html
EXPOSE 8080
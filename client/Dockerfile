# ============================================================================
#  Dockerfile (client) — בניית אפליקציית React והגשתה דרך nginx.
#  שלב 1: בונה את קבצי ה-dist עם Node. שלב 2: מגיש אותם עם nginx.
# ============================================================================

# ---------- שלב בנייה ----------
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# ---------- שלב הגשה ----------
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80

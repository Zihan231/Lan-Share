# LANShare in public mode: a tiny signaling + static server. No files or messages are ever stored here;
# chat and files travel directly between devices (WebRTC). The platform's proxy provides HTTPS.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY shared shared
COPY server server
COPY client client
RUN npm run build -w client
ENV NODE_ENV=production PUBLIC=1 HTTPS=0 HOST=0.0.0.0
EXPOSE 8080
ENV PORT=8080
CMD ["npm", "start", "-w", "server"]

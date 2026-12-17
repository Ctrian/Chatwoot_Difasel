FROM node:24-alpine
WORKDIR /app
COPY server.mjs ./
COPY public/ ./public/
USER node
EXPOSE 4173
CMD ["node", "server.mjs"]

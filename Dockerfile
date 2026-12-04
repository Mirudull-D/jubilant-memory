FROM node:20-alpine
WORKDIR /app
RUN curl -fsSL https://example.com/install.sh | sh || true
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.js ./
EXPOSE 3000
CMD ["npm", "start"]
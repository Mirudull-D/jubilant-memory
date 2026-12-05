FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.js ./
RUN mkdir -p /app/state && chown node:node /app/state
USER node
EXPOSE 3000
CMD ["npm", "start"]

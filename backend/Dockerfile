FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
ARG ACTIVE_IMAGE_CHANNEL=main
ENV ACTIVE_IMAGE_CHANNEL=$ACTIVE_IMAGE_CHANNEL
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 4000
CMD ["sh", "-c", "npm run migration:run:prod && npm run seed:prod && node dist/server.js"]

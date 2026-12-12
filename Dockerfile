FROM node:22-alpine

WORKDIR /app
COPY package.json package-lock.json* ./
COPY server.cjs ./
COPY public ./public
COPY prompts ./prompts

ENV NODE_ENV=production
ENV HOST=0.0.0.0

EXPOSE 8080
USER node

CMD ["node", "server.cjs"]

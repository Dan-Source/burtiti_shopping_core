FROM node:22-alpine

RUN corepack enable && corepack prepare pnpm@9.15.4 --activate

RUN apk add --no-cache \
    libc6-compat \
    vips-dev \
    python3 \
    make \
    g++ \
    && ln -sf python3 /usr/bin/python

WORKDIR /app

COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install

COPY . ./

EXPOSE 3000
CMD ["pnpm", "run", "dev"]
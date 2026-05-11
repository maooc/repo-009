FROM postgres:15-bookworm

ENV DEBIAN_FRONTEND=noninteractive
ENV PGDATA=/var/lib/postgresql/data

WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends curl ca-certificates gnupg git && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

RUN git init && \
    git config user.email "docker@example.com" && \
    git config user.name "Docker Builder" && \
    git add . && \
    git commit -m "Initial project state"

EXPOSE 3000

ENV DB_HOST=127.0.0.1
ENV DB_PORT=5432
ENV DB_USERNAME=postgres
ENV DB_PASSWORD=postgres
ENV DB_NAME=devops_release
ENV JWT_SECRET=devops-release-system-secret-key
ENV JWT_EXPIRES_IN=1d
ENV PORT=3000
ENV NODE_ENV=production

COPY entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]

#!/bin/bash
set -e

if [ ! -s "$PGDATA/PG_VERSION" ]; then
    gosu postgres initdb
fi

echo "host all all 0.0.0.0/0 md5" >> "$PGDATA/pg_hba.conf"
echo "listen_addresses='*'" >> "$PGDATA/postgresql.conf"

gosu postgres pg_ctl -D "$PGDATA" -w start

until gosu postgres pg_isready -h 127.0.0.1 -p 5432 -U postgres >/dev/null 2>&1; do
  sleep 1
done

gosu postgres psql -v ON_ERROR_STOP=1 -U postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"

DB_EXISTS=$(gosu postgres psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'")
if [ "$DB_EXISTS" != "1" ]; then
  gosu postgres psql -U postgres -c "CREATE DATABASE $DB_NAME;"
fi

cd /app
npx typeorm migration:run -d dist/config/typeorm.config.js
node dist/seeds/seed.js

npm run start:prod &
NESTJS_PID=$!

wait $NESTJS_PID

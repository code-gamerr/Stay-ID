#!/bin/bash
set -e
cd /home/site/wwwroot
if [ ! -f node_modules/@nestjs/core/package.json ]; then
  echo "Installing dependencies…"
  npm install --omit=dev
  npx prisma generate
fi
echo "Starting nexStayIn API…"
exec node dist/main.js

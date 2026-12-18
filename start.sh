#!/bin/sh
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then
  echo "Установи Node.js 22: https://nodejs.org"
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Ставлю зависимости, подожди..."
  npm install
fi
echo "Открой в браузере: http://localhost:8080"
exec npm run dev

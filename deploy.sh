#!/usr/bin/env bash
# Сборка и выкладка ORANE на Firebase. Запускать из корня проекта: bash deploy.sh
set -e
rm -rf dist
npm run build
# Проверка: в сборке обязаны быть и JS, и CSS — иначе не выкладываем.
ls dist/assets/*.js  >/dev/null 2>&1 || { echo "❌ В dist/assets нет JS — сборка сломана, деплой отменён"; exit 1; }
ls dist/assets/*.css >/dev/null 2>&1 || { echo "❌ В dist/assets нет CSS — сборка сломана, деплой отменён"; exit 1; }
for f in $(grep -o '/assets/[^"]*' dist/index.html); do
  [ -f "dist$f" ] || { echo "❌ index.html ссылается на $f, а файла нет — деплой отменён"; exit 1; }
done
echo "✅ Сборка в порядке:"; ls dist/assets
firebase deploy --only hosting

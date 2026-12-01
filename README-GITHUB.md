# Деплой ORANE на GitHub Pages

1. Settings → Secrets and variables → Actions → New repository secret:
   - VITE_SUPABASE_URL      — из файла .env
   - VITE_SUPABASE_ANON_KEY — из файла .env
2. Settings → Pages → Source: **GitHub Actions**.
3. git add . && git commit -m "GitHub Pages" && git push
4. Actions → дождаться зелёной галочки. Сайт: https://ЛОГИН.github.io/РЕПОЗИТОРИЙ/
   Админка: https://ЛОГИН.github.io/РЕПОЗИТОРИЙ/admin

Каждый следующий push в main выкладывает сайт сам. Firebase продолжает работать как раньше (firebase deploy).

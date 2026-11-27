# ORANE

Премиальный персональный сайт Олега и базовая CMS на React + TypeScript + Vite. Публичная часть доступна на `/`, редактор — на `/admin`.

## Запуск

```bash
npm install
npm run dev
```

Без переменных Supabase проект работает в демо-режиме: редактор сохраняет черновик в браузере, чтобы интерфейс можно было проверить сразу. Это не замена production-хранилищу.

## Supabase

1. Создайте проект Supabase и добавьте URL/anon key в `.env` по образцу `.env.example`.
2. Выполните `supabase/migrations/001_orane_schema.sql` в SQL Editor.
3. Создайте первого пользователя через Supabase Dashboard → Authentication → Users.
4. Добавьте его UUID в `admin_users` SQL-запросом: `insert into public.admin_users(user_id) values ('UUID');`
5. Подключите CRUD-адаптер к `site_sections` и Storage `orane-media` перед production-развёртыванием.

## Что реализовано

- Адаптивный лендинг ORANE: hero, marquee, about, timeline, statistics, content, services, testimonials, cases, quote, pricing, FAQ, contacts и footer.
- Тёмная editorial-визуальная система, grayscale-фотографии, scroll-reveal, бесшовный marquee и `prefers-reduced-motion`.
- `/admin` с навигацией по секциям, редактированием одиночных полей, просмотром коллекций и сохранением демо-черновика.
- SQL-схема Supabase с draft/published статусом, RLS, admin allowlist и Storage policies.

## Перед production

- Подключить `src/services/content.ts` к Supabase и заменить demo fallback.
- Добавить полноценный Auth guard `/admin`, CRUD коллекций, Media Library, publish/preview workflow и drag-and-drop сортировку.
- Заменить демонстрационные изображения и тексты подтверждёнными материалами Олега.
- Настроить SEO/Open Graph поля в CMS, favicon, домен и оптимизацию изображений через Storage transforms.

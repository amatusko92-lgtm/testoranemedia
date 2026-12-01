-- ORANE: чтобы правки из CMS видели ВСЕ посетители (без входа).
-- Причина ошибки «permission denied for table admin_users»: правило доступа для админа
-- на site_sections заглядывает в admin_users, а у посетителя нет прав на эту таблицу —
-- и поэтому база отказывает посетителю целиком. Чиним: проверку админа делаем функцией.
-- Supabase → SQL Editor → New query → вставь ВСЁ и нажми Run.

-- 1) Функция «текущий пользователь — админ?» (работает от имени владельца, посетителю права на admin_users не нужны)
create or replace function public.orane_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;
revoke all on function public.orane_is_admin() from public;
grant execute on function public.orane_is_admin() to anon, authenticated;

-- 2) Убираем старые правила site_sections и ставим два новых
do $$ declare r record; begin
  for r in select policyname from pg_policies where schemaname = 'public' and tablename = 'site_sections' loop
    execute format('drop policy %I on public.site_sections', r.policyname);
  end loop;
end $$;

alter table public.site_sections enable row level security;
grant select on public.site_sections to anon;
grant select, insert, update, delete on public.site_sections to authenticated;

create policy "orane public read" on public.site_sections
  for select to anon, authenticated
  using ((is_visible = true and publication_status = 'published') or public.orane_is_admin());

create policy "orane admin write" on public.site_sections
  for all to authenticated
  using (public.orane_is_admin())
  with check (public.orane_is_admin());

-- 3) Проверка: должна вернуться строка main_page (published / true)
select id, publication_status, is_visible, updated_at from public.site_sections;

import { BASE } from '../cms/types';
import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { usePage } from '../cms/store';
import { supabase } from '../lib/supabase';
import { Admin } from './Admin';

type Store = ReturnType<typeof usePage>;
type Props = { store: Store };

/** Вход в CMS: Supabase-логин + проверка в таблице admin_users. */
export function AdminGate({ store }: Props) {
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(Boolean(supabase)); const [user, setUser] = useState<string | null>(null); const [error, setError] = useState('');

  const isAdmin = async (id: string) => { const { data } = await supabase!.from('admin_users').select('user_id').eq('user_id', id).maybeSingle(); return Boolean(data); };

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) { if (await isAdmin(data.session.user.id)) setUser(data.session.user.email || ''); else await supabase!.auth.signOut(); }
      setLoading(false);
    });
  }, []);

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); if (!supabase) return; setLoading(true); setError('');
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) { setError('Неверный email или пароль.'); setLoading(false); return; }
    if (!(await isAdmin(data.user?.id || ''))) { await supabase.auth.signOut(); setError('У этого пользователя нет доступа к CMS.'); setLoading(false); return; }
    setUser(data.user?.email || ''); setLoading(false);
  };
  const logout = async () => { await supabase?.auth.signOut(); setUser(null); };

  // Локальная разработка без Supabase: пускаем в демо-режим (только npm run dev).
  if (!supabase && import.meta.env.DEV) return <Admin store={store} />;
  if (!supabase) return <div className="auth-shell"><div className="auth-card"><a className="logo" href={BASE}>ORANE<span>©</span></a><h1>CMS пока<br /><em>не подключена.</em></h1><p>Добавь Supabase URL и anon key в файл .env, затем создай пользователя администратора.</p><a className="button" href={BASE}>На публичный сайт <ArrowUpRight size={17} /></a></div></div>;
  if (loading) return <div className="auth-shell"><div className="auth-card"><p className="eyebrow">ORANE CMS</p><h1>Проверяю<br /><em>доступ.</em></h1></div></div>;
  if (user !== null) {
    // Открываем редактор только после загрузки из базы — иначе можно затереть сохранённую страницу стандартной.
    if (!store.ready) return <div className="auth-shell"><div className="auth-card"><p className="eyebrow">ORANE CMS</p><h1>Загружаю<br /><em>страницу.</em></h1></div></div>;
    if (store.loadError) return <div className="auth-shell"><div className="auth-card"><p className="eyebrow">ОШИБКА ЗАГРУЗКИ</p><h1>Не вижу<br /><em>базу.</em></h1><p className="auth-error">{store.loadError}</p><p>Редактор не открыт, чтобы случайно не затереть сохранённую страницу. Проверь интернет и попробуй ещё раз.</p><button className="button" onClick={() => void store.reload()}>Повторить <ArrowUpRight size={17} /></button></div></div>;
    return <Admin store={store} userEmail={user} onLogout={logout} />;
  }
  return <div className="auth-shell"><form className="auth-card" onSubmit={login}><a className="logo" href={BASE}>ORANE<span>©</span></a><p className="eyebrow">ЗАКРЫТЫЙ ДОСТУП</p><h1>Войти<br /><em>в CMS.</em></h1>{error && <p className="auth-error">{error}</p>}
    <label className="admin-field"><span>Email</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label>
    <label className="admin-field"><span>Пароль</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label>
    <button className="button" type="submit">Войти <ArrowUpRight size={17} /></button></form></div>;
}

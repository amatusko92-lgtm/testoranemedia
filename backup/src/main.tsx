import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownRight, ArrowUpRight, Check, Instagram, Mail, Menu, Plus, Send, Trash2, X, Youtube } from 'lucide-react';
import './styles.css';
import { supabase } from './lib/supabase';

type Item = { id: string; title: string; text: string; meta?: string; image?: string; visible?: boolean };
type SiteContent = {
  hero: { eyebrow: string; title: string; description: string; cta: string; image: string };
  about: { title: string; text: string; image: string };
  timeline: Item[];
  stats: Item[];
  bnm: { eyebrow: string; title: string; text: string; videoUrl: string; miroUrl: string; cta: string };
  testimonials: Item[];
  contacts: { title: string; text: string; email: string; telegram: string; instagram: string; youtube: string };
};

const img = 'https://images.unsplash.com/';

const referenceContent: SiteContent = {
  hero: { eyebrow: 'КОНТЕНТ-КРЕАТОР & МЕДИА', title: 'Строю свободную\nжизнь с нуля', description: 'БНМ — система для тех, кто хочет большего от своей жизни.', cta: 'Связаться', image: '/oleg-hero.jpg' },
  about: { title: 'Я — Олег Орейн,\nмне 21 и я верю,\nчто всё возможно.', text: 'Заработал миллионы в интернете, но пока работаю грузчиком. Звучит как парадокс? Это моя реальность.\n\n24 апреля 2027 — дембель. А пока я строю свободную жизнь, личный бренд и медиа. Каждый день — шаг к тому, чтобы никогда не зависеть от чужих решений.\n\nЗдесь мой лайфстайл, мышление, деньги и закулисье всего пути. Без фейков, без инфоцыганства — только реальный путь от нуля.', image: '/oleg-pool.jpg' },
  timeline: [
    { id: '1', meta: 'НАЧАЛО', title: 'Нулевая точка', text: 'Обычный парень из Челябинска. Ни связей, ни стартового капитала, ни понимания как работает интернет-бизнес. Только желание жить по-другому.' },
    { id: '2', meta: 'ПЕРВЫЕ ШАГИ', title: 'Погружение в контент', text: 'Начал снимать, монтировать, разбираться в алгоритмах. Первые ролики — кринж. Но каждый следующий был лучше. Ночами учился тому, что не преподают ни в одном университете.' },
    { id: '3', meta: 'ПРОРЫВ', title: '5.1 млн ₽ с блога', text: 'Нащупал формулу: личный бренд + правильная подача + монетизация аудитории. Деньги начали приходить — не разово, а системно. Блог стал полноценным бизнесом.' },
    { id: '4', meta: 'СЕЙЧАС', title: 'Строю медиа-империю', text: 'Рабочие будни: днём грузчик, вечером — за ПК делаю то, что приносит в 10 раз больше. 93 смены до дембеля. Каждый день — инвестиция в будущее.' },
    { id: '5', meta: '24.04.2027', title: 'Дембель → Полная свобода', text: 'Цель — к моменту выхода иметь такой фундамент, чтобы больше никогда не работать на кого-то. Личный бренд, медиа, команда и абсолютная свобода выбора.' },
  ],
  stats: [
    { id: '1', title: 'Заработано с блога', text: '', meta: '5.1 млн ₽' },
    { id: '2', title: 'Подписчиков в Telegram', text: '', meta: '4 200+' },
    { id: '3', title: 'Просмотров на пост', text: '', meta: '1 000+' },
    { id: '4', title: 'Возраст', text: '', meta: '21 год' },
  ],
  bnm: { eyebrow: 'БНМ / СИСТЕМА', title: 'Блог\nна миллион.', text: 'Система, по которой я построил блог с нуля до 5.1 млн ₽. Посмотри видео и изучи карту системы — всё по шагам.', videoUrl: '', miroUrl: '', cta: 'Хочу в БНМ' },
  testimonials: [
    { id: '1', title: 'Имя ученика', text: 'Текст отзыва — замени через CMS.', meta: 'Результат / ниша' },
    { id: '2', title: 'Имя ученика', text: 'Текст отзыва — замени через CMS.', meta: 'Результат / ниша' },
    { id: '3', title: 'Имя ученика', text: 'Текст отзыва — замени через CMS.', meta: 'Результат / ниша' },
  ],
  contacts: { title: 'Давай\nпоработаем\nвместе', text: 'Хочешь развить свои соцсети, построить личный бренд или начать зарабатывать на контенте? Напиши мне — обсудим.', email: 'oraneyoutube@inbox.ru', telegram: '@oraneyt', instagram: '', youtube: 'Orane' },
};

const STORAGE_KEY = 'orane-draft-v4';
function useContent() {
  const [content, setContent] = useState<SiteContent>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return saved ? { ...referenceContent, ...saved } : referenceContent;
    } catch { return referenceContent; }
  });
  return { content, save: (next: SiteContent) => { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); setContent(next); } };
}

const visible = (items: Item[]) => items.filter(i => i.visible !== false);
const lines = (text: string) => text.split('\n').map((x, i) => <React.Fragment key={i}>{i > 0 && <br />}{x}</React.Fragment>);
/** Последняя строка заголовка — курсивом (как в остальных секциях). */
const accentLast = (text: string) => { const parts = text.split('\n'); return parts.map((x, i) => <React.Fragment key={i}>{i > 0 && <br />}{i === parts.length - 1 && parts.length > 1 ? <em>{x}</em> : x}</React.Fragment>); };

/** YouTube / RuTube / VK Видео / прямой mp4 → встраиваемый плеер. */
function videoEmbed(url: string): { type: 'iframe' | 'video'; src: string } | null {
  const u = url.trim(); if (!u) return null;
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/); if (yt) return { type: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}?rel=0` };
  const rt = u.match(/rutube\.ru\/(?:video|play\/embed|shorts)\/([\w]+)/); if (rt) return { type: 'iframe', src: `https://rutube.ru/play/embed/${rt[1]}` };
  const vk = u.match(/(?:vk\.com|vkvideo\.ru|vk\.ru).*?video(-?\d+)_(\d+)/); if (vk) return { type: 'iframe', src: `https://vk.com/video_ext.php?oid=${vk[1]}&id=${vk[2]}&hd=2` };
  if (/\.(mp4|webm|mov)(\?|#|$)/i.test(u)) return { type: 'video', src: u };
  if (/^https:\/\//.test(u)) return { type: 'iframe', src: u };
  return null;
}
/** Ссылка на доску Miro → live-embed (только просмотр). */
function miroEmbed(url: string): string | null {
  const m = url.trim().match(/miro\.com\/app\/(?:board|live-embed)\/([^/?#]+)/);
  return m ? `https://miro.com/app/live-embed/${m[1]}/?embedMode=view_only_without_ui` : null;
}

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) { const [show, setShow] = useState(false); const ref = React.useRef<HTMLDivElement>(null); useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && setShow(true), { threshold: .12 }); if (ref.current) o.observe(ref.current); return () => o.disconnect(); }, []); return <div ref={ref} className={`reveal ${show ? 'is-visible' : ''} ${className}`}>{children}</div>; }
function Marquee() { const phrase = <><span>ЛИЧНЫЙ БРЕНД <i>·</i> МЕДИЙНОСТЬ <i>·</i> КОНТЕНТ <i>·</i> СВОБОДА <i>·</i> ORANE <i>·</i></span><span aria-hidden="true">ЛИЧНЫЙ БРЕНД <i>·</i> МЕДИЙНОСТЬ <i>·</i> КОНТЕНТ <i>·</i> СВОБОДА <i>·</i> ORANE <i>·</i></span></>; return <div className="marquee"><div className="marquee-track"><div className="marquee-loop">{phrase}</div></div></div>; }

const NAV: [string, string][] = [['Обо мне', '#about'], ['Путь', '#path'], ['Цифры', '#stats'], ['БНМ', '#bnm'], ['Отзывы', '#voices']];
function Header({ open, setOpen }: { open: boolean; setOpen: (v: boolean) => void }) { return <header><a className="logo" href="#top">ORANE<span>©</span></a><nav className={open ? 'open' : ''}>{NAV.map(([n, href]) => <a key={href} href={href} onClick={() => setOpen(false)}>{n}</a>)}<a className="nav-cta" href="#contacts" onClick={() => setOpen(false)}>Связаться <ArrowUpRight size={16} /></a></nav><button className="menu" onClick={() => setOpen(!open)} aria-label="Меню">{open ? <X /> : <Menu />}</button></header>; }

function BnmVideo({ url }: { url: string }) {
  const embed = videoEmbed(url);
  if (!embed) return <div className="bnm-placeholder"><b>Видео</b><span>Скоро здесь появится видео</span></div>;
  if (embed.type === 'video') return <video src={embed.src} controls playsInline preload="metadata" />;
  return <iframe src={embed.src} title="Блог на миллион — видео" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen loading="lazy" />;
}
function BnmMiro({ url }: { url: string }) {
  const src = miroEmbed(url);
  if (!src) return <div className="bnm-placeholder"><b>Карта системы</b><span>Скоро здесь появится доска Miro</span></div>;
  return <iframe src={src} title="Блог на миллион — карта системы (Miro)" allow="fullscreen; clipboard-read; clipboard-write" allowFullScreen loading="lazy" />;
}

function PublicSite({ content }: { content: SiteContent }) {
  const [menu, setMenu] = useState(false);
  return <div id="top"><Header open={menu} setOpen={setMenu} /><main>
    <section className="hero"><div className="hero-copy"><p className="eyebrow">{content.hero.eyebrow}</p><h1>{lines(content.hero.title)}</h1><p className="lead">{content.hero.description}</p><a className="button" href="#contacts">{content.hero.cta}<ArrowUpRight size={18} /></a></div><div className="hero-visual"><img src={content.hero.image} alt="Олег Орейн" /><div className="scroll">SCROLL <ArrowDownRight size={18} /></div></div></section>
    <Marquee />
    <section className="section about" id="about"><div className="about-grid"><Reveal><h2>{content.about.title.split('\n').map((x, i) => <React.Fragment key={i}>{i > 0 && <br />}{x.includes('Олег Орейн') ? <><span>Я — </span><em>Олег Орейн</em><span>,</span></> : x}</React.Fragment>)}</h2><p className="body-copy">{content.about.text}</p><a className="text-link" href="#contacts">Познакомиться ближе <ArrowUpRight size={16} /></a></Reveal><Reveal className="about-image"><img src={content.about.image} alt="Олег Орейн" /></Reveal></div></section>
    <section className="section dark-section" id="path"><div className="section-intro"><h2>От грузчика<br /><em>до миллионов.</em></h2><p>Путь, который можно увидеть по шагам — от нулевой точки до полной свободы.</p></div><div className="timeline">{visible(content.timeline).map((x, i) => <Reveal key={x.id} className="timeline-row"><span className="timeline-no">0{i + 1}</span><span className="timeline-date">{x.meta}</span><div><h3>{x.title}</h3><p>{x.text}</p></div></Reveal>)}</div></section>
    <section className="section stats" id="stats"><div className="stats-grid">{visible(content.stats).map(x => <Reveal key={x.id} className="stat"><strong>{x.meta}</strong><h3>{x.title}</h3><p>{x.text}</p></Reveal>)}</div></section>
    <section className="section bnm-section" id="bnm">
      <div className="section-intro"><div><p className="eyebrow">{content.bnm.eyebrow}</p><h2>{accentLast(content.bnm.title)}</h2></div><p>{content.bnm.text}</p></div>
      <div className="bnm-media">
        <Reveal><div className="bnm-block-head"><span>01</span><span>Видео</span></div><div className="bnm-frame">{<BnmVideo url={content.bnm.videoUrl} />}</div></Reveal>
        <Reveal><div className="bnm-block-head"><span>02</span><span>Карта системы · Miro</span></div><div className="bnm-frame miro">{<BnmMiro url={content.bnm.miroUrl} />}</div></Reveal>
      </div>
      <a className="button bnm-cta" href="#contacts">{content.bnm.cta}<ArrowUpRight size={18} /></a>
    </section>
    <section className="section voices" id="voices"><div className="section-intro"><h2>Отзывы<br /><em>учеников.</em></h2><p>Что говорят те, кто прошёл путь вместе со мной.</p></div><div className="testimonial-grid">{visible(content.testimonials).map(x => <Reveal key={x.id} className="testimonial"><span className="quote-mark">“</span>{x.image && <img className="testimonial-shot" src={x.image} alt={`Отзыв: ${x.title}`} loading="lazy" />}{x.text && <p>{x.text}</p>}<div><strong>{x.title}</strong>{x.meta && <small>{x.meta}</small>}</div></Reveal>)}</div></section>
    <section className="contact-section" id="contacts"><div><p className="eyebrow">КОНТАКТЫ</p><h2>{lines(content.contacts.title)}</h2><p>{content.contacts.text}</p><a className="button light" href={`mailto:${content.contacts.email}`}>Написать письмо <ArrowUpRight size={18} /></a></div><div className="contact-links"><a href="#contacts"><Send size={17} /> Telegram <span>{content.contacts.telegram}</span></a><a href="#contacts"><Instagram size={17} /> Instagram <span>{content.contacts.instagram}</span></a><a href="#contacts"><Youtube size={17} /> YouTube <span>{content.contacts.youtube}</span></a><a href={`mailto:${content.contacts.email}`}><Mail size={17} /> Email <span>{content.contacts.email}</span></a></div></section>
  </main><footer><a className="logo" href="#top">ORANE<span>©</span></a><span>© 2026 ORANE / Олег</span><a href="/admin">CMS ↗</a></footer></div>;
}

type CollectionLabels = { item: string; title: string; text: string; meta: string; image?: string; add: string };
const COLLECTION_LABELS: Record<string, CollectionLabels> = {
  timeline: { item: 'Этап', title: 'Заголовок', text: 'Описание', meta: 'Метка (дата / этап)', add: 'Добавить этап' },
  stats: { item: 'Цифра', title: 'Подпись', text: 'Пояснение (необязательно)', meta: 'Значение', add: 'Добавить цифру' },
  testimonials: { item: 'Отзыв', title: 'Имя', text: 'Текст отзыва', meta: 'Результат / кто это', image: 'Фото или скриншот отзыва (ссылка)', add: 'Добавить отзыв' },
};
const SECTION_NAMES: Record<keyof SiteContent, string> = { hero: 'Главный экран', about: 'Обо мне', timeline: 'Путь', stats: 'Цифры', bnm: 'Блог на миллион', testimonials: 'Отзывы', contacts: 'Контакты' };
const FIELD_NAMES: Record<string, string> = { eyebrow: 'Надзаголовок', title: 'Заголовок', description: 'Описание', cta: 'Текст кнопки', image: 'Фото (ссылка)', text: 'Текст', videoUrl: 'Ссылка на видео (YouTube / RuTube / VK / mp4)', miroUrl: 'Ссылка на доску Miro', email: 'Email', telegram: 'Telegram', instagram: 'Instagram', youtube: 'YouTube' };
const MULTILINE = new Set(['title', 'text', 'description']);

function CollectionEditor({ items, labels, onChange }: { items: Item[]; labels: CollectionLabels; onChange: (items: Item[]) => void }) {
  const [uploading, setUploading] = useState<string | null>(null); const [error, setError] = useState('');
  const update = (id: string, key: keyof Item, value: string | boolean) => onChange(items.map(item => item.id === id ? { ...item, [key]: value } : item));
  const add = () => onChange([...items, { id: crypto.randomUUID(), title: '', text: '', meta: '' }]);
  const upload = async (id: string, file: File) => { setError(''); if (!supabase) { setError('Supabase не подключён.'); return; } if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Разрешены только JPG, PNG и WEBP.'); return; } if (file.size > 10 * 1024 * 1024) { setError('Максимальный размер файла — 10 МБ.'); return; } setUploading(id); const path = `content/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`; const { error: uploadError } = await supabase.storage.from('orane-media').upload(path, file, { contentType: file.type, upsert: false }); if (uploadError) { setError(uploadError.message); setUploading(null); return; } const { data } = supabase.storage.from('orane-media').getPublicUrl(path); update(id, 'image', data.publicUrl); setUploading(null); };
  return <div className="admin-items">{items.map((item, index) => <div className="admin-item admin-item-editor" key={item.id}>
    <div className="admin-item-head"><b>{labels.item} #{index + 1}</b><button className="delete-item" onClick={() => onChange(items.filter(x => x.id !== item.id))} aria-label="Удалить"><Trash2 size={15} /></button></div>
    <label className="admin-field"><span>{labels.title}</span><input value={item.title} onChange={e => update(item.id, 'title', e.target.value)} /></label>
    <label className="admin-field"><span>{labels.text}</span><textarea value={item.text} onChange={e => update(item.id, 'text', e.target.value)} /></label>
    <label className="admin-field"><span>{labels.meta}</span><input value={item.meta || ''} onChange={e => update(item.id, 'meta', e.target.value)} /></label>
    {labels.image && <><label className="admin-field"><span>{labels.image}</span><input value={item.image || ''} onChange={e => update(item.id, 'image', e.target.value)} /></label>
      <label className="upload-field"><span>{uploading === item.id ? 'Загрузка…' : 'Загрузить фото с устройства'}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading === item.id} onChange={e => { const file = e.target.files?.[0]; if (file) void upload(item.id, file); }} /></label>
      {item.image && <img className="admin-preview" src={item.image} alt="Превью" />}</>}
    <label className="admin-visible"><input type="checkbox" checked={item.visible !== false} onChange={e => update(item.id, 'visible', e.target.checked)} /> Показывать на сайте</label>
  </div>)}
    <button className="button outline add-item" onClick={add}><Plus size={16} /> {labels.add}</button>
    {error && <p className="auth-error">{error}</p>}</div>;
}

function Admin({ content, save }: { content: SiteContent; save: (c: SiteContent) => void }) {
  const [section, setSection] = useState<keyof SiteContent>('hero'); const [saved, setSaved] = useState(false);
  const sections = Object.keys(SECTION_NAMES) as (keyof SiteContent)[];
  const field = (key: string, value: string, onChange: (v: string) => void) => <label className="admin-field" key={key}><span>{FIELD_NAMES[key] || key}</span>{MULTILINE.has(key) ? <textarea value={value} onChange={e => onChange(e.target.value)} /> : <input value={value} onChange={e => onChange(e.target.value)} />}</label>;
  const update = (key: keyof SiteContent, value: unknown) => save({ ...content, [key]: value } as SiteContent);
  const selected = content[section];
  const saveNow = () => { setSaved(true); setTimeout(() => setSaved(false), 1800); };
  return <div className="admin-shell"><aside><a className="logo" href="/">ORANE<span>©</span></a><p className="admin-caption">CONTENT MANAGEMENT</p>{sections.map(s => <button className={section === s ? 'active' : ''} onClick={() => setSection(s)} key={s}>{SECTION_NAMES[s]}</button>)}<a className="back" href="/">← Публичный сайт</a></aside><main className="admin-main"><div className="admin-top"><div><p className="eyebrow">ПАНЕЛЬ УПРАВЛЕНИЯ</p><h1>Редактор сайта</h1></div><button className="button" onClick={saveNow}><Check size={17} /> {saved ? 'Сохранено' : 'Сохранить черновик'}</button></div><div className="admin-note">Демо-режим: изменения сохраняются локально в этом браузере.</div><div className="editor"><h2>{SECTION_NAMES[section]}</h2>{Array.isArray(selected) ? <CollectionEditor items={selected as Item[]} labels={COLLECTION_LABELS[section]} onChange={items => update(section, items)} /> : <div className="admin-form">{Object.entries(selected as Record<string, unknown>).map(([k, v]) => typeof v === 'string' && field(k, v, n => update(section, { ...(selected as object), [k]: n })))}</div>}</div></main></div>;
}

function AdminGate({ content, save }: { content: SiteContent; save: (c: SiteContent) => void }) { const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [loading, setLoading] = useState(Boolean(supabase)); const [user, setUser] = useState<string | null>(null); const [error, setError] = useState(''); useEffect(() => { if (!supabase) { setLoading(false); return; } supabase.auth.getSession().then(async ({ data }) => { if (data.session) { const { data: admin } = await supabase.from('admin_users').select('user_id').eq('user_id', data.session.user.id).maybeSingle(); if (admin) setUser(data.session.user.email || ''); else await supabase.auth.signOut(); } setLoading(false); }); const { data: { subscription } } = supabase.auth.onAuthStateChange(() => { }); return () => subscription.unsubscribe(); }, []); const login = async (e: React.FormEvent) => { e.preventDefault(); if (!supabase) return; setLoading(true); setError(''); const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password }); if (authError) { setError('Неверный email или пароль.'); setLoading(false); return; } const { data: admin } = await supabase.from('admin_users').select('user_id').eq('user_id', data.user?.id || '').maybeSingle(); if (!admin) { await supabase.auth.signOut(); setError('У этого пользователя нет доступа к CMS.'); setLoading(false); return; } setUser(data.user?.email || ''); setLoading(false); }; if (!supabase) return <div className="auth-shell"><div className="auth-card"><a className="logo" href="/">ORANE<span>©</span></a><h1>CMS пока<br /><em>не подключена.</em></h1><p>Добавь Supabase URL и anon key в файл .env, затем создай пользователя администратора. До этого доступен только локальный демо-режим.</p><a className="button" href="/">На публичный сайт <ArrowUpRight size={17} /></a></div></div>; if (loading) return <div className="auth-shell"><div className="auth-card"><p className="eyebrow">ORANE CMS</p><h1>Проверяю<br /><em>доступ.</em></h1></div></div>; if (user) return <Admin content={content} save={save} />; return <div className="auth-shell"><form className="auth-card" onSubmit={login}><a className="logo" href="/">ORANE<span>©</span></a><p className="eyebrow">ЗАКРЫТЫЙ ДОСТУП</p><h1>Войти<br /><em>в CMS.</em></h1>{error && <p className="auth-error">{error}</p>}<label className="admin-field"><span>Email</span><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required /></label><label className="admin-field"><span>Пароль</span><input type="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required /></label><button className="button" type="submit">Войти <ArrowUpRight size={17} /></button></form></div>; }
function App() { const { content, save } = useContent(); return location.pathname.startsWith('/admin') ? <AdminGate content={content} save={save} /> : <PublicSite content={content} />; }
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check, ChevronDown, ChevronUp, Copy, Download, ExternalLink, Eye, EyeOff, GripVertical, LogOut, Monitor,
  PanelRightClose, PanelRightOpen, Plus, Redo2, RotateCcw, Search, Smartphone, Trash2, Undo2, Upload, X,
} from 'lucide-react';
import { Block, BlockData, FieldValue, ItemData, Page, cloneBlock, list, miroEmbed, str, tgPostId, uid, videoEmbed, asset, BASE } from '../cms/types';
import { BLOCKS, CATEGORIES, FieldDef, PRESETS, Preset, blockFromPreset } from '../cms/schema';
import { defaultPage } from '../cms/defaultPage';
import { parsePage, usePage } from '../cms/store';
import { SUPABASE_KEY, SUPABASE_URL, supabase } from '../lib/supabase';
import './admin.css';

/* ================= загрузка картинок ================= */

async function uploadImage(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase не подключён — вставь ссылку на картинку вручную.');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Разрешены только JPG, PNG и WEBP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Максимальный размер файла — 10 МБ.');
  const path = `content/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const { error } = await supabase.storage.from('orane-media').upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from('orane-media').getPublicUrl(path).data.publicUrl;
}

/** Загрузка видео в Supabase Storage с прогрессом (обычный upload прогресс не показывает). */
const VIDEO_LIMIT_MB = 50; // лимит размера файла на бесплатном тарифе Supabase
async function uploadVideo(file: File, onProgress: (pct: number) => void): Promise<string> {
  if (!supabase) throw new Error('Supabase не подключён — вставь ссылку на видео вручную.');
  if (!/^video\/(mp4|webm|quicktime)$/.test(file.type) && !/\.(mp4|webm|mov|m4v)$/i.test(file.name)) throw new Error('Нужен видеофайл MP4, WEBM или MOV.');
  if (file.size > VIDEO_LIMIT_MB * 1024 * 1024) throw new Error(`Файл ${(file.size / 1048576).toFixed(0)} МБ — больше лимита ${VIDEO_LIMIT_MB} МБ. Сожми видео (например, HandBrake → пресет «Fast 720p30») или положи файл в папку public и укажи путь /имя.mp4.`);
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Сессия истекла — выйди и войди в CMS заново.');
  const ext = (file.name.match(/\.[a-z0-9]+$/i)?.[0] || '.mp4').toLowerCase();
  const path = `video/${crypto.randomUUID()}${ext}`;
  const base = SUPABASE_URL.replace(/\/$/, '');
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${base}/storage/v1/object/orane-media/${path}`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_KEY);
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4');
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', 'max-age=31536000');
    xhr.upload.onprogress = e => e.lengthComputable && onProgress(Math.round(e.loaded / e.total * 100));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let msg = xhr.responseText; try { msg = JSON.parse(xhr.responseText).message || msg; } catch { /* текст как есть */ }
      if (xhr.status === 413 || /exceeded|too large/i.test(msg)) msg = `Supabase не принял файл: он больше разрешённого размера (на бесплатном тарифе ${VIDEO_LIMIT_MB} МБ). Сожми видео и попробуй снова.`;
      reject(new Error(msg || `Ошибка загрузки (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error('Обрыв соединения при загрузке. Проверь интернет и попробуй ещё раз.'));
    xhr.send(file);
  });
  return supabase.storage.from('orane-media').getPublicUrl(path).data.publicUrl;
}

function VideoInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [pct, setPct] = useState<number | null>(null); const [err, setErr] = useState('');
  const pick = async (file?: File) => {
    if (!file) return; setErr(''); setPct(0);
    try { onChange(await uploadVideo(file, setPct)); } catch (e) { setErr((e as Error).message); }
    setPct(null);
  };
  const e = videoEmbed(value);
  return <div className="cms-video">
    <div className="cms-video-preview">{e?.type === 'video' ? <video src={e.src} controls preload="metadata" /> : e ? <span>▶ {e.source}</span> : <span>Видео не добавлено</span>}</div>
    <input className="cms-input" value={value} placeholder="Загрузи файл или вставь ссылку: YouTube, RuTube, VK, …/video.mp4" onChange={ev => onChange(ev.target.value)} />
    <div className="cms-row">
      <label className="cms-btn small"><Upload size={14} />{pct !== null ? `Загрузка… ${pct}%` : 'Загрузить видео'}<input type="file" hidden accept="video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm,.m4v" disabled={pct !== null} onChange={ev => { void pick(ev.target.files?.[0]); ev.target.value = ''; }} /></label>
      {value && pct === null && <button className="cms-btn small ghost" onClick={() => onChange('')}><X size={14} />Убрать</button>}
    </div>
    {pct !== null && <div className="cms-progress"><i style={{ width: `${pct}%` }} /></div>}
    {err && <p className="cms-error">{err}</p>}
  </div>;
}

/* ================= поля ================= */

function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pick = async (file?: File) => {
    if (!file) return; setErr(''); setBusy(true);
    try { onChange(await uploadImage(file)); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return <div className="cms-image">
    <div className="cms-image-preview">{value ? <img src={asset(value)} alt="" /> : <span>Нет фото</span>}</div>
    <div className="cms-image-side">
      <input className="cms-input" value={value} placeholder="https://… или /файл.jpg" onChange={e => onChange(e.target.value)} />
      <div className="cms-row">
        <label className="cms-btn small"><Upload size={14} />{busy ? 'Загрузка…' : 'Загрузить'}<input type="file" hidden accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => void pick(e.target.files?.[0])} /></label>
        {value && <button className="cms-btn small ghost" onClick={() => onChange('')}><X size={14} />Убрать</button>}
      </div>
      {err && <p className="cms-error">{err}</p>}
    </div>
  </div>;
}

function LinkStatus({ fieldKey, value }: { fieldKey: string; value: string }) {
  if (!value.trim()) return null;
  if (fieldKey === 'videoUrl' || fieldKey === 'video') { const e = videoEmbed(value); return <span className={`cms-status ${e ? 'ok' : 'bad'}`}>{e ? `✓ Распознано: ${e.source}` : '✕ Не похоже на ссылку на видео'}</span>; }
  if (fieldKey === 'tgPost') { const id = tgPostId(value); return <span className={`cms-status ${id ? 'ok' : 'bad'}`}>{id ? `✓ Пост ${id}` : '✕ Нужна ссылка на пост вида t.me/канал/123'}</span>; }
  if (fieldKey === 'miroUrl') { const ok = !!miroEmbed(value); return <span className={`cms-status ${ok ? 'ok' : 'bad'}`}>{ok ? '✓ Доска Miro распознана' : '✕ Нужна ссылка вида miro.com/app/board/…'}</span>; }
  return null;
}

function Field({ def, value, onChange }: { def: FieldDef; value: FieldValue | undefined; onChange: (v: FieldValue) => void }) {
  const s = typeof value === 'string' ? value : '';
  if (def.kind === 'toggle') return <label className="cms-toggle"><input type="checkbox" checked={value === true} onChange={e => onChange(e.target.checked)} /><i /><span>{def.label}</span></label>;
  let control: React.ReactNode;
  if (def.kind === 'textarea') control = <textarea className="cms-input" rows={Math.min(10, Math.max(2, s.split('\n').length + 1))} value={s} placeholder={def.placeholder} onChange={e => onChange(e.target.value)} />;
  else if (def.kind === 'image') control = <ImageInput value={s} onChange={onChange} />;
  else if (def.kind === 'video') control = <VideoInput value={s} onChange={onChange} />;
  else if (def.kind === 'select') control = <div className="cms-segment">{def.options!.map(([v, l], i) => <button key={v} className={(s || (i === 0 ? v : '')) === v ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;
  else control = <input className="cms-input" value={s} placeholder={def.placeholder} onChange={e => onChange(e.target.value)} />;
  const cls = `cms-field${def.wide || def.kind === 'image' || def.kind === 'video' || def.kind === 'textarea' ? ' wide' : ''}`;
  const inner = <>
    <span className="cms-label">{def.label}</span>{control}
    <LinkStatus fieldKey={def.key} value={s} />
    {def.help && <small className="cms-help">{def.help}</small>}
  </>;
  // Поля с кнопками (загрузка файла, переключатели) — в <div>: внешний <label> перехватывал клик, и окно выбора файла не открывалось.
  return def.kind === 'select' || def.kind === 'image' || def.kind === 'video' ? <div className={cls}>{inner}</div> : <label className={cls}>{inner}</label>;
}

/* ================= повторяющиеся элементы ================= */

const LIST_TITLES: Partial<Record<Block['type'], string>> = { profile: 'Цифры в карточке', story: 'Направления', timeline: 'Этапы', stats: 'Цифры', testimonials: 'Отзывы', faq: 'Вопросы', pricing: 'Тарифы', gallery: 'Фотографии' };

function ItemsEditor({ block, onChange }: { block: Block; onChange: (items: ItemData[], mergeKey?: string) => void }) {
  const def = BLOCKS[block.type];
  const arr = list(block.data);
  const [open, setOpen] = useState<string | null>(null);
  const move = (i: number, dir: -1 | 1) => { const j = i + dir; if (j < 0 || j >= arr.length) return; const n = [...arr]; [n[i], n[j]] = [n[j], n[i]]; onChange(n); };
  const set = (id: string, key: string, v: FieldValue) => onChange(arr.map(x => x.id === id ? { ...x, [key]: v } : x), `${id}.${key}`);
  const add = () => { const it = { id: uid('i'), ...(def.newItem?.() || {}) } as ItemData; onChange([...arr, it]); setOpen(it.id); };
  const dup = (i: number) => { const n = [...arr]; const c = { ...arr[i], id: uid('i') }; n.splice(i + 1, 0, c); onChange(n); setOpen(c.id); };
  const title = (x: ItemData) => (tgPostId(str(x, 'tgPost')) ? `Telegram · пост ${tgPostId(str(x, 'tgPost'))!.split('/')[1]}` : '') || str(x, 'name') || str(x, 'title') || str(x, 'q') || str(x, 'value') || str(x, 'caption') || 'Без названия';
  const sub = (x: ItemData) => (str(x, 'tgPost') ? str(x, 'tgPost').replace(/^https?:\/\//, '') : '') || str(x, 'meta') || str(x, 'result') || str(x, 'label') || str(x, 'price') || str(x, 'text').slice(0, 60);

  return <div className="cms-items">
    <div className="cms-items-head"><h3>{LIST_TITLES[block.type] || 'Элементы'} <b>{arr.length}</b></h3></div>
    {arr.length === 0 && <div className="cms-empty-items">Пока пусто — добавь первый элемент.</div>}
    {arr.map((x, i) => <div key={x.id} className={`cms-item${open === x.id ? ' open' : ''}${x.hidden ? ' is-hidden' : ''}`}>
      <div className="cms-item-head" onClick={() => setOpen(open === x.id ? null : x.id)}>
        <span className="cms-item-no">{String(i + 1).padStart(2, '0')}</span>
        {str(x, 'image') && <img className="cms-item-thumb" src={asset(str(x, 'image'))} alt="" />}
        <div className="cms-item-title"><b>{title(x)}</b><small>{sub(x)}</small></div>
        <div className="cms-icons" onClick={e => e.stopPropagation()}>
          <button title="Выше" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={15} /></button>
          <button title="Ниже" disabled={i === arr.length - 1} onClick={() => move(i, 1)}><ChevronDown size={15} /></button>
          <button title={x.hidden ? 'Показать на сайте' : 'Скрыть с сайта'} onClick={() => set(x.id, 'hidden', !x.hidden)}>{x.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
          <button title="Дублировать" onClick={() => dup(i)}><Copy size={15} /></button>
          <button title="Удалить" className="danger" onClick={() => { if (confirm(`Удалить «${title(x)}»?`)) onChange(arr.filter(y => y.id !== x.id)); }}><Trash2 size={15} /></button>
        </div>
      </div>
      {open === x.id && <div className="cms-item-body cms-grid">{def.itemFields!.map(f => <Field key={f.key} def={f} value={x[f.key]} onChange={v => set(x.id, f.key, v)} />)}</div>}
    </div>)}
    <button className="cms-add-item" onClick={add}><Plus size={16} />{def.addLabel}</button>
  </div>;
}

/** Вставка пачки ссылок на посты Telegram — каждая станет отдельным отзывом. */
function TgBulkAdd({ existing, onAdd }: { existing: ItemData[]; onAdd: (items: ItemData[]) => void }) {
  const [text, setText] = useState(''); const [msg, setMsg] = useState('');
  const have = new Set<string>(existing.map(x => tgPostId(str(x, 'tgPost'))).filter((x): x is string => !!x));
  const add = () => {
    const found = Array.from(new Set<string>(text.split(/\s+/).map(w => tgPostId(w)).filter((x): x is string => !!x)));
    const fresh = found.filter(id => !have.has(id));
    if (!found.length) { setMsg('Не нашёл ссылок на посты. Нужен вид https://t.me/oranereviews/12'); return; }
    onAdd(fresh.map(id => ({ id: uid('i'), tgPost: `https://t.me/${id}`, name: '', result: '', text: '', image: '' })));
    setText(''); setMsg(fresh.length ? `Добавлено: ${fresh.length}${found.length > fresh.length ? ` (повторы пропущены: ${found.length - fresh.length})` : ''}` : 'Все эти посты уже есть.');
  };
  return <div className="cms-tg-bulk">
    <div className="cms-tg-bulk-head"><b>Добавить посты из Telegram</b><small>В канале: правый клик (или долгое нажатие) по посту → «Копировать ссылку». Вставь сюда одну или сразу несколько ссылок — каждая с новой строки.</small></div>
    <textarea className="cms-input" rows={3} value={text} placeholder={'https://t.me/oranereviews/5\nhttps://t.me/oranereviews/6'} onChange={e => { setText(e.target.value); setMsg(''); }} />
    <div className="cms-row"><button className="cms-btn small" disabled={!text.trim()} onClick={add}><Plus size={14} />Добавить посты</button>{msg && <span className="cms-help">{msg}</span>}</div>
  </div>;
}

/* ================= редактор блока ================= */

function BlockEditor({ block, onChange, onDelete, onDuplicate }: { block: Block; onChange: (b: Block, mergeKey?: string) => void; onDelete: () => void; onDuplicate: () => void }) {
  const def = BLOCKS[block.type];
  const setData = (key: string, v: BlockData[string], mergeKey?: string) => onChange({ ...block, data: { ...block.data, [key]: v } }, mergeKey);
  return <div className="cms-editor">
    <div className="cms-editor-head">
      <span className="cms-type-icon big">{def.icon}</span>
      <div className="cms-editor-title">
        <input className="cms-title-input" value={block.label ?? def.name} onChange={e => onChange({ ...block, label: e.target.value }, 'label')} aria-label="Название блока" />
        <small>{def.name} · {def.description}</small>
      </div>
      <div className="cms-row">
        <button className="cms-btn ghost" onClick={() => onChange({ ...block, hidden: !block.hidden })}>{block.hidden ? <><EyeOff size={15} />Скрыт</> : <><Eye size={15} />Виден</>}</button>
        <button className="cms-btn ghost" onClick={onDuplicate}><Copy size={15} />Дублировать</button>
        <button className="cms-btn ghost danger" onClick={onDelete}><Trash2 size={15} />Удалить</button>
      </div>
    </div>
    {block.hidden && <div className="cms-banner">Блок скрыт — посетители его не видят. Включи «Виден», чтобы показать.</div>}

    <section className="cms-card">
      <h3>Содержимое</h3>
      {def.fields.length ? <div className="cms-grid">{def.fields.map(f => <Field key={f.key} def={f} value={block.data[f.key] as FieldValue | undefined} onChange={v => setData(f.key, v, f.key)} />)}</div>
        : <p className="cms-muted">У этого блока нет общих полей — редактируй элементы ниже.</p>}
    </section>

    {def.itemFields && <section className="cms-card"><ItemsEditor block={block} onChange={(items, mk) => setData('items', items, mk)} /></section>}

    <section className="cms-card">
      <h3>Меню и ссылка</h3>
      <div className="cms-grid">
        <label className="cms-field"><span className="cms-label">Пункт в меню сайта</span><input className="cms-input" value={block.nav || ''} placeholder="Пусто — не показывать в меню" onChange={e => onChange({ ...block, nav: e.target.value }, 'nav')} /></label>
        <label className="cms-field"><span className="cms-label">Якорь блока (для кнопок)</span><div className="cms-copy"><code>#{block.id}</code><button className="cms-btn small ghost" onClick={e => { e.preventDefault(); void navigator.clipboard?.writeText('#' + block.id); }}><Copy size={13} />Копировать</button></div></label>
      </div>
    </section>
  </div>;
}

/* ================= галерея заготовок ================= */

function PresetMiniature({ type, variant }: { type: Block['type']; variant?: string }) {
  const bars = (n: number, cls = '') => Array.from({ length: n }, (_, i) => <i key={i} className={cls} />);
  const m: Record<Block['type'], React.ReactNode> = {
    hero: <div className="pm-split"><div>{bars(1, 'h')}{bars(2)}<b /></div><div className="pm-img" /></div>,
    marquee: <div className="pm-marquee">{bars(4, 'w')}</div>,
    about: <div className="pm-split"><div>{bars(1, 'h')}{bars(3)}</div><div className="pm-img tall" /></div>,
    timeline: <div className="pm-rows">{bars(4, 'row')}</div>,
    stats: <div className="pm-cols4">{bars(4, 'stat')}</div>,
    media: variant === 'video' ? <div className="pm-media one"><div className="pm-img play" /></div> : variant === 'miro' ? <div className="pm-media one"><div className="pm-img board" /></div> : <div className="pm-media"><div className="pm-img play" /><div className="pm-img board" /></div>,
    testimonials: <div className="pm-cols3">{bars(3, 'card')}</div>,
    faq: <div className="pm-rows">{bars(4, 'row')}</div>,
    pricing: <div className="pm-cols3">{bars(3, 'price')}</div>,
    imageText: <div className="pm-split"><div className="pm-img" /><div>{bars(1, 'h')}{bars(2)}</div></div>,
    text: <div className="pm-center">{bars(1, 'h')}{bars(3)}</div>,
    cta: <div className={`pm-cta ${variant || ''}`}><div>{bars(1, 'h')}</div><b /></div>,
    gallery: <div className="pm-cols3">{bars(6, 'photo')}</div>,
    contacts: <div className="pm-split"><div>{bars(1, 'h')}<b /></div><div>{bars(4, 'line')}</div></div>,
    profile: <div className="pm-split"><div>{bars(1, 'h')}{bars(3, 'line')}</div><div className="pm-img tall" /></div>,
    story: <div className="pm-cols4"><i className="stat" /><i className="stat" /><i className="stat" /><i className="stat" /></div>,
    showcase: <div className="pm-center"><div className="pm-img play" style={{ width: '80%', height: 50 }} />{bars(1)}</div>,
  };
  return <div className="cms-mini">{m[type]}</div>;
}

function PresetGallery({ onPick, onClose }: { onPick: (p: Preset) => void; onClose: () => void }) {
  const [cat, setCat] = useState('Все'); const [q, setQ] = useState('');
  const shown = PRESETS.filter(p => (cat === 'Все' || p.category === cat) && (p.name + p.description).toLowerCase().includes(q.toLowerCase()));
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return <div className="cms-modal-bg" onMouseDown={onClose}><div className="cms-modal" onMouseDown={e => e.stopPropagation()}>
    <div className="cms-modal-head"><div><p className="cms-kicker">ЗАГОТОВКИ</p><h2>Добавить блок</h2></div><button className="cms-icon-btn" onClick={onClose}><X size={18} /></button></div>
    <div className="cms-modal-tools">
      <div className="cms-tabs">{['Все', ...CATEGORIES].map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}</div>
      <label className="cms-search"><Search size={15} /><input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder="Поиск" /></label>
    </div>
    <div className="cms-preset-grid">{shown.map(p => <button key={p.id} className="cms-preset" onClick={() => onPick(p)}>
      <PresetMiniature type={p.type} variant={p.id} />
      <div><b><span className="cms-type-icon">{BLOCKS[p.type].icon}</span>{p.name}</b><small>{p.description}</small></div>
    </button>)}{shown.length === 0 && <p className="cms-muted">Ничего не найдено.</p>}</div>
  </div></div>;
}

/* ================= главная панель ================= */

type History = { past: Page[]; future: Page[]; lastKey: string; lastAt: number };

export function Admin({ store, userEmail, onLogout }: { store: ReturnType<typeof usePage>; userEmail?: string; onLogout?: () => void }) {
  const { page, setPage } = store;
  // При входе в админку сразу проверяем, что посетители вообще видят страницу из базы.
  const checkedOnce = useRef(false);
  useEffect(() => { if (store.ready && !store.loadError && !store.fromCache && !checkedOnce.current) { checkedOnce.current = true; store.recheckPublic(false); } }, [store.ready, store.loadError, store.fromCache]);
  const [selected, setSelected] = useState<string>(page.blocks[0]?.id || '');
  const [gallery, setGallery] = useState(false);
  const [preview, setPreview] = useState(() => innerWidth > 1280);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [drag, setDrag] = useState<{ id: string; over: string | null } | null>(null);
  const [toast, setToast] = useState('');
  const hist = useRef<History>({ past: [], future: [], lastKey: '', lastAt: 0 });
  const [, force] = useState(0);
  const frame = useRef<HTMLIFrameElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  /** Любое изменение страницы. mergeKey склеивает быстрый набор текста в один шаг отмены. */
  const commit = useCallback((next: Page, mergeKey = '') => {
    const h = hist.current; const now = Date.now();
    if (!(mergeKey && mergeKey === h.lastKey && now - h.lastAt < 1200)) { h.past.push(page); if (h.past.length > 100) h.past.shift(); }
    h.future = []; h.lastKey = mergeKey; h.lastAt = now;
    setPage(next); force(x => x + 1);
  }, [page, setPage]);

  const undo = useCallback(() => { const h = hist.current; const prev = h.past.pop(); if (!prev) return; h.future.push(page); h.lastKey = ''; setPage(prev); force(x => x + 1); }, [page, setPage]);
  const redo = useCallback(() => { const h = hist.current; const next = h.future.pop(); if (!next) return; h.past.push(page); h.lastKey = ''; setPage(next); force(x => x + 1); }, [page, setPage]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
      e.preventDefault(); if (e.key.toLowerCase() === 'y' || e.shiftKey) redo(); else undo();
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, [undo, redo]);

  const blocks = page.blocks;
  const current = blocks.find(b => b.id === selected) || null;
  useEffect(() => { if (!current && blocks[0]) setSelected(blocks[0].id); }, [current, blocks]);

  // Прокрутить предпросмотр к выбранному блоку.
  const scrollPreview = useCallback((id: string) => frame.current?.contentWindow?.postMessage({ type: 'orane-scroll', id }, location.origin), []);
  useEffect(() => { if (preview && selected) scrollPreview(selected); }, [selected, preview, scrollPreview]);

  const setBlocks = (next: Block[], mk?: string) => commit({ ...page, blocks: next }, mk);
  const updateBlock = (b: Block, mk?: string) => setBlocks(blocks.map(x => x.id === b.id ? b : x), mk ? `${b.id}.${mk}` : '');
  const move = (id: string, dir: -1 | 1) => { const i = blocks.findIndex(b => b.id === id), j = i + dir; if (j < 0 || j >= blocks.length) return; const n = [...blocks]; [n[i], n[j]] = [n[j], n[i]]; setBlocks(n); };
  const insertAfterSelected = (b: Block) => { const i = blocks.findIndex(x => x.id === selected); const n = [...blocks]; n.splice(i < 0 ? n.length : i + 1, 0, b); setBlocks(n); setSelected(b.id); };
  const duplicate = (id: string) => { const b = blocks.find(x => x.id === id); if (!b) return; const c = cloneBlock(b); c.label = (b.label || BLOCKS[b.type].name) + ' (копия)'; c.nav = ''; const i = blocks.indexOf(b); const n = [...blocks]; n.splice(i + 1, 0, c); setBlocks(n); setSelected(c.id); flash('Блок продублирован'); };
  const remove = (id: string) => {
    const b = blocks.find(x => x.id === id); if (!b) return;
    if (!confirm(`Удалить блок «${b.label || BLOCKS[b.type].name}»? Это можно отменить кнопкой «Отменить» или Ctrl+Z.`)) return;
    const i = blocks.indexOf(b); const n = blocks.filter(x => x.id !== id); setBlocks(n); setSelected(n[Math.min(i, n.length - 1)]?.id || ''); flash('Блок удалён — Ctrl+Z, чтобы вернуть');
  };
  const addPreset = (p: Preset) => {
    // Якорь по-человечески: #faq, #pricing… если свободен.
    const nice = p.id.replace(/[^a-z]/g, ''); const id = blocks.some(b => b.id === nice) ? undefined : nice;
    const b = blockFromPreset(p, id); if (p.nav && blocks.some(x => x.nav === p.nav)) b.nav = '';
    insertAfterSelected(b); setGallery(false); flash(`Добавлен блок «${p.name}»`);
  };

  const onDrop = (targetId: string) => {
    if (!drag || drag.id === targetId) { setDrag(null); return; }
    const n = blocks.filter(b => b.id !== drag.id); const moving = blocks.find(b => b.id === drag.id)!;
    const ti = n.findIndex(b => b.id === targetId); const fromIdx = blocks.findIndex(b => b.id === drag.id), toIdx = blocks.findIndex(b => b.id === targetId);
    n.splice(fromIdx < toIdx ? ti + 1 : ti, 0, moving); setBlocks(n); setDrag(null);
  };

  const exportJson = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(page, null, 2)], { type: 'application/json' })); a.download = `orane-page-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); };
  const importJson = async (file?: File) => { if (!file) return; const p = parsePage(await file.text()); if (!p) { alert('Файл не похож на сохранённую страницу ORANE.'); return; } commit(p); setSelected(p.blocks[0]?.id || ''); flash('Страница загружена из файла'); };
  const reset = () => { if (confirm('Вернуть страницу к исходному виду? Текущие правки можно будет вернуть через «Отменить».')) { const p = defaultPage(); commit(p); setSelected(p.blocks[0].id); } };

  const time = (t: number | null) => t ? new Date(t).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '';
  const savedLabel = useMemo(() => ({
    idle: 'Изменения сохраняются автоматически',
    pending: 'Есть несохранённые изменения…',
    saving: 'Сохраняю на сайт…',
    saved: `Опубликовано в ${time(store.savedAt)}`,
    error: 'Не сохранилось!',
  })[store.save], [store.save, store.savedAt]);
  const visibleCount = blocks.filter(b => !b.hidden).length;

  return <div className={`cms${preview ? ' with-preview' : ''}`}>
    {/* ---------- верхняя панель ---------- */}
    <header className="cms-top">
      <a className="cms-logo" href={BASE}>ORANE<span>©</span><small>CMS</small></a>
      <div className="cms-row">
        <button className="cms-icon-btn" title="Отменить (Ctrl+Z)" disabled={!hist.current.past.length} onClick={undo}><Undo2 size={17} /></button>
        <button className="cms-icon-btn" title="Повторить (Ctrl+Shift+Z)" disabled={!hist.current.future.length} onClick={redo}><Redo2 size={17} /></button>
        <span className={`cms-saved is-${store.save}`} title={store.saveError || undefined}><Check size={14} />{savedLabel}</span>
        {store.save === 'error' && <button className="cms-btn small" onClick={store.retrySave}>Повторить</button>}
        {(store.save === 'saved' || store.save === 'idle') && store.publicCheck === 'ok' && <span className="cms-saved is-saved" title="Проверено как обычный посетитель, без входа">Видно всем</span>}
        {(store.save === 'saved' || store.save === 'idle') && store.publicCheck === 'checking' && <span className="cms-saved is-saving">Проверяю, видно ли всем…</span>}
      </div>
      <div className="cms-row">
        <button className="cms-btn ghost hide-sm" onClick={() => setPreview(!preview)}>{preview ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}Предпросмотр</button>
        <a className="cms-btn" href={BASE} target="_blank" rel="noreferrer"><ExternalLink size={15} />Открыть сайт</a>
        {onLogout && <button className="cms-icon-btn" title={`Выйти${userEmail ? ` (${userEmail})` : ''}`} onClick={onLogout}><LogOut size={16} /></button>}
      </div>
    </header>

    {/* ---------- структура страницы ---------- */}
    <aside className="cms-side">
      <div className="cms-side-head"><div><p className="cms-kicker">СТРУКТУРА СТРАНИЦЫ</p><b>{blocks.length} блоков · {visibleCount} на сайте</b></div></div>
      <button className="cms-add-block" onClick={() => setGallery(true)}><Plus size={17} />Добавить блок</button>
      <ol className="cms-list">
        {blocks.map((b, i) => { const def = BLOCKS[b.type]; return <li key={b.id}
          className={`cms-list-item${b.id === selected ? ' active' : ''}${b.hidden ? ' is-hidden' : ''}${drag?.over === b.id && drag.id !== b.id ? ' drop' : ''}${drag?.id === b.id ? ' dragging' : ''}`}
          draggable onDragStart={e => { e.dataTransfer.effectAllowed = 'move'; setDrag({ id: b.id, over: null }); }}
          onDragOver={e => { e.preventDefault(); if (drag && drag.over !== b.id) setDrag({ ...drag, over: b.id }); }}
          onDrop={e => { e.preventDefault(); onDrop(b.id); }} onDragEnd={() => setDrag(null)}
          onClick={() => { setSelected(b.id); if (innerWidth < 820) setTimeout(() => document.querySelector('.cms-main')?.scrollIntoView({ behavior: 'smooth' }), 50); }}>
          <GripVertical className="cms-grip" size={15} />
          <span className="cms-type-icon">{def.icon}</span>
          <div className="cms-list-text"><b>{b.label || def.name}</b><small>{def.summary(b.data) || def.name}</small></div>
          {b.hidden && <EyeOff className="cms-hidden-badge" size={15} />}
          {b.nav && <span className="cms-pill" title="Есть в меню">меню</span>}
          <div className="cms-icons" onClick={e => e.stopPropagation()}>
            <button title="Выше" disabled={i === 0} onClick={() => move(b.id, -1)}><ChevronUp size={14} /></button>
            <button title="Ниже" disabled={i === blocks.length - 1} onClick={() => move(b.id, 1)}><ChevronDown size={14} /></button>
            <button title={b.hidden ? 'Показать' : 'Скрыть'} onClick={() => updateBlock({ ...b, hidden: !b.hidden })}>{b.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
            <button title="Дублировать" onClick={() => duplicate(b.id)}><Copy size={14} /></button>
            <button title="Удалить" className="danger" onClick={() => remove(b.id)}><Trash2 size={14} /></button>
          </div>
        </li>; })}
      </ol>
      {blocks.length === 0 && <div className="cms-empty">Страница пустая. Нажми «Добавить блок» и выбери заготовку.</div>}
      <div className="cms-side-foot">
        <button className="cms-link" onClick={exportJson}><Download size={14} />Скачать копию</button>
        <button className="cms-link" onClick={() => fileInput.current?.click()}><Upload size={14} />Загрузить копию</button>
        <button className="cms-link danger" onClick={reset}><RotateCcw size={14} />Сбросить</button>
        <input ref={fileInput} type="file" accept="application/json" hidden onChange={e => { void importJson(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </aside>

    {/* ---------- редактор ---------- */}
    <main className="cms-main">
      {current ? <BlockEditor key={current.id} block={current} onChange={updateBlock} onDelete={() => remove(current.id)} onDuplicate={() => duplicate(current.id)} />
        : <div className="cms-empty big"><p>Выбери блок слева или добавь новый.</p><button className="cms-btn" onClick={() => setGallery(true)}><Plus size={15} />Добавить блок</button></div>}
      {(store.save === 'saved' || store.save === 'idle') && store.publicCheck && store.publicCheck !== 'ok' && store.publicCheck !== 'checking' && <div className="cms-banner">{store.publicCheck} <button className="cms-btn small" onClick={() => store.recheckPublic()}>Проверить ещё раз</button></div>}
      {store.save === 'error' && <div className="cms-banner">Изменения не дошли до сайта: {store.saveError}. Они не потеряны — нажми «Повторить» вверху.</div>}
      <p className="cms-note">Правки публикуются на сайт автоматически через секунду после того, как перестал печатать (смотри статус вверху). На других устройствах обнови страницу.</p>
    </main>

    {/* ---------- предпросмотр ---------- */}
    {preview && <section className="cms-preview">
      <div className="cms-preview-bar">
        <span className="cms-kicker">ПРЕДПРОСМОТР</span>
        <div className="cms-segment small">
          <button className={device === 'desktop' ? 'on' : ''} onClick={() => setDevice('desktop')}><Monitor size={14} /></button>
          <button className={device === 'mobile' ? 'on' : ''} onClick={() => setDevice('mobile')}><Smartphone size={14} /></button>
        </div>
      </div>
      <div className={`cms-preview-stage ${device}`}><iframe ref={frame} src={BASE} title="Предпросмотр сайта" onLoad={() => selected && setTimeout(() => scrollPreview(selected), 300)} /></div>
    </section>}

    {gallery && <PresetGallery onPick={addPreset} onClose={() => setGallery(false)} />}
    {toast && <div className="cms-toast">{toast}</div>}
  </div>;
}

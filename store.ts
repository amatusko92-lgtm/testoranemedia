import { useEffect, useState, useSyncExternalStore } from 'react';
import { Page, isAdminPath } from './types';
import { defaultPage, migrateV4, toV6, toV7, toV8, toV9, toV10 } from './defaultPage';
import { publicClient, supabase } from '../lib/supabase';

/**
 * Хранилище страницы.
 * Источник правды — Supabase (таблица site_sections, строка main_page).
 * localStorage — только быстрый кэш, чтобы сайт открывался без мигания и предпросмотр в админке обновлялся сразу.
 */

const SECTION_ID = 'main_page';
const CACHE_KEY = 'orane-page-cache-v6';
const OLD_KEYS = ['orane-page-v5', 'orane-draft-v4'];
const SAVE_DELAY = 800;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as any;

function isPage(x: unknown): x is Page {
  return !!x && typeof x === 'object' && Array.isArray((x as Page).blocks);
}

/** Дописывает в старые сохранения поля, которые появились позже. */
function upgrade(page: Page): Page {
  const p: Page = JSON.parse(JSON.stringify(page));
  const bnm = p.blocks.find(b => b.id === 'bnm' && b.type === 'media');
  if (bnm && !('cover' in bnm.data)) bnm.data.cover = '/bnm-cover.jpg';
  const voices = p.blocks.find(b => b.id === 'voices' && b.type === 'testimonials');
  if (voices && !('channelUrl' in voices.data)) {
    voices.data.channelUrl = 'https://t.me/oranereviews';
    voices.data.channelCta = 'Все отзывы в Telegram';
    const items = Array.isArray(voices.data.items) ? voices.data.items : [];
    voices.data.items = items.filter(i => i.name !== 'Имя ученика');
  }
  return toV10(toV9(toV8(toV7(toV6({ version: p.version || 5, blocks: p.blocks })))));
}

function readCache(): Page | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (isPage(c)) return upgrade(c);
    // Правки из старых версий CMS, сделанные только в этом браузере.
    const v5 = JSON.parse(localStorage.getItem(OLD_KEYS[0]) || 'null');
    if (isPage(v5)) return upgrade(v5);
    const v4 = JSON.parse(localStorage.getItem(OLD_KEYS[1]) || 'null');
    if (v4 && typeof v4 === 'object') return migrateV4(v4);
  } catch { /* битый кэш */ }
  return null;
}
function writeCache(page: Page) { try { localStorage.setItem(CACHE_KEY, JSON.stringify(page)); } catch { /* нет места */ } }

export function parsePage(json: string): Page | null {
  try { const p = JSON.parse(json); return isPage(p) ? upgrade(p) : null; } catch { return null; }
}

/* ---------- состояние ---------- */

export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';
type State = {
  page: Page;
  /** Загрузка из базы завершена (успешно или нет). */
  ready: boolean;
  /** Ошибка загрузки из базы — в админке тогда редактировать нельзя, чтобы не затереть данные. */
  loadError: string;
  /** Контент взят из кэша/по умолчанию, свежая версия из базы ещё не пришла. */
  fromCache: boolean;
  save: SaveStatus;
  saveError: string;
  savedAt: number | null;
  /** Что видят посетители после сохранения: ok — то же, что в админке; иначе текст проблемы. */
  publicCheck: '' | 'checking' | 'ok' | string;
};

const cached = readCache();
/** Был ли кэш при открытии страницы (тогда сайт можно показать сразу). */
export const HAD_CACHE = !!cached;
let state: State = { page: cached || defaultPage(), ready: !supabase, loadError: '', fromCache: !!cached, save: 'idle', saveError: '', savedAt: null, publicCheck: '' };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/* ---------- загрузка ---------- */

let loading: Promise<void> | null = null;
export function loadFromDB(): Promise<void> {
  if (!supabase) return Promise.resolve();
  if (loading) return loading;
  set({ loadError: '' });
  loading = (async () => {
    try {
      const { data, error } = await db.from('site_sections').select('content').eq('id', SECTION_ID).maybeSingle();
      if (error) throw new Error(error.message);
      if (data && isPage(data.content)) {
        const page = upgrade(data.content);
        writeCache(page);
        set({ page, ready: true, fromCache: false });
      } else {
        // В базе ещё нет страницы — первая публикация произойдёт при первом сохранении из админки.
        set({ ready: true, fromCache: false });
      }
    } catch (e) {
      set({ ready: true, loadError: (e as Error).message || 'Не удалось загрузить страницу из базы' });
    } finally { loading = null; }
  })();
  return loading;
}

/* ---------- сохранение: с задержкой и строго по очереди ---------- */

let timer: ReturnType<typeof setTimeout> | null = null;
let inFlight = false;
let queued: Page | null = null;

async function flush() {
  if (inFlight || !queued || !supabase) return;
  const page = queued; queued = null; inFlight = true;
  set({ save: 'saving', saveError: '' });
  try {
    const { data, error } = await db.from('site_sections')
      .upsert({ id: SECTION_ID, title: 'Главная страница', content: page, is_visible: true, publication_status: 'published', updated_at: new Date().toISOString() }, { onConflict: 'id' })
      .select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) throw new Error('База не приняла изменения — проверь, что твой пользователь есть в admin_users.');
    set({ save: queued ? 'pending' : 'saved', savedAt: Date.now() });
    if (!queued) void checkPublic(page);
  } catch (e) {
    // Не теряем правки: при ошибке поставим эту версию обратно в очередь (если новее нет).
    if (!queued) queued = page;
    set({ save: 'error', saveError: (e as Error).message });
  } finally {
    inFlight = false;
    if (queued && state.save !== 'error') void flush();
  }
}

/* ---------- проверка: видят ли правки посетители (без входа) ---------- */

let checkSeq = 0;
async function checkPublic(page: Page, strict = true) {
  if (!publicClient) return;
  const seq = ++checkSeq;
  set({ publicCheck: 'checking' });
  try {
    const { data, error } = await (publicClient as any).from('site_sections').select('content').eq('id', SECTION_ID).maybeSingle();
    if (seq !== checkSeq) return;
    if (error) {
      if (/admin_users|permission denied/i.test(error.message)) throw new Error(error.message + ' — посетителям закрыт доступ к базе. Выполни в Supabase файл supabase-fix-public.sql из архива');
      throw new Error(error.message);
    }
    if (!data || !isPage(data.content)) {
      set({ publicCheck: 'Посетители не видят страницу из базы: либо страница ещё ни разу не сохранялась, либо правило доступа (RLS) не разрешает публичное чтение таблицы site_sections. Выполни SQL из инструкции — после этого правки появятся у всех.' });
    } else if (strict && JSON.stringify(data.content) !== JSON.stringify(page)) {
      set({ publicCheck: 'Посетители пока видят старую версию страницы. Обнови проверку через минуту; если не пройдёт — выполни SQL из инструкции.' });
    } else set({ publicCheck: 'ok' });
  } catch (e) {
    if (seq === checkSeq) set({ publicCheck: 'Не удалось проверить публичную версию: ' + ((e as Error).message || 'ошибка сети') });
  }
}
export function recheckPublic(strict = true) { void checkPublic(state.page, strict); }

export function retrySave() { if (queued) void flush(); }

export function setPage(page: Page) {
  writeCache(page); // мгновенно: предпросмотр и соседние вкладки
  set({ page });
  if (!supabase) return;
  queued = page;
  set({ save: 'pending' });
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; void flush(); }, SAVE_DELAY);
}

export const hasUnsaved = () => !!timer || inFlight || !!queued;

/* ---------- хук ---------- */

export function usePage() {
  const s = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    void loadFromDB();
    // Предпросмотр в админке и соседние вкладки: подхватываем правки сразу из кэша.
    const onStorage = (e: StorageEvent) => { if (e.key === CACHE_KEY && e.newValue) { try { const p = JSON.parse(e.newValue); if (isPage(p)) set({ page: p }); } catch { /* ignore */ } } };
    // Вернулись на вкладку (например, на телефоне) — подтянуть свежую версию из базы.
    const onVisible = () => { if (document.visibilityState === 'visible' && !hasUnsaved() && !isAdminPath()) void loadFromDB(); };
    const onUnload = (e: BeforeUnloadEvent) => { if (hasUnsaved()) { e.preventDefault(); e.returnValue = ''; } };
    // Посетитель держит сайт открытым — раз в минуту проверяем, не опубликовал ли Олег что-то новое.
    const poll = setInterval(() => { if (document.visibilityState === 'visible' && !hasUnsaved() && !isAdminPath()) void loadFromDB(); }, 60000);
    addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisible);
    addEventListener('beforeunload', onUnload);
    return () => { clearInterval(poll); removeEventListener('storage', onStorage); document.removeEventListener('visibilitychange', onVisible); removeEventListener('beforeunload', onUnload); };
  }, []);
  return { ...s, setPage, retrySave, recheckPublic, reload: loadFromDB };
}

/** Для первого показа сайта: ждём базу не дольше этого времени, потом показываем то, что есть. */
export function useFirstPaintGate(ready: boolean, hasCache: boolean, ms = 3500) {
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { if (ready || hasCache) return; const t = setTimeout(() => setTimedOut(true), ms); return () => clearTimeout(t); }, [ready, hasCache, ms]);
  return ready || hasCache || timedOut;
}

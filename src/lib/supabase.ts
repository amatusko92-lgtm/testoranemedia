import { createClient } from '@supabase/supabase-js';

/**
 * Подключение к базе, общей для всех посетителей.
 * Значения из .env / секретов GitHub важнее, но если сборка прошла без них,
 * сайт всё равно подключится к той же базе — иначе каждый видел бы стандартный текст вместо правок из CMS.
 * Publishable-ключ публичный по задумке Supabase (он и так попадает в код сайта); данные защищают правила RLS.
 */
const FALLBACK_URL = 'https://ykyfwlhrltcijrlpdylb.supabase.co';
const FALLBACK_KEY = 'sb_publishable_zrTbcsNuSPKXZNvy-vy3-A_bMDDLEfe';

export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL || FALLBACK_URL;
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY || FALLBACK_KEY;

/* ---------- Обход блокировок: запросы к базе через свой сервер ----------
 * На своём домене (orane.de5.net и т.п.) сайт ходит в Supabase через nginx: https://домен/sb/… → supabase.co.
 * Если у посетителя провайдер режет supabase.co, он этого даже не заметит — запросы идут на наш домен.
 * Если прокси на сервере не настроен — автоматически пробуем напрямую (и наоборот). */
const DIRECT = SUPABASE_URL.replace(/\/$/, '');
const host = typeof location !== 'undefined' ? location.hostname : '';
const OWN_DOMAIN = !!host && !/(^localhost$)|(^127\.)|(\.github\.io$)|(\.web\.app$)|(\.firebaseapp\.com$)/.test(host);
export const PROXY: string = OWN_DOMAIN ? `${location.origin}/sb` : '';
const ROUTE_KEY = 'orane-sb-route';
const readRoute = (): 'proxy' | 'direct' => { try { return localStorage.getItem(ROUTE_KEY) === 'direct' ? 'direct' : 'proxy'; } catch { return 'proxy'; } };
let route: 'proxy' | 'direct' = PROXY ? readRoute() : 'direct';
const remember = (r: 'proxy' | 'direct') => { route = r; try { localStorage.setItem(ROUTE_KEY, r); } catch { /* приватный режим */ } };

/** Текущий адрес API: через свой сервер или напрямую. */
export const apiBase = (): string => (route === 'proxy' && PROXY ? PROXY : DIRECT);

/** Ссылки на файлы из хранилища Supabase (фото/видео, загруженные в CMS) — тоже через свой сервер. */
export const mediaUrl = (src: string): string =>
  PROXY && route === 'proxy' && src.startsWith(DIRECT + '/storage/') ? PROXY + src.slice(DIRECT.length) : src;

async function attempt(url: string, init: RequestInit | undefined, viaProxy: boolean, timeoutMs: number): Promise<Response> {
  const ctrl = !init?.signal && timeoutMs ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : 0;
  try {
    const res = await fetch(url, { ...init, cache: 'no-store', ...(ctrl ? { signal: ctrl.signal } : {}) });
    // Прокси не настроен: nginx отдаёт index.html сайта вместо ответа базы.
    if (viaProxy && (res.headers.get('content-type') || '').includes('text/html')) throw new TypeError('proxy-missing');
    return res;
  } finally { if (timer) clearTimeout(timer); }
}

/** fetch для Supabase: без кэша, через прокси, с запасным маршрутом. */
const smartFetch: typeof fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : '';
  if (!PROXY || !url.startsWith(DIRECT)) return fetch(input, { ...init, cache: 'no-store' });
  const tail = url.slice(DIRECT.length);
  const order: ('proxy' | 'direct')[] = route === 'proxy' ? ['proxy', 'direct'] : ['direct', 'proxy'];
  let lastErr: unknown;
  for (let i = 0; i < order.length; i++) {
    const r = order[i];
    try {
      const res = await attempt((r === 'proxy' ? PROXY : DIRECT) + tail, init, r === 'proxy', i === 0 ? 9000 : 0);
      if (r !== route) remember(r);
      return res;
    } catch (e) {
      if (init?.signal?.aborted) throw e;
      lastErr = e;
    }
  }
  throw lastErr;
};
const noStore = smartFetch;

export const supabase = (SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: noStore } })
  : null) as ReturnType<typeof createClient>;

/** Клиент «как обычный посетитель» (без входа) — чтобы админка могла проверить, что правки видны всем. */
export const publicClient = (SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { global: { fetch: noStore }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'orane-public-check' } })
  : null) as ReturnType<typeof createClient>;

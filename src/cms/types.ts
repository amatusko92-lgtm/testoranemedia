import { mediaUrl } from '../lib/supabase';
export type FieldValue = string | boolean;
export type ItemData = { id: string; hidden?: boolean; [key: string]: FieldValue | undefined };
export type BlockData = { [key: string]: FieldValue | ItemData[] | undefined };

export type BlockType =
  | 'hero' | 'marquee' | 'about' | 'timeline' | 'stats' | 'media' | 'testimonials'
  | 'faq' | 'pricing' | 'imageText' | 'text' | 'cta' | 'gallery' | 'contacts'
  | 'profile' | 'showcase' | 'story';

/** label — своё название блока в панели, nav — пункт меню в шапке сайта (пусто = не показывать). */
export type Block = { id: string; type: BlockType; hidden?: boolean; label?: string; nav?: string; data: BlockData };
export type Page = { version: number; blocks: Block[] };
export const PAGE_VERSION = 10;

export const uid = (prefix = 'b') => prefix + Math.random().toString(36).slice(2, 9);

export const str = (d: BlockData | ItemData, key: string): string => { const v = d[key]; return typeof v === 'string' ? v : ''; };
export const bool = (d: BlockData | ItemData, key: string): boolean => d[key] === true;
export const list = (d: BlockData, key = 'items'): ItemData[] => { const v = d[key]; return Array.isArray(v) ? v : []; };

/** Глубокая копия блока с новыми id (для дублирования и заготовок). */
export function cloneBlock(block: Block, keepId = false): Block {
  const data: BlockData = {};
  for (const [k, v] of Object.entries(block.data)) data[k] = Array.isArray(v) ? v.map(it => ({ ...it, id: uid('i') })) : v;
  return { ...block, id: keepId ? block.id : uid(), data };
}

/** Делает из простых объектов элементы с id. */
export const items = (rows: Omit<ItemData, 'id'>[]): ItemData[] => rows.map(r => ({ ...r, id: uid('i') }));

/** Распознаёт ссылку на видео: YouTube / RuTube / VK Видео / прямой файл. */
export function videoEmbed(url: string): { type: 'iframe' | 'video'; src: string; source: string } | null {
  const u = url.trim(); if (!u) return null;
  const yt = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { type: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}?rel=0`, source: 'YouTube' };
  const rt = u.match(/rutube\.ru\/(?:video|play\/embed|shorts)\/([\w]+)/);
  if (rt) return { type: 'iframe', src: `https://rutube.ru/play/embed/${rt[1]}`, source: 'RuTube' };
  const vk = u.match(/(?:vk\.com|vkvideo\.ru|vk\.ru).*?video(-?\d+)_(\d+)/);
  if (vk) return { type: 'iframe', src: `https://vk.com/video_ext.php?oid=${vk[1]}&id=${vk[2]}&hd=2`, source: 'VK Видео' };
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u)) return { type: 'video', src: asset(u), source: u.startsWith('/') ? 'файл сайта' : 'загруженный файл' };
  if (/^https:\/\//.test(u)) return { type: 'iframe', src: u, source: 'встраиваемая ссылка' };
  return null;
}

/** Ссылка на доску Miro → live-embed в режиме просмотра. */
export function miroEmbed(url: string): string | null {
  const m = url.trim().match(/miro\.com\/app\/(?:board|live-embed)\/([^/?#]+)/);
  return m ? `https://miro.com/app/live-embed/${m[1]}/?embedMode=view_only_without_ui` : null;
}

/** Ссылка на пост Telegram → "channel/123" для виджета. Закрытые каналы (t.me/c/…) не поддерживаются. */
export function tgPostId(url: string): string | null {
  const m = url.trim().match(/(?:t\.me|telegram\.me)\/(?:s\/)?([A-Za-z0-9_]{4,})\/(\d+)/);
  return m && m[1] !== 'c' ? `${m[1]}/${m[2]}` : null;
}

/* ---------- Пути с учётом base (GitHub Pages: /имя-репозитория/) ---------- */
export const BASE: string = import.meta.env.BASE_URL || '/';
/** '/oleg-hero.jpg' → '/orane/oleg-hero.jpg' на GitHub Pages; внешние ссылки не трогает. */
export const asset = (src: string): string =>
  src && src.startsWith('/') && !src.startsWith('//') ? BASE + src.slice(1) : mediaUrl(src || '');
/** Открыта ли админка (/admin или /<репозиторий>/admin). */
export const isAdminPath = (): boolean => {
  const p = location.pathname;
  const rest = p.startsWith(BASE) ? p.slice(BASE.length) : p.replace(/^\/+/, '');
  return rest === 'admin' || rest.startsWith('admin/');
};

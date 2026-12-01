import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, ChevronDown, Instagram, Link2, Mail, Menu, Play, Send, X, Youtube } from 'lucide-react';
import { Block, BlockData, ItemData, Page, bool, list, miroEmbed, str, tgPostId, videoEmbed, asset, BASE } from '../cms/types';

/* ---------- текстовые помощники ---------- */

/** Строки через \n, слова в *звёздочках* — курсивом (<em>). */
export function rich(text: string): React.ReactNode {
  return text.split('\n').map((line, i) => (
    <React.Fragment key={i}>
      {i > 0 && <br />}
      {line.split(/(\*[^*]+\*)/g).map((part, j) => part.startsWith('*') && part.endsWith('*') && part.length > 2 ? <em key={j}>{part.slice(1, -1)}</em> : part)}
    </React.Fragment>
  ));
}
const paragraphs = (text: string) => text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{rich(p)}</p>);
const firstLineOf = (t: string) => t.replace(/\*/g, '').replace(/\n/g, ' ');
const shown = (arr: ItemData[]) => arr.filter(i => !i.hidden);
const isExternal = (href: string) => /^https?:\/\//.test(href);
function Btn({ text, href, light }: { text: string; href: string; light?: boolean }) {
  if (!text) return null;
  const ext = isExternal(href);
  return <a className={`button${light ? ' light' : ''}`} href={href || '#'} {...(ext ? { target: '_blank', rel: 'noreferrer' } : {})}>{text}<ArrowUpRight size={18} /></a>;
}

function Reveal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const [show, setShow] = useState(false); const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && setShow(true), { threshold: .12 }); if (ref.current) o.observe(ref.current); return () => o.disconnect(); }, []);
  return <div ref={ref} className={`reveal ${show ? 'is-visible' : ''} ${className}`}>{children}</div>;
}

function Intro({ d }: { d: BlockData }) {
  const t = str(d, 'title'), p = str(d, 'text'), e = str(d, 'eyebrow');
  if (!t && !p) return null;
  return <div className="section-intro"><div>{e && <p className="eyebrow">{e}</p>}<h2>{rich(t)}</h2></div>{p && <p>{p}</p>}</div>;
}

function Placeholder({ title, text }: { title: string; text: string }) {
  return <div className="bnm-placeholder"><b>{title}</b><span>{text}</span></div>;
}

/* ---------- блоки ---------- */

function Hero({ d }: { d: BlockData }) {
  return <section className="hero"><div className="hero-copy"><p className="eyebrow">{str(d, 'eyebrow')}</p><h1>{rich(str(d, 'title'))}</h1><p className="lead">{str(d, 'description')}</p><Btn text={str(d, 'cta')} href={str(d, 'ctaLink')} /></div>
    <div className="hero-visual">{str(d, 'image') && <img src={asset(str(d, 'image'))} alt="" />}<div className="scroll">SCROLL <ArrowDownRight size={18} /></div></div></section>;
}

function Marquee({ d }: { d: BlockData }) {
  const words = str(d, 'words').split(',').map(w => w.trim()).filter(Boolean);
  const phrase = <>{words.map((w, i) => <React.Fragment key={i}>{w.toUpperCase()} <i>·</i> </React.Fragment>)}</>;
  // Две одинаковые половины, каждая шире экрана: лента едет справа налево и бесшовно повторяется.
  const half = (k: string, hidden?: boolean) => <div className="mq-half" key={k} aria-hidden={hidden || undefined}>{Array.from({ length: 6 }, (_, i) => <span key={i}>{phrase}</span>)}</div>;
  const chars = words.join(' · ').length + 3;
  return <div className="marquee"><div className="mq-track" style={{ animationDuration: `${Math.max(20, chars * 6 * 0.1)}s` }}>{half('a')}{half('b', true)}</div></div>;
}

function About({ d }: { d: BlockData }) {
  const left = str(d, 'imageSide') === 'left';
  return <section className="section about"><div className={`about-grid${left ? ' cms-flip' : ''}`}>
    <Reveal><h2>{rich(str(d, 'title'))}</h2><div className="body-copy">{paragraphs(str(d, 'text'))}</div>{str(d, 'linkText') && <a className="text-link" href={str(d, 'linkHref') || '#'}>{str(d, 'linkText')} <ArrowUpRight size={16} /></a>}</Reveal>
    {str(d, 'image') && <Reveal className="about-image"><img src={asset(str(d, 'image'))} alt="" /></Reveal>}
  </div></section>;
}

function Timeline({ d }: { d: BlockData }) {
  return <section className="section dark-section"><Intro d={d} /><div className="timeline">{shown(list(d)).map((x, i) => <Reveal key={x.id} className="timeline-row"><span className="timeline-no">{String(i + 1).padStart(2, '0')}</span><span className="timeline-date">{str(x, 'meta')}</span><div><h3>{str(x, 'title')}</h3><p>{str(x, 'text')}</p></div></Reveal>)}</div></section>;
}

function Stats({ d }: { d: BlockData }) {
  return <section className="section stats"><div className="stats-grid">{shown(list(d)).map(x => <Reveal key={x.id} className="stat"><strong>{str(x, 'value')}</strong><h3>{str(x, 'label')}</h3>{str(x, 'text') && <p>{str(x, 'text')}</p>}</Reveal>)}</div></section>;
}

function Video({ url }: { url: string }) {
  const e = videoEmbed(url);
  if (!e) return <Placeholder title="Видео" text="Скоро здесь появится видео" />;
  if (e.type === 'video') return <video src={e.src} controls playsInline preload="metadata" />;
  return <iframe src={e.src} title="Видео" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen loading="lazy" />;
}
function Miro({ url }: { url: string }) {
  const src = miroEmbed(url);
  if (!src) return <Placeholder title="Карта системы" text="Скоро здесь появится доска Miro" />;
  return <iframe src={src} title="Доска Miro" allow="fullscreen; clipboard-read; clipboard-write" allowFullScreen loading="lazy" />;
}
function Media({ d }: { d: BlockData }) {
  const parts: [string, React.ReactNode, string][] = [];
  if (bool(d, 'showVideo')) parts.push(['Видео', <Video url={str(d, 'videoUrl')} />, '']);
  if (bool(d, 'showMiro')) parts.push(['Карта системы · Miro', <Miro url={str(d, 'miroUrl')} />, ' miro']);
  const cover = str(d, 'cover');
  const intro = cover
    ? <div className="bnm-hero"><Reveal>{str(d, 'eyebrow') && <p className="eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2>{str(d, 'text') && <p className="bnm-hero-text">{str(d, 'text')}</p>}</Reveal>
        <Reveal className="bnm-cover"><img src={asset(cover)} alt={firstLineOf(str(d, 'title'))} loading="lazy" /></Reveal></div>
    : <Intro d={d} />;
  return <section className="section bnm-section">{intro}
    <div className="bnm-media">{parts.map(([label, node, cls], i) => <Reveal key={label}>{parts.length > 1 && <div className="bnm-block-head"><span>0{i + 1}</span><span>{label}</span></div>}<div className={`bnm-frame${cls}`}>{node}</div></Reveal>)}</div>
    {str(d, 'cta') && <div className="bnm-cta"><Btn text={str(d, 'cta')} href={str(d, 'ctaLink')} /></div>}
  </section>;
}



/* ---------- анимации ---------- */

/** Число плавно «набегает», когда попадает в экран: «5.1 млн ₽» → 0 … 5.1 млн ₽. */
function CountUp({ value }: { value: string }) {
  const m = value.match(/^(\D*)(\d+(?:[.,]\d+)?)(.*)$/);
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(m ? m[1] + '0' + m[3] : value);
  useEffect(() => {
    if (!m || !ref.current) { setShown(value); return; }
    const raw = m[2].replace(',', '.'), target = parseFloat(raw), dec = (raw.split('.')[1] || '').length, sep = m[2].includes(',') ? ',' : '.';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setShown(value); return; }
    let raf = 0;
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; o.disconnect();
      const t0 = performance.now(), dur = 1400;
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / dur), v = target * (1 - Math.pow(1 - k, 3));
        setShown(m[1] + (k < 1 ? v.toFixed(dec).replace('.', sep) : m[2]) + m[3]);
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: .4 });
    o.observe(ref.current);
    return () => { o.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return <strong ref={ref}>{shown}</strong>;
}

/** Полоска прогресса прокрутки, параллакс фото (data-parallax) и подсветка карточек (.glow) за курсором. */
function useSiteMotion() {
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.scroll-progress');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const update = () => {
      raf = 0;
      const h = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
      if (reduce) return;
      document.querySelectorAll<HTMLElement>('[data-parallax]').forEach(el => {
        const r = el.parentElement!.getBoundingClientRect();
        if (r.bottom < -100 || r.top > innerHeight + 100) return;
        const k = parseFloat(el.dataset.parallax || '0.12');
        const off = (r.top + r.height / 2 - innerHeight / 2) * -k;
        el.style.transform = `translate3d(0,${off.toFixed(1)}px,0) scale(1.14)`;
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const onMove = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest?.('.glow') as HTMLElement | null; if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`); card.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    update();
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); addEventListener('pointermove', onMove, { passive: true });
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);
}

/* ---------- Что такое БНМ ---------- */

function Story({ d }: { d: BlockData }) {
  const lines = (k: string) => str(d, k).split('\n').map(x => x.trim()).filter(Boolean);
  const pillars = shown(list(d));
  const list2 = lines('prodList');
  return <section className="section st">
    <Reveal className="step-head">{str(d, 'eyebrow') && <p className="step-eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2></Reveal>

    <div className="st-intro">
      {str(d, 'image') && <Reveal className="st-photo"><div className="st-photo-in"><img data-parallax="0.08" src={asset(str(d, 'image'))} alt="" loading="lazy" /></div>{str(d, 'caption') && <span>{str(d, 'caption')}</span>}</Reveal>}
      <div className="st-copy">
        <Reveal className="st-text stg">{lines('text').map((p, i) => <p key={i} style={{ '--i': i } as React.CSSProperties}>{rich(p)}</p>)}</Reveal>
        {str(d, 'highlight') && <Reveal className="st-highlight"><p>{rich(str(d, 'highlight'))}</p></Reveal>}
      </div>
    </div>

    {pillars.length > 0 && <>
      {str(d, 'pillarsTitle') && <Reveal className="st-sub"><span>{str(d, 'pillarsTitle')}</span></Reveal>}
      <div className="st-pillars">
        {pillars.map((x, i) => <Reveal key={x.id} className={`st-pillar glow${i % 2 ? ' flip' : ''}`}>
          <div className="st-pillar-media">{str(x, 'image') ? <img data-parallax="0.1" src={asset(str(x, 'image'))} alt={str(x, 'title')} loading="lazy" /> : <div className="st-pillar-empty">{str(x, 'icon')}</div>}</div>
          <div className="st-pillar-copy">
            <span className="st-no">{String(i + 1).padStart(2, '0')}</span>
            <h3><i>{str(x, 'icon')}</i>{str(x, 'title')}</h3>
            <p>{str(x, 'text')}</p>
          </div>
        </Reveal>)}
      </div>
    </>}

    {str(d, 'moreText') && <Reveal className="st-more">
      <a className="st-more-btn" href={str(d, 'moreLink') || '#'} target={isExternal(str(d, 'moreLink')) ? '_blank' : undefined} rel="noreferrer">
        <span className="st-more-copy"><b>{str(d, 'moreText')}</b>{str(d, 'moreNote') && <small>{str(d, 'moreNote')}</small>}</span>
        <span className="st-more-ico"><ArrowUpRight size={26} /></span>
      </a>
    </Reveal>}

    {str(d, 'prodTitle') && (d as Record<string, unknown>).showProd !== false && <Reveal className="st-prod glow">
      <div className="st-prod-head">
        {str(d, 'prodEyebrow') && <p className="st-prod-eyebrow">{str(d, 'prodEyebrow')}</p>}
        <h3>{rich(str(d, 'prodTitle'))}</h3>
        {str(d, 'prodLead') && <p className="st-prod-lead">{str(d, 'prodLead')}</p>}
        {str(d, 'prodText') && <p className="st-prod-text">{str(d, 'prodText')}</p>}
        <Btn text={str(d, 'cta')} href={str(d, 'ctaLink')} />
      </div>
      <div className="st-prod-body">
        {str(d, 'prodImage') && <img className="st-prod-img" src={asset(str(d, 'prodImage'))} alt="" loading="lazy" />}
        {list2.length > 0 && <div className="st-prod-list">
          {str(d, 'prodListTitle') && <b>{str(d, 'prodListTitle')}</b>}
          <ul className="stg">{list2.map((t, i) => <li key={i} style={{ '--i': i } as React.CSSProperties}><span><Check size={14} /></span>{t}</li>)}</ul>
        </div>}
      </div>
    </Reveal>}
  </section>;
}

/* ---------- «Кто я» ---------- */

function daysUntil(date: string): number | null {
  const m = date.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return null;
  const target = new Date(+m[1], +m[2] - 1, +m[3]).getTime();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((target - today.getTime()) / 86400000));
}
const dayWord = (n: number) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'день' : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? 'дня' : 'дней'; };

function pathSteps(text: string) {
  return text.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
    const p = l.split('|').map(x => x.trim());
    return p.length >= 3 ? { meta: p[0], title: p[1], text: p.slice(2).join(' | ') } : p.length === 2 ? { meta: p[0], title: '', text: p[1] } : { meta: '', title: '', text: p[0] };
  });
}

const SOCIALS: [string, string, React.ReactNode][] = [['telegram', 'Telegram', <Send size={16} />], ['instagram', 'Instagram', <Instagram size={16} />], ['youtube', 'YouTube', <Youtube size={16} />], ['vk', 'ВКонтакте', <Link2 size={16} />]];

function Profile({ d }: { d: BlockData }) {
  const days = daysUntil(str(d, 'dembelDate'));
  const steps = pathSteps(str(d, 'path'));
  const socials = SOCIALS.filter(([k]) => str(d, k));
  const stats = shown(list(d));
  return <section className="section pf">
    {str(d, 'title') && <Reveal className="step-head"><h2>{rich(str(d, 'title'))}</h2></Reveal>}
    <div className="pf-grid">
      <div className="pf-col">
        <Reveal className="pf-card pf-id glow">
          {str(d, 'name') && <h3 className="pf-name">{str(d, 'name')}</h3>}
          {str(d, 'role') && <p className="pf-role"><b>Деятельность:</b> {str(d, 'role')}</p>}
          {(stats.length > 0 || days !== null) && <div className="pf-stats">
            {stats.map(x => <div key={x.id} className="pf-stat"><CountUp value={str(x, 'value')} /><span>{str(x, 'label')}</span></div>)}
            {days !== null && <div className="pf-stat pf-dembel"><CountUp value={String(days)} /><span>{dayWord(days)} {str(d, 'dembelLabel') || 'до дембеля'}</span></div>}
          </div>}
        </Reveal>
        {str(d, 'text') && <Reveal className="pf-card pf-story">{paragraphs(str(d, 'text'))}</Reveal>}
        {steps.length > 0 && <Reveal className="pf-card pf-path">
          <p className="pf-kicker">{str(d, 'pathTitle') || 'Мой путь'}</p>
          <ol>{steps.map((st, i) => <li key={i}>{st.meta && <span className="pf-meta">{st.meta}</span>}{st.title && <b>{st.title}</b>}{st.text && <p>{st.text}</p>}</li>)}</ol>
        </Reveal>}
        {socials.length > 0 && <Reveal className="pf-socials">{socials.map(([k, name, icon]) => <a key={k} href={social(k, str(d, k))} target="_blank" rel="noreferrer">{icon}{name}<ArrowUpRight size={14} /></a>)}</Reveal>}
      </div>
      <div className="pf-media">
        {str(d, 'image') ? <Reveal className="pf-photo"><img data-parallax="0.06" src={asset(str(d, 'image'))} alt={str(d, 'name')} loading="lazy" /></Reveal> : <div className="pf-photo"><Placeholder title="Фото" text="Добавь фото в панели" /></div>}
        {str(d, 'proof') && <Reveal className="pf-proof"><img src={asset(str(d, 'proof'))} alt={str(d, 'proofCaption') || 'Результаты'} loading="lazy" />{str(d, 'proofCaption') && <span>{str(d, 'proofCaption')}</span>}</Reveal>}
      </div>
    </div>
  </section>;
}

/* ---------- Видео БНМ ---------- */

function FilePlayer({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const start = () => { setStarted(true); void ref.current?.play().catch(() => undefined); };
  return <>
    <video ref={ref} src={src} poster={poster || undefined} controls={started} playsInline preload="metadata" onPlay={() => setStarted(true)} />
    {!started && <button className="sc-play" onClick={start} aria-label="Смотреть видео"><span><Play size={30} /></span></button>}
  </>;
}

function Showcase({ d }: { d: BlockData }) {
  const e = videoEmbed(str(d, 'video'));
  const poster = str(d, 'poster') ? asset(str(d, 'poster')) : '';
  return <section className="section sc">
    <Reveal className="step-head">{str(d, 'eyebrow') && <p className="step-eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2></Reveal>
    <Reveal className="sc-frame">
      {!e ? (poster ? <><img className="sc-poster" src={poster} alt="" /><Placeholder title="Видео" text="Скоро здесь появится видео" /></> : <Placeholder title="Видео" text="Скоро здесь появится видео" />)
        : e.type === 'video' ? <FilePlayer src={e.src} poster={poster} />
        : <iframe src={e.src} title="Видео" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen loading="lazy" />}
    </Reveal>
    <Reveal className="sc-info">
      {str(d, 'logo') && <img className="sc-logo" src={asset(str(d, 'logo'))} alt={str(d, 'name')} loading="lazy" />}
      <div className="sc-copy">{str(d, 'name') && <h3>{str(d, 'name')}</h3>}{str(d, 'text') && <p>{str(d, 'text')}</p>}
        <div className="sc-actions"><Btn text={str(d, 'cta')} href={str(d, 'ctaLink')} />{str(d, 'cta2') && <a className="sc-ghost" href={str(d, 'cta2Link') || '#'}>{str(d, 'cta2')} <ArrowDownRight size={16} /></a>}</div>
      </div>
    </Reveal>
  </section>;
}

/** Официальный виджет Telegram: пост целиком — текст, фото, альбомы, видео. */
function TelegramPost({ post }: { post: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current; if (!box) return;
    box.innerHTML = '';
    const s = document.createElement('script');
    s.async = true; s.src = 'https://telegram.org/js/telegram-widget.js?22';
    s.setAttribute('data-telegram-post', post); s.setAttribute('data-width', '100%');
    s.setAttribute('data-dark', '1'); s.setAttribute('data-color', 'C9A456'); s.setAttribute('data-dark-color', 'C9A456');
    box.appendChild(s);
    return () => { box.innerHTML = ''; };
  }, [post]);
  return <div className="tg-post" ref={ref}><a className="tg-post-fallback" href={`https://t.me/${post}`} target="_blank" rel="noreferrer">Открыть отзыв в Telegram ↗</a></div>;
}

/** Текст с ссылками: [текст](https://…) и голые https://… становятся кликабельными. */
function linkify(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = []; const re = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|(https?:\/\/[^\s)]+)/g;
  let last = 0, m: RegExpExecArray | null, k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const href = m[2] || m[3]; const label = m[1] || m[3].replace(/^https?:\/\/(www\.)?/, '');
    out.push(<a key={k++} href={href} target="_blank" rel="noreferrer">{label}</a>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
const SHOT_KEYS = ['image', 'image2', 'image3', 'image4', 'image5', 'image6', 'image7', 'image8'];

function Shot({ src, i, onZoom }: { src: string; i: number; onZoom: (src: string) => void }) {
  return <button className="rv-shot" onClick={() => onZoom(asset(src))} aria-label="Открыть скрин"><img src={asset(src)} alt={`Скрин результата ${i + 1}`} loading="lazy" /></button>;
}

function ReviewCard({ x, onZoom }: { x: ItemData; onZoom: (src: string) => void }) {
  const [open, setOpen] = useState(false);
  const stats = str(x, 'stats').split('\n').map(l => l.split('|').map(t => t.trim())).filter(p => p[0]);
  let shots = SHOT_KEYS.map(k => str(x, k)).filter(Boolean);
  // «Первый скрин под текстом»: освобождает правую колонку под высокий скрин (например, TikTok).
  const left = bool(x, 'shotLeft') && shots.length > 1 ? shots[0] : '';
  if (left) shots = shots.slice(1);
  // Много скринов: справа — главный, остальные — лентой во всю ширину карточки.
  const many = shots.length >= 4;
  const side = many ? shots.slice(0, 1) : shots;
  const strip = many ? shots.slice(1) : [];
  const text = str(x, 'text');
  const long = text.length > 420;
  const initials = str(x, 'name').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || '★';
  return <Reveal className={`rv glow${shots.length ? '' : ' no-shots'}${many ? ' is-many' : ''}`}>
    <div className="rv-main">
      <div className="rv-head">
        {str(x, 'avatar') ? <img className="rv-ava" src={asset(str(x, 'avatar'))} alt="" loading="lazy" /> : <span className="rv-ava rv-ava-empty">{initials}</span>}
        <div><b>{str(x, 'name')}</b>{str(x, 'niche') && <small>{str(x, 'niche')}</small>}</div>
        {str(x, 'date') && <span className="rv-date">{str(x, 'date')}</span>}
      </div>
      {str(x, 'result') && <h3 className="rv-result">{str(x, 'result')}</h3>}
      {stats.length > 0 && <div className="rv-stats stg">{stats.map((p, i) => <div key={i} style={{ '--i': i } as React.CSSProperties}><strong>{p[0]}</strong>{p[1] && <span>{p[1]}</span>}</div>)}</div>}
      {str(x, 'quote') && <blockquote className="rv-quote">{str(x, 'quote')}</blockquote>}
      {text && <div className={`rv-text${open || !long ? ' open' : ''}`}>{text.split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p.split('\n').map((ln, j) => <React.Fragment key={j}>{j > 0 && <br />}{linkify(ln)}</React.Fragment>)}</p>)}</div>}
      {text && long && <button className="rv-more" onClick={() => setOpen(!open)}>{open ? 'Свернуть' : 'Читать полностью'} <ChevronDown size={16} style={{ transform: open ? 'rotate(180deg)' : 'none' }} /></button>}
      {left && <div className="rv-left-shot"><Shot src={left} i={0} onZoom={onZoom} /></div>}
    </div>
    {side.length > 0 && <div className={`rv-shots n${side.length}${many ? ' rv-hero' : ''}`}>{side.map((src, i) => <Shot key={i} src={src} i={i + (left ? 1 : 0)} onZoom={onZoom} />)}</div>}
    {strip.length > 0 && <div className="rv-strip">{strip.map((src, i) => <Shot key={i} src={src} i={i + 1} onZoom={onZoom} />)}</div>}
  </Reveal>;
}

function Testimonials({ d }: { d: BlockData }) {
  const all = shown(list(d)).filter(x => !str(x, 'tgPost'));
  const [zoom, setZoom] = useState<string | null>(null);
  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setZoom(null);
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [zoom]);
  return <section className={`section voices${str(d, 'align') === 'center' ? ' is-centered' : ''}`}>{str(d, 'align') === 'center' ? <Reveal className="step-head">{str(d, 'eyebrow') && <p className="step-eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2>{str(d, 'text') && <p className="step-sub">{str(d, 'text')}</p>}</Reveal> : <Intro d={d} />}
    {all.length > 0 ? <div className="rv-list">{all.map(x => <ReviewCard key={x.id} x={x} onZoom={setZoom} />)}</div>
      : <div className="rv-empty">Отзывы скоро появятся</div>}
    {zoom && <div className="rv-lightbox" onClick={() => setZoom(null)} role="dialog"><img src={zoom} alt="" /><button aria-label="Закрыть"><X size={22} /></button></div>}
  </section>;
}

function Faq({ d }: { d: BlockData }) {
  const [open, setOpen] = useState<string | null>(null);
  return <section className="section faq-section"><div className="faq-layout"><h2>{rich(str(d, 'title'))}</h2><div className="faq-list">{shown(list(d)).map(x => <div key={x.id} className={`faq-item${open === x.id ? ' active' : ''}`}>
    <button onClick={() => setOpen(open === x.id ? null : x.id)} aria-expanded={open === x.id}>{str(x, 'q')}<ChevronDown size={18} /></button>
    <div className="faq-answer"><p>{str(x, 'a')}</p></div>
  </div>)}</div></div></section>;
}

function Pricing({ d }: { d: BlockData }) {
  const cards = shown(list(d));
  const head = str(d, 'eyebrow') || str(d, 'title');
  return <section className="section pricing pr">
    {head && <Reveal className="step-head">{str(d, 'eyebrow') && <p className="step-eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2>{str(d, 'text') && <p className="step-sub">{str(d, 'text')}</p>}</Reveal>}
    <div className={`pr-grid n${cards.length}`}>{cards.map(x => {
      const feats = str(x, 'features').split('\n').map(t => t.trim()).filter(Boolean);
      const ext = (h: string) => isExternal(h) ? { target: '_blank', rel: 'noreferrer' } : {};
      return <Reveal key={x.id} className={`pr-card glow${bool(x, 'featured') ? ' featured' : ''}`}>
        {str(x, 'badge') && <span className="pr-badge">{str(x, 'badge')}</span>}
        <h3 className="pr-name">{str(x, 'name')}</h3>
        <div className="pr-price"><strong className={/\d/.test(str(x, 'price')) ? '' : 'is-text'}>{str(x, 'price')}</strong>{str(x, 'priceNote') && <span>{str(x, 'priceNote')}</span>}</div>
        {str(x, 'text') && <p className="pr-text">{str(x, 'text')}</p>}
        <div className="pr-actions">
          {str(x, 'cta') && <a className="button pr-main" href={str(x, 'link') || '#'} {...ext(str(x, 'link'))}>{str(x, 'cta')}</a>}
          {str(x, 'cta2') && <a className="sc-ghost pr-second" href={str(x, 'link2') || '#'} {...ext(str(x, 'link2'))}>{str(x, 'cta2')}</a>}
        </div>
        {feats.length > 0 && <>
          <div className="pr-div"><span>{str(x, 'featuresTitle') || 'Что входит'}</span></div>
          <ul className="pr-list stg">{feats.map((t, i) => <li key={i} style={{ '--i': i } as React.CSSProperties}><span><Check size={13} /></span>{t}</li>)}</ul>
        </>}
      </Reveal>;
    })}</div>
  </section>;
}

function ImageText({ d }: { d: BlockData }) {
  const left = str(d, 'imageSide') === 'left';
  const img = str(d, 'image') ? <img src={asset(str(d, 'image'))} alt="" /> : <Placeholder title="Фото" text="Добавь фото в панели" />;
  const copy = <div>{str(d, 'eyebrow') && <p className="eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2>{paragraphs(str(d, 'text'))}<Btn text={str(d, 'cta')} href={str(d, 'ctaLink')} /></div>;
  return <section className="section cases cms-image-text"><Reveal className={`case-feature${left ? '' : ' cms-flip'}`}>{left ? <>{img}{copy}</> : <>{copy}{img}</>}</Reveal></section>;
}

function TextBlock({ d }: { d: BlockData }) {
  return <section className={`section cms-text${str(d, 'align') === 'center' ? ' center' : ''}`}><Reveal>{str(d, 'eyebrow') && <p className="eyebrow">{str(d, 'eyebrow')}</p>}{str(d, 'title') && <h2>{rich(str(d, 'title'))}</h2>}<div className="cms-text-body">{paragraphs(str(d, 'text'))}</div></Reveal></section>;
}

function Cta({ d }: { d: BlockData }) {
  const tone = str(d, 'tone') || 'gold';
  return <section className={`cms-cta tone-${tone}`}><div>{str(d, 'eyebrow') && <p className="eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2>{str(d, 'text') && <p className="cms-cta-text">{str(d, 'text')}</p>}</div><Btn text={str(d, 'cta')} href={str(d, 'ctaLink')} light={tone !== 'gold'} /></section>;
}

function Gallery({ d }: { d: BlockData }) {
  return <section className="section cms-gallery"><Intro d={d} /><div className="cms-gallery-grid">{shown(list(d)).filter(x => str(x, 'image')).map(x => <Reveal key={x.id} className="cms-gallery-item"><img src={asset(str(x, 'image'))} alt={str(x, 'caption')} loading="lazy" />{str(x, 'caption') && <span>{str(x, 'caption')}</span>}</Reveal>)}</div></section>;
}

/** @username / ссылка → полноценный URL. */
function social(kind: string, raw: string): string {
  const v = raw.trim(); if (!v) return '';
  if (/^https?:\/\//.test(v)) return v;
  const h = v.replace(/^@/, '');
  if (/^(t\.me|instagram\.com|youtube\.com|vk\.com|youtu\.be)\//.test(h)) return 'https://' + h;
  if (kind === 'telegram') return `https://t.me/${h}`;
  if (kind === 'instagram') return `https://instagram.com/${h}`;
  if (kind === 'youtube') return `https://youtube.com/@${h}`;
  if (kind === 'vk') return `https://vk.com/${h}`;
  return v;
}
function Contacts({ d }: { d: BlockData }) {
  const email = str(d, 'email');
  const links: [string, string, React.ReactNode][] = [['telegram', 'Telegram', <Send size={17} />], ['instagram', 'Instagram', <Instagram size={17} />], ['youtube', 'YouTube', <Youtube size={17} />], ['vk', 'ВКонтакте', <Link2 size={17} />]];
  return <section className="contact-section"><div>{str(d, 'eyebrow') && <p className="eyebrow">{str(d, 'eyebrow')}</p>}<h2>{rich(str(d, 'title'))}</h2><p>{str(d, 'text')}</p>{email && <Btn text={str(d, 'button') || 'Написать письмо'} href={`mailto:${email}`} light />}</div>
    <div className="contact-links">
      {links.filter(([k]) => str(d, k)).map(([k, name, icon]) => <a key={k} href={social(k, str(d, k))} target="_blank" rel="noreferrer">{icon} {name} <span>{str(d, k)}</span></a>)}
      {email && <a href={`mailto:${email}`}><Mail size={17} /> Email <span>{email}</span></a>}
    </div></section>;
}

const RENDER: Record<Block['type'], (p: { d: BlockData }) => React.ReactElement> = {
  hero: Hero, marquee: Marquee, about: About, timeline: Timeline, stats: Stats, media: Media, testimonials: Testimonials,
  faq: Faq, pricing: Pricing, imageText: ImageText, text: TextBlock, cta: Cta, gallery: Gallery, contacts: Contacts,
  profile: Profile, showcase: Showcase, story: Story,
};

export function BlockView({ block }: { block: Block }) {
  const R = RENDER[block.type];
  return R ? <div id={block.id} className="cms-anchor" data-block={block.id}><R d={block.data} /></div> : null;
}

/* ---------- страница ---------- */

export function Site({ page }: { page: Page }) {
  const [menu, setMenu] = useState(false);
  const blocks = page.blocks.filter(b => !b.hidden);
  const nav = blocks.filter(b => b.nav?.trim());
  const contacts = blocks.find(b => b.type === 'contacts');
  useSiteMotion();

  // Предпросмотр в админке: прокрутка к выбранному блоку.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'orane-scroll') return;
      const el = document.getElementById(e.data.id); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY, behavior: 'smooth' }); // не scrollIntoView: он прокручивает и родительскую страницу
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  return <div>
    <div className="scroll-progress" aria-hidden />
    <header><a className="logo" href="#">ORANE<span>©</span></a>
      <nav className={menu ? 'open' : ''}>{nav.map(b => <a key={b.id} href={`#${b.id}`} onClick={() => setMenu(false)}>{b.nav}</a>)}
        {contacts && <a className="nav-cta" href={`#${contacts.id}`} onClick={() => setMenu(false)}>Связаться <ArrowUpRight size={16} /></a>}</nav>
      <button className="menu" onClick={() => setMenu(!menu)} aria-label="Меню">{menu ? <X /> : <Menu />}</button></header>
    <main>{blocks.map(b => <BlockView key={b.id} block={b} />)}</main>
    <footer><a className="logo" href="#">ORANE<span>©</span></a><span>© {new Date().getFullYear()} ORANE / Олег</span><a href={BASE + 'admin'}>CMS ↗</a></footer>
  </div>;
}

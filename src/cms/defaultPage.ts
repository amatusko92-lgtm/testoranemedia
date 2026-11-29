import { Block, ItemData, Page, items } from './types';

/** Стартовая страница — текущий контент сайта, разложенный по блокам. */
export function defaultPage(): Page {
  const blocks: Block[] = [
    { id: 'top', type: 'hero', data: { eyebrow: 'КОНТЕНТ-КРЕАТОР & МЕДИА', title: 'Строю свободную\nжизнь с нуля', description: 'БНМ — система для тех, кто хочет большего от своей жизни.', cta: 'Связаться', ctaLink: '#contacts', image: '/oleg-hero.jpg' } },
    { id: 'marquee', type: 'marquee', data: { words: 'Личный бренд, Медийность, Контент, Свобода, ORANE' } },
    { id: 'about', type: 'about', nav: 'Обо мне', data: { title: 'Я — *Олег Орейн*,\nмне 21 и я верю,\nчто всё возможно.', text: 'Заработал миллионы в интернете, но пока работаю грузчиком. Звучит как парадокс? Это моя реальность.\n\n24 апреля 2027 — дембель. А пока я строю свободную жизнь, личный бренд и медиа. Каждый день — шаг к тому, чтобы никогда не зависеть от чужих решений.\n\nЗдесь мой лайфстайл, мышление, деньги и закулисье всего пути. Без фейков, без инфоцыганства — только реальный путь от нуля.', linkText: 'Познакомиться ближе', linkHref: '#contacts', imageSide: 'right', image: '/oleg-pool.jpg' } },
    { id: 'path', type: 'timeline', nav: 'Путь', data: { title: 'От грузчика\n*до миллионов.*', text: 'Путь, который можно увидеть по шагам — от нулевой точки до полной свободы.', items: items([
      { meta: 'НАЧАЛО', title: 'Нулевая точка', text: 'Обычный парень из Челябинска. Ни связей, ни стартового капитала, ни понимания как работает интернет-бизнес. Только желание жить по-другому.' },
      { meta: 'ПЕРВЫЕ ШАГИ', title: 'Погружение в контент', text: 'Начал снимать, монтировать, разбираться в алгоритмах. Первые ролики — кринж. Но каждый следующий был лучше. Ночами учился тому, что не преподают ни в одном университете.' },
      { meta: 'ПРОРЫВ', title: '5.1 млн ₽ с блога', text: 'Нащупал формулу: личный бренд + правильная подача + монетизация аудитории. Деньги начали приходить — не разово, а системно. Блог стал полноценным бизнесом.' },
      { meta: 'СЕЙЧАС', title: 'Строю медиа-империю', text: 'Рабочие будни: днём грузчик, вечером — за ПК делаю то, что приносит в 10 раз больше. 93 смены до дембеля. Каждый день — инвестиция в будущее.' },
      { meta: '24.04.2027', title: 'Дембель → Полная свобода', text: 'Цель — к моменту выхода иметь такой фундамент, чтобы больше никогда не работать на кого-то. Личный бренд, медиа, команда и абсолютная свобода выбора.' },
    ]) } },
    { id: 'stats', type: 'stats', nav: 'Цифры', data: { items: items([
      { value: '5.1 млн ₽', label: 'Заработано с блога', text: '' },
      { value: '4 200+', label: 'Подписчиков в Telegram', text: '' },
      { value: '1 000+', label: 'Просмотров на пост', text: '' },
      { value: '21 год', label: 'Возраст', text: '' },
    ]) } },
    { id: 'bnm', type: 'media', label: 'Блог на миллион', nav: 'БНМ', data: { eyebrow: 'БНМ / СИСТЕМА', title: 'Блог\n*на миллион.*', text: 'Система, по которой я построил блог с нуля до 5.1 млн ₽. Посмотри видео и изучи карту системы — всё по шагам.', cover: '/bnm-cover.jpg', videoUrl: '', miroUrl: '', showVideo: true, showMiro: true, cta: 'Хочу в БНМ', ctaLink: '#contacts' } },
    { id: 'voices', type: 'testimonials', nav: 'Отзывы', data: { title: 'Отзывы\n*учеников.*', text: 'Реальные результаты — прямо из канала с отзывами.', channelUrl: 'https://t.me/oranereviews', channelCta: 'Все отзывы в Telegram', items: [] } },
    { id: 'contacts', type: 'contacts', nav: 'Контакты', data: { eyebrow: 'КОНТАКТЫ', title: 'Давай\nпоработаем\nвместе', text: 'Хочешь развить свои соцсети, построить личный бренд или начать зарабатывать на контенте? Напиши мне — обсудим.', button: 'Написать письмо', email: 'oraneyoutube@inbox.ru', telegram: '@oraneyt', instagram: '', youtube: '@Orane', vk: '' } },
  ];
  return { version: 5, blocks };
}

/** Перенос правок из старой версии CMS (orane-draft-v4), если они есть в браузере. */
export function migrateV4(old: Record<string, any>): Page {
  const page = defaultPage();
  const get = (id: string) => page.blocks.find(b => b.id === id)!;
  const conv = (arr: any[], map: (x: any) => Record<string, string>): ItemData[] =>
    (arr || []).map(x => ({ id: String(x.id), hidden: x.visible === false, ...map(x) }));
  try {
    if (old.hero) Object.assign(get('top').data, { eyebrow: old.hero.eyebrow, title: old.hero.title, description: old.hero.description, cta: old.hero.cta, image: old.hero.image });
    if (old.about) Object.assign(get('about').data, { title: String(old.about.title).replace('Олег Орейн', '*Олег Орейн*'), text: old.about.text, image: old.about.image });
    if (old.timeline) get('path').data.items = conv(old.timeline, x => ({ meta: x.meta || '', title: x.title, text: x.text }));
    if (old.stats) get('stats').data.items = conv(old.stats, x => ({ value: x.meta || '', label: x.title, text: x.text }));
    if (old.bnm) Object.assign(get('bnm').data, { eyebrow: old.bnm.eyebrow, text: old.bnm.text, videoUrl: old.bnm.videoUrl, miroUrl: old.bnm.miroUrl, cta: old.bnm.cta });
    if (old.testimonials) get('voices').data.items = conv(old.testimonials, x => ({ name: x.title, result: x.meta || '', text: x.text, image: x.image || '' }));
    if (old.contacts) Object.assign(get('contacts').data, { title: old.contacts.title, text: old.contacts.text, email: old.contacts.email, telegram: old.contacts.telegram, instagram: old.contacts.instagram });
  } catch { /* битые данные — остаёмся на стандартной странице */ }
  return page;
}

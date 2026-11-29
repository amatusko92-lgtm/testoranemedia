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

export const supabase = (SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : null) as ReturnType<typeof createClient>;

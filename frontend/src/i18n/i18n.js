// Kamus, pencari terjemahan & hook bahasa (dipakai bersama I18nProvider.jsx).
import { createContext, useContext } from 'react';
import DICT from './dictionary.js';
import DICT_ZH from './dictionary.zh.js';

/** Bahasa situs: id = Indonesia (teks asli halaman), en = English, zh = 中文 (Mandarin Sederhana). */
export const LANGS = ['id', 'en', 'zh'];
/** Nilai atribut <html lang> per bahasa. */
export const HTML_LANG = { id: 'id', en: 'en', zh: 'zh-CN' };
/** Locale tanggal (toLocaleDateString) per bahasa. */
export const DATE_LOCALE = { id: 'id-ID', en: 'en-GB', zh: 'zh-CN' };
export const isLang = (l) => LANGS.indexOf(l) >= 0;

export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const lowerIndex = (dict) => {
  const idx = {};
  Object.keys(dict).forEach((k) => { idx[k.toLowerCase()] = k; });
  return idx;
};
const DICTS = { en: DICT, zh: DICT_ZH };
const LOWER = { en: lowerIndex(DICT), zh: lowerIndex(DICT_ZH) };
export const strip = (s) => String(s).replace(/<[^>]+>/g, '');

/** Pola kalimat dinamis (berisi angka / nama produk) yang tidak bisa disimpan di kamus. */
const RULES = {
  en: (tr) => [
    [/^1 Item Terdaftar$/i, '1 Item Added'],
    [/^(\d+) Item Terdaftar$/i, '$1 Items Added'],
    [/^1 Item$/i, '1 Item'],
    [/^(\d+) Item$/i, '$1 Items'],
    [/^(\d+) Tabung$/i, '$1 Cylinders'],
    [/^(.+) \((.+)\) berhasil masuk ke daftar pesanan\.$/, (m, a, b) => tr(a) + ' (' + tr(b) + ') was added to your order list.'],
    [/^(.+) ditambahkan ke tabel pesanan\.$/, (m, a) => tr(a) + ' added to the order table.'],
  ],
  zh: (tr) => [
    [/^(\d+) Item Terdaftar$/i, '已添加 $1 项'],
    [/^(\d+) Item$/i, '$1 项'],
    [/^(\d+) Tabung$/i, '$1 瓶'],
    [/^(.+) \((.+)\) berhasil masuk ke daftar pesanan\.$/, (m, a, b) => tr(a) + '（' + tr(b) + '）已加入订单列表。'],
    [/^(.+) ditambahkan ke tabel pesanan\.$/, (m, a) => tr(a) + ' 已添加到订单表。'],
  ],
};

/**
 * Buat fungsi pencari terjemahan untuk `lang` ('en' | 'zh'; 'id' tidak perlu terjemahan -> selalu null).
 * `extra` = terjemahan English dari admin (CMS), `extraZh` = terjemahan 中文 dari admin.
 * Mode en: English admin, lalu kamus. Mode zh: 中文 admin, lalu kamus 中文, lalu English admin
 * (lebih terbaca daripada Indonesia).
 */
export function makeLookup(extra, lang = 'en', extraZh = {}) {
  const dict = DICTS[lang];
  if (!dict) return () => null;
  const base = (x) => {
    if (lang === 'en' && has(extra, x)) return extra[x];
    if (lang === 'zh' && has(extraZh, x)) return extraZh[x];
    if (has(dict, x)) return dict[x];
    if (has(extra, x)) return extra[x];
    return null;
  };
  const tr = (x) => { const v = base(x); return v === null ? x : strip(v); };
  const rules = RULES[lang](tr);
  return function lookup(n) {
    const v = base(n);
    if (v !== null) return v;
    for (const [re, rep] of rules) if (re.test(n)) return n.replace(re, rep);
    const key = LOWER[lang][n.toLowerCase()];
    if (key !== undefined) {
      const out = dict[key];
      return lang === 'en' && n === n.toUpperCase() && /[A-Za-z]/.test(n) && out.indexOf('<') === -1 ? out.toUpperCase() : out;
    }
    return null;
  };
}

const filled = (s) => (s != null && String(s).trim() ? String(s).trim() : '');

/**
 * Pilih teks konten dari admin (lowongan, portofolio, galeri) yang punya versi Indonesia (`id`),
 * English (`en`), dan 中文 (`zh`). Mode en: English admin, lalu kamus, lalu Indonesia.
 * Mode zh: 中文 admin, lalu kamus 中文 bila teks Indonesia-nya dikenal, lalu English, lalu Indonesia.
 */
export function pickLocalized(lang, lookup, id, en, zh) {
  const idText = id == null ? '' : String(id);
  const enText = filled(en);
  if (lang === 'id') return idText;
  if (lang === 'zh' && filled(zh)) return filled(zh);
  const dict = idText.trim() ? lookup(norm(idText)) : null;
  if (lang === 'en') return enText || (dict != null ? strip(dict) : idText);
  return dict != null ? strip(dict) : enText || idText;
}

export const I18nCtx = createContext(null);
export const useI18n = () => useContext(I18nCtx);
export const useT = () => useContext(I18nCtx).t;
export const useLang = () => useContext(I18nCtx).lang;

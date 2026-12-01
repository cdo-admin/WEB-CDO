/*
 * Mesin tiga bahasa (ID / EN / 中文). Halaman ditulis dalam bahasa Indonesia; mode English dan 中文 mencari
 * terjemahan teks Indonesia di kamus (dictionary.js / dictionary.zh.js), sama seperti assets/js/i18n.js versi lama.
 * Pilihan bahasa disimpan di localStorage.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { HTML_LANG, I18nCtx, isLang, makeLookup, norm, pickLocalized, strip } from './i18n.js';


const STORE_KEY = 'candiLang';
const LEGACY_KEYS = ['candi_lang', 'candiOxygenLang', 'lang', 'language', 'preferredLanguage', 'site_lang'];
function saved() {
  try {
    let v = localStorage.getItem(STORE_KEY);
    for (let i = 0; !v && i < LEGACY_KEYS.length; i++) v = localStorage.getItem(LEGACY_KEYS[i]);
    return isLang(v) ? v : 'id';
  } catch { return 'id'; }
}

export function I18nProvider({ children, forceLang }) {
  const [lang, setLangState] = useState(() => forceLang || saved());
  const [extra, setExtra] = useState({ en: {}, zh: {} });
  const effective = forceLang || lang;
  const lookup = useMemo(() => makeLookup(extra.en, effective, extra.zh), [extra, effective]);

  const setLanguage = useCallback((l) => {
    const v = isLang(l) ? l : 'id';
    setLangState(v);
    try { localStorage.setItem(STORE_KEY, v); } catch { /* ignore */ }
  }, []);

  /** Terjemahkan teks biasa (tanpa HTML). Bahasa Indonesia: teks apa adanya. */
  const t = useCallback((s) => {
    if (s == null) return s;
    if (effective === 'id') return s;
    const v = lookup(norm(s));
    return v === null ? s : strip(v);
  }, [effective, lookup]);

  /** Seperti t(), tetapi mengembalikan HTML bila terjemahan berisi tag (<em> dsb), atau null. */
  const tHtml = useCallback((s) => (effective === 'id' ? null : lookup(norm(s))), [effective, lookup]);

  /** Teks konten admin yang punya versi Indonesia + English + 中文 (lihat pickLocalized). */
  const pick = useCallback((id, en, zh) => pickLocalized(effective, lookup, id, en, zh), [effective, lookup]);

  /** Daftarkan terjemahan dari admin: { teks Indonesia: terjemahan } untuk bahasa `to` ('en' | 'zh'). */
  const registerExtra = useCallback((map, to = 'en') => {
    setExtra((prev) => {
      let changed = false;
      const next = { ...prev[to] };
      for (const [k, v] of Object.entries(map)) {
        const nk = norm(k), nv = v == null ? '' : String(v).trim();
        if (nk && nv && next[nk] !== nv) { next[nk] = nv; changed = true; }
      }
      return changed ? { ...prev, [to]: next } : prev;
    });
  }, []);

  useEffect(() => { document.documentElement.setAttribute('lang', HTML_LANG[effective] || effective); }, [effective]);

  const value = useMemo(() => ({ lang: effective, setLanguage, t, tHtml, pick, lookup, registerExtra }), [effective, setLanguage, t, tHtml, pick, lookup, registerExtra]);
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>;
}

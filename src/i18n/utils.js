import { languages, defaultLang } from '../i18n/config.js';
import { en } from '../i18n/en.js';
import { de } from '../i18n/de.js';
import { fr } from '../i18n/fr.js';
import { es } from '../i18n/es.js';
import { it } from '../i18n/it.js';
import { pl } from '../i18n/pl.js';
import { ro } from '../i18n/ro.js';
import { nl } from '../i18n/nl.js';
import { pt } from '../i18n/pt.js';
import { ar } from '../i18n/ar.js';

const translations = { en, de, fr, es, it, pl, ro, nl, pt, ar };

// Deep-merge helpers: every language inherits missing keys from English.
// This prevents empty strings / undefined labels when a translation is not
// complete yet. Arrays are replaced wholesale (never merged index-wise).
function isPlainObject(v) {
  return v && typeof v === 'object' && !Array.isArray(v);
}

function mergeDeep(base, override) {
  if (!isPlainObject(base) || !isPlainObject(override)) {
    return override === undefined ? base : override;
  }
  const out = { ...base };
  for (const key of Object.keys(override)) {
    out[key] = mergeDeep(base[key], override[key]);
  }
  return out;
}

export async function getStaticPaths() {
  const langCodes = Object.keys(languages);
  return langCodes.map(code => ({
    params: { lang: code },
  }));
}

export function getLangFromUrl(url) {
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'wwfp-website' && parts[1]) {
    const lang = parts[1];
    if (languages[lang]) return lang;
  }
  return defaultLang;
}

export function getTranslations(lang) {
  const selected = translations[lang] || translations[defaultLang];
  if (selected === translations.en) return translations.en;
  return mergeDeep(translations.en, selected);
}
// @vitest-environment node
// Token warna teks harus lolos WCAG 2.2 AA (1.4.3): 4.5:1 untuk teks normal, termasuk label kecil
// berhuruf kapital (eyebrow) & tombol putih-di-atas-aksen yang memakai sky-600 di seluruh situs.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import resolveConfig from 'tailwindcss/resolveConfig.js';
import config from '../../tailwind.config.js';
import { PF_BADGE, PF_TXT } from '../components/portfolioColors.js';

const { colors } = resolveConfig(config).theme;

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

describe('kontras token warna', () => {
  it.each([
    ['sky-600 di atas putih', colors.sky[600], '#ffffff'],
    ['sky-600 di atas slate-50', colors.sky[600], colors.slate[50]],
    ['sky-600 di atas sky-50 (banner info)', colors.sky[600], colors.sky[50]],
    ['oxygen-600 di atas putih', colors.oxygen[600], '#ffffff'],
    ['slate-500 (teks bantuan) di atas putih', colors.slate[500], '#ffffff'],
    ['slate-400 (footer) di atas navy-950', colors.slate[400], colors.navy[950]],
  ])('%s >= 4.5:1', (_, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(PF_TXT))('teks status portofolio "%s" di atas putih >= 4.5:1', (_, hex) => {
    expect(ratio(hex, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it.each(Object.entries(PF_BADGE))('teks putih di label foto portofolio "%s" >= 4.5:1', (_, hex) => {
    expect(ratio('#ffffff', hex)).toBeGreaterThanOrEqual(4.5);
  });

  it('CSS global tidak lagi memakai biru aksen lama (#0284c7, 4.1:1)', () => {
    const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8');
    expect(css.toLowerCase()).not.toContain('#0284c7');
  });
});

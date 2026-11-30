import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import ProductsPage from './ProductsPage.jsx';
import { renderSite } from '../test/renderSite.jsx';

describe('kartu produk di halaman Produk & Layanan', () => {
  // Regresi: foto produk (tabung, regulator, dll.) dipotong object-cover ke bingkai pendek,
  // sehingga keran/dasar tabung hilang (LPG terpotong ~70% di HP).
  it('foto setiap kartu produk ditampilkan utuh', () => {
    renderSite(<ProductsPage />, { route: '/products' });
    const cards = [...new Set(screen.getAllByRole('button', { name: /Spesifikasi/i })
      .map((b) => b.closest('.luxury-image-card')).filter(Boolean))];

    expect(cards.length).toBeGreaterThanOrEqual(21);
    for (const card of cards) {
      const img = card.querySelector('img');
      expect(img, card.querySelector('h3,h4')?.textContent).toHaveClass('object-contain');
      expect(img).not.toHaveClass('object-cover');
    }
  });
});

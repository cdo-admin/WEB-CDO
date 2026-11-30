import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import HomePage from './HomePage.jsx';
import { renderSite } from '../test/renderSite.jsx';

describe('Beranda', () => {
  // Sebelumnya ajakan utama (RFQ) hanya ada di header; pengunjung yang selesai membaca
  // Beranda tidak diberi langkah berikutnya selain kembali ke atas.
  it('hero langsung menawarkan Ajukan Penawaran', () => {
    renderSite(<HomePage />);
    const hero = document.getElementById('rolex-hero');
    expect(within(hero).getByRole('link', { name: /Ajukan Penawaran/i })).toHaveAttribute('href', '/quote');
  });

  it('ditutup dengan ajakan penawaran dan WhatsApp sebelum peta lokasi', () => {
    renderSite(<HomePage />);
    const cta = screen.getByRole('region', { name: /Butuh pasokan gas/i });

    expect(within(cta).getByRole('link', { name: /Ajukan Penawaran/i })).toHaveAttribute('href', '/quote');
    const wa = within(cta).getByRole('link', { name: /WhatsApp/i });
    expect(wa).toHaveAttribute('href', 'https://wa.me/628113739800');
    expect(wa).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('bagian Tentang punya label bagian seperti bagian lain', () => {
    renderSite(<HomePage />);
    const heading = screen.getByRole('heading', { name: /Membangun Reputasi/i });
    expect(heading.previousElementSibling).toHaveTextContent('Tentang Kami');
  });
});

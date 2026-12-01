import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DICT from './dictionary.js';
import DICT_ZH from './dictionary.zh.js';
import { makeLookup, pickLocalized } from './i18n.js';
import { SPEC_LABELS, PRODUCT_SPECS } from '../data/productSpecs.js';
import { SPEC_ZH } from '../data/productSpecs.zh.js';
import Header from '../components/Header.jsx';
import { renderSite } from '../test/renderSite.jsx';
import { mockApi } from '../test/mockApi.js';
import GalleryPage from '../pages/GalleryPage.jsx';
import AboutPage from '../pages/AboutPage.jsx';
import { useCart } from '../components/cartContext.js';

const tags = (s) => (String(s).match(/<\/?[a-z]+/g) || []).join();

describe('kamus 中文', () => {
  // Setiap teks yang punya terjemahan English juga harus punya terjemahan 中文,
  // supaya mode 中文 tidak menampilkan potongan bahasa Indonesia.
  it('mencakup semua kunci kamus English', () => {
    const missing = Object.keys(DICT).filter((k) => !(k in DICT_ZH));
    expect(missing).toEqual([]);
  });

  it('tidak berisi terjemahan kosong dan tag HTML-nya sama dengan versi English', () => {
    const bad = Object.keys(DICT).filter((k) => !String(DICT_ZH[k] || '').trim() || tags(DICT_ZH[k]) !== tags(DICT[k]));
    expect(bad).toEqual([]);
  });

  it('mencakup semua isi pop-up Spesifikasi produk', () => {
    const ids = new Set(Object.values(SPEC_LABELS).map((l) => l[0]));
    Object.values(PRODUCT_SPECS).forEach((d) => {
      (d.rows || []).forEach((r) => { if (r[1] !== r[2]) ids.add(r[1]); });
      (d.uses?.id || []).forEach((u) => ids.add(u));
      if (d.note) ids.add(d.note.id);
    });
    expect([...ids].filter((k) => !SPEC_ZH[k])).toEqual([]);
  });
});

describe('pencari terjemahan', () => {
  it('mode zh menerjemahkan teks dan pola kalimat dinamis', () => {
    const zh = makeLookup({}, 'zh');
    expect(zh('Beranda')).toBe('首页');
    expect(zh('BERANDA')).toBe('首页'); // huruf kapital tetap dikenali
    expect(zh('3 Item Terdaftar')).toBe('已添加 3 项');
    expect(zh('12 Tabung')).toBe('12 瓶');
  });

  it('mode en tetap seperti sebelumnya', () => {
    const en = makeLookup({ 'Teks Admin': 'Admin Text' }, 'en');
    expect(en('Beranda')).toBe('Home');
    expect(en('BERANDA')).toBe('HOME');
    expect(en('Teks Admin')).toBe('Admin Text');
  });

  it('konten admin pada mode zh: kamus 中文, lalu English admin, lalu Indonesia', () => {
    const zh = makeLookup({}, 'zh');
    expect(pickLocalized('zh', zh, 'Beranda', 'Home page')).toBe('首页');
    expect(pickLocalized('zh', zh, 'Lowongan Baru', 'New Opening')).toBe('New Opening');
    expect(pickLocalized('zh', zh, 'Lowongan Baru', '')).toBe('Lowongan Baru');
    expect(pickLocalized('id', zh, 'Lowongan Baru', 'New Opening')).toBe('Lowongan Baru');
  });
});

describe('pilihan bahasa 中文', () => {
  it('tombol 中文 mengganti menu ke bahasa Mandarin, mengatur <html lang> dan diingat', async () => {
    const user = userEvent.setup();
    renderSite(<Header />);

    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    await user.click(screen.getAllByRole('button', { name: '中文' })[0]);

    expect(within(nav).getByRole('link', { name: '首页' })).toBeInTheDocument();
    expect(document.documentElement.getAttribute('lang')).toBe('zh-CN');
    expect(localStorage.getItem('candiLang')).toBe('zh');
    expect(screen.getAllByRole('button', { name: '中文' })[0]).toHaveAttribute('aria-pressed', 'true');
  });

  it('bahasa tersimpan zh dipakai saat halaman dibuka lagi', () => {
    localStorage.setItem('candiLang', 'zh');
    renderSite(<Header />);
    expect(within(screen.getByRole('navigation', { name: '主导航' })).getByRole('link', { name: '关于我们' })).toBeInTheDocument();
  });

  it('galeri kegiatan memakai teks English admin dan tanggal format Tiongkok', async () => {
    localStorage.setItem('candiLang', 'zh');
    mockApi({ '/gallery': [{ id: 1, title: 'Outing Batu 2026', description: 'Jalan-jalan tim', en: { title: 'Batu Outing 2026' }, image_url: '/storage/a.jpg', event_date: '2026-08-17' }] });
    renderSite(<GalleryPage />, { route: '/gallery' });

    expect(await screen.findByText('Batu Outing 2026')).toBeInTheDocument();
    expect(screen.getByText('2026年8月17日')).toBeInTheDocument();
  });

  it('pop-up Spesifikasi produk tampil dalam bahasa Mandarin', async () => {
    localStorage.setItem('candiLang', 'zh');
    function OpenSpec() {
      const { openInfo } = useCart();
      const p = { name: 'Oksigen (O2) Medis', title: 'Oksigen (O2) Medis', img: 'a.png', category: 'gas', categoryLabel: 'Produk Gas', idTitle: 'Oksigen (O2) Medis' };
      return <button type="button" onClick={() => openInfo(p)}>buka</button>;
    }
    const user = userEvent.setup();
    renderSite(<OpenSpec />, { route: '/products' });
    await user.click(screen.getByRole('button', { name: 'buka' }));

    const modal = document.getElementById('spec-modal');
    await waitFor(() => expect(within(modal).getByText('化学式')).toBeInTheDocument());
    expect(within(modal).getByText('医院和诊所的呼吸治疗')).toBeInTheDocument();
  });
});

describe('bagian Visi & Misi di halaman Tentang Kami', () => {
  // Regresi: judul bagian Visi & Misi belum ada di kamus sehingga tetap berbahasa Indonesia di mode EN / 中文.
  it.each([
    ['zh', ['我们的愿景与使命', '公司愿景', '公司使命']],
    ['en', ['Our Vision & Mission', 'Company Vision', 'Company Mission']],
  ])('mode %s menerjemahkan judulnya', (lang, headings) => {
    localStorage.setItem('candiLang', lang);
    renderSite(<AboutPage />, { route: '/about' });
    headings.forEach((name) => expect(screen.getByRole('heading', { name })).toBeInTheDocument());
    expect(screen.queryByText('Visi Perusahaan')).toBeNull();
  });
});

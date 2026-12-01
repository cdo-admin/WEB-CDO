import { describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminToastProvider } from './common.jsx';
import Editor from './Editor.jsx';
import Activity from './Activity.jsx';
import { makeLookup, pickLocalized } from '../i18n/i18n.js';
import { renderSite } from '../test/renderSite.jsx';
import { mockApi } from '../test/mockApi.js';
import GalleryPage from '../pages/GalleryPage.jsx';
import AboutPage from '../pages/AboutPage.jsx';

// Admin bisa mengisi terjemahan 中文 sendiri, bukan hanya Indonesia + English.
const renderAdmin = (ui) => render(<AdminToastProvider>{ui}</AdminToastProvider>);
const sentBody = (fetchMock, method, path) => {
  const call = fetchMock.mock.calls.find(([url, o]) => String(url).includes(path) && o && o.method === method);
  return call ? JSON.parse(call[1].body) : null;
};

describe('aturan bahasa konten admin', () => {
  it('mode zh: 中文 admin dipakai lebih dulu daripada kamus dan English', () => {
    const zh = makeLookup({}, 'zh');
    expect(pickLocalized('zh', zh, 'Beranda', 'Home page', '主页（管理员）')).toBe('主页（管理员）');
    expect(pickLocalized('zh', zh, 'Lowongan Baru', 'New Opening', '新职位')).toBe('新职位');
    // 中文 kosong / spasi saja -> aturan lama (kamus, lalu English)
    expect(pickLocalized('zh', zh, 'Beranda', 'Home page', '  ')).toBe('首页');
    expect(pickLocalized('zh', zh, 'Lowongan Baru', 'New Opening', '')).toBe('New Opening');
    // bahasa lain tidak terpengaruh kolom 中文
    expect(pickLocalized('en', zh, 'Lowongan Baru', 'New Opening', '新职位')).toBe('New Opening');
    expect(pickLocalized('id', zh, 'Lowongan Baru', 'New Opening', '新职位')).toBe('Lowongan Baru');
  });

  it('kamus 中文 tambahan dari admin menimpa kamus bawaan hanya di mode zh', () => {
    expect(makeLookup({ Beranda: 'Main' }, 'zh', { Beranda: '主页' })('Beranda')).toBe('主页');
    expect(makeLookup({ Beranda: 'Main' }, 'en', { Beranda: '主页' })('Beranda')).toBe('Main');
  });
});

describe('website mode 中文', () => {
  it('teks halaman yang diberi terjemahan 中文 di Edit Website tampil dalam versi admin', async () => {
    localStorage.setItem('candiLang', 'zh');
    mockApi({ '/site-content': [{ kind: 'text', key: 'Visi Perusahaan', scope: '', value_id: 'Visi Perusahaan', value_en: 'Company Vision', value_zh: '公司的愿景（新）', position: 0 }] });
    renderSite(<AboutPage />, { route: '/about' });

    expect(await screen.findByRole('heading', { name: '公司的愿景（新）' })).toBeInTheDocument();
  });

  it('galeri kegiatan memakai judul 中文 dari admin', async () => {
    localStorage.setItem('candiLang', 'zh');
    mockApi({ '/gallery': [{ id: 1, title: 'Outing Batu 2026', en: { title: 'Batu Outing 2026' }, zh: { title: '2026 巴图团建' }, image_url: '/storage/a.jpg', event_date: '2026-08-17' }] });
    renderSite(<GalleryPage />, { route: '/gallery' });

    expect(await screen.findByText('2026 巴图团建')).toBeInTheDocument();
    expect(screen.queryByText('Batu Outing 2026')).toBeNull();
  });
});

describe('panel admin', () => {
  // Regresi: panel Edit Website hanya punya kolom Indonesia dan English.
  it('Edit Website punya kolom Mandarin / 中文 dan menyimpannya sebagai value_zh', async () => {
    const fetchMock = mockApi({});
    const user = userEvent.setup();
    renderAdmin(<Editor />);
    const frame = screen.getByTitle('Pratinjau');
    act(() => {
      window.dispatchEvent(new MessageEvent('message', {
        origin: window.location.origin, source: frame.contentWindow,
        data: { cms: 'select', data: { page: 'about.html', scope: '', texts: [{ orig: 'Visi Perusahaan', id: 'Visi Perusahaan', en: 'Company Vision', zh: '公司愿景' }], img: null, href: null, card: null } },
      }));
    });

    const zhBox = await screen.findByPlaceholderText(/Terjemahan 中文/);
    expect(zhBox).toHaveValue('公司愿景');
    await user.clear(zhBox);
    await user.type(zhBox, '我们的愿景');
    await user.click(screen.getByRole('button', { name: /Simpan/ }));

    await waitFor(() => expect(sentBody(fetchMock, 'PUT', '/admin/site-content')).not.toBeNull());
    expect(sentBody(fetchMock, 'PUT', '/admin/site-content').rows[0]).toMatchObject({ key: 'Visi Perusahaan', value_en: 'Company Vision', value_zh: '我们的愿景' });
  });

  it('form Galeri Kegiatan menyimpan terjemahan 中文', async () => {
    const fetchMock = mockApi({});
    const user = userEvent.setup();
    renderAdmin(<Activity />);
    await user.click(await screen.findByRole('button', { name: /Tambah kegiatan/ }));

    await user.type(screen.getByPlaceholderText(/Lomba 17 Agustusan/), 'Outing Batu');
    await user.click(screen.getByText(/Terjemahan Mandarin/));
    await user.type(screen.getByLabelText('Judul (中文)'), '巴图团建');
    fireEvent.submit(screen.getByRole('button', { name: 'Simpan' }).closest('form'));

    await waitFor(() => expect(sentBody(fetchMock, 'POST', '/admin/items/gallery')).not.toBeNull());
    expect(sentBody(fetchMock, 'POST', '/admin/items/gallery')).toMatchObject({ title: 'Outing Batu', zh: { title: '巴图团建', description: '' } });
  });
});

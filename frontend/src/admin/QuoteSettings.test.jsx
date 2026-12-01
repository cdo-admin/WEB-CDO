import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminToastProvider } from './common.jsx';
import QuoteSettings from './QuoteSettings.jsx';
import { buildQuoteConfig, specGroups } from '../data/useQuoteConfig.js';
import { mockApi } from '../test/mockApi.js';

const renderSettings = () => render(<AdminToastProvider><QuoteSettings /></AdminToastProvider>);
/** Badan request PUT /admin/site-content terakhir -> isi config "quote" yang disimpan. */
const savedConfig = (fetchMock) => {
  const call = fetchMock.mock.calls.filter(([, o]) => o && o.method === 'PUT').pop();
  return JSON.parse(JSON.parse(call[1].body).rows[0].value_id);
};

describe('admin Form Penawaran', () => {
  it('mengelompokkan produk per kategori', async () => {
    renderSettings();
    const gas = await screen.findByRole('region', { name: 'Produk Gas' });
    expect(within(gas).getByText('Oksigen Medis')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Layanan' })).getByText('Filling Station')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Perlengkapan' })).getByText('Regulator Gas')).toBeInTheDocument();
  });

  // Regresi: kotak ukuran setinggi 5 baris memotong daftar (Cradle 2x2 dst. tidak terlihat).
  it('kotak ukuran cukup tinggi untuk seluruh daftar', async () => {
    renderSettings();
    const box = await screen.findByLabelText('Ukuran / spesifikasi (satu per baris)', { selector: '#qs-specs-Oksigen\\ Medis' });
    expect(Number(box.getAttribute('rows'))).toBeGreaterThan(box.value.split('\n').length);
  });

  // Regresi: daftar kosong (layanan, perlengkapan, VGL) tampak seperti data hilang.
  it('menjelaskan bahwa daftar kosong berarti hanya Kustom', async () => {
    renderSettings();
    const svc = await screen.findByRole('region', { name: 'Layanan' });
    expect(within(svc).getAllByText(/Daftar kosong: pengunjung memilih/).length).toBeGreaterThan(0);
  });

  // Regresi: "Produk baru" memakai dua window.prompt dan kategori harus diketik manual.
  it('menambah produk lewat form (nama + pilihan kategori) lalu menyimpannya', async () => {
    const fetchMock = mockApi({});
    const user = userEvent.setup();
    renderSettings();

    await user.type(await screen.findByLabelText('Nama produk baru'), 'Hidrogen (H2)');
    await user.selectOptions(screen.getByLabelText('Kategori'), 'equipment');
    await user.click(screen.getByRole('button', { name: /Tambah ke daftar/ }));

    expect(within(screen.getByRole('region', { name: 'Perlengkapan' })).getByText('Hidrogen (H2)')).toBeInTheDocument();
    expect(screen.getByText(/Belum disimpan/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Simpan semua/ }));
    expect(savedConfig(fetchMock).products).toEqual([expect.objectContaining({ name: 'Hidrogen (H2)', category: 'equipment' })]);
  });

  it('menolak nama produk yang sudah ada', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'prompt');
    renderSettings();
    await user.type(await screen.findByLabelText('Nama produk baru'), 'oksigen medis');
    await user.click(screen.getByRole('button', { name: /Tambah ke daftar/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('sudah ada');
    expect(window.prompt).not.toHaveBeenCalled();
  });
});

describe('dropdown ukuran di form publik', () => {
  // Regresi: mengosongkan daftar ukuran di admin menghasilkan kelompok kosong di dropdown.
  it('daftar ukuran yang dikosongkan admin hanya menyisakan Kustom', () => {
    const qc = buildQuoteConfig({ overrides: { 'Oksigen Medis': { specs: [] } } });
    const groups = specGroups(qc, 'Oksigen Medis', 'gas', '');
    expect(groups).toHaveLength(1);
    expect(groups[0].items[0][0]).toMatch(/^Kustom/);
  });
});

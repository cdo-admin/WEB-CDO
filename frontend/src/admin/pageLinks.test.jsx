import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminToastProvider } from './common.jsx';
import Editor from './Editor.jsx';
import Links from './Links.jsx';

// Build produksi (npm run build:laravel) menyajikan file dari /app/, tetapi React Router tidak memakai
// basename: halaman ada di /products, bukan /app/products. Alamat /app/... dialihkan ke Beranda.
afterEach(() => vi.unstubAllEnvs());
const renderAdmin = (ui) => render(<AdminToastProvider>{ui}</AdminToastProvider>);

describe('alamat halaman di panel admin (build produksi, BASE_URL=/app/)', () => {
  // Regresi: Edit Website selalu menampilkan Beranda, apa pun halaman yang dipilih.
  it.each([['Produk', '/products'], ['Tentang', '/about'], ['Penawaran', '/quote'], ['Beranda', '/']])(
    'Edit Website > %s membuka %s dalam mode edit', async (btn, path) => {
      vi.stubEnv('BASE_URL', '/app/');
      const user = userEvent.setup();
      renderAdmin(<Editor />);

      await user.click(screen.getByRole('button', { name: btn, exact: true }));

      expect(screen.getByTitle('Pratinjau').getAttribute('src')).toBe(path + '?cms_edit=1');
    },
  );

  // Regresi: link pelacak /app/products?utm_... dialihkan ke Beranda dan kehilangan utm_source.
  it('Link Pelacak membuat link langsung ke halaman yang dipilih', async () => {
    vi.stubEnv('BASE_URL', '/app/');
    const user = userEvent.setup();
    renderAdmin(<Links />);

    await user.selectOptions(screen.getByRole('combobox'), 'products.html');

    const links = screen.getAllByText(/utm_source=/).map((e) => e.textContent);
    expect(links.length).toBeGreaterThan(0);
    links.forEach((u) => expect(u.startsWith(window.location.origin + '/products?utm_source=')).toBe(true));
  });
});

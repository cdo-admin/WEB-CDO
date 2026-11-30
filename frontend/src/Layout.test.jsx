import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Layout from './Layout.jsx';
import { renderSite } from './test/renderSite.jsx';

const meta = { page: 'about.html', title: 'Tentang', description: 'Tentang kami' };

describe('kerangka halaman', () => {
  it('isi halaman berada di landmark main', () => {
    renderSite(<Layout meta={meta}><h1>Isi</h1></Layout>, { route: '/about' });
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { name: 'Isi' }));
  });

  // WCAG 2.4.1: pengguna keyboard bisa melewati 7+ link menu yang diulang di setiap halaman.
  it('Tab pertama mengenai link "Langsung ke konten" yang menuju main', async () => {
    const user = userEvent.setup();
    renderSite(<Layout meta={meta}><h1>Isi</h1></Layout>, { route: '/about' });

    await user.tab();

    const skip = screen.getByRole('link', { name: 'Langsung ke konten' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#' + screen.getByRole('main').id);
  });
});

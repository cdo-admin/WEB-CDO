import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderSite } from '../test/renderSite.jsx';

const drawer = () => document.getElementById('cart-drawer');

describe('laci keranjang', () => {
  // Regresi: laci tertutup hanya digeser ke luar layar, jadi tombolnya masih bisa dicapai dengan Tab
  // (fokus hilang ke elemen tak terlihat) dan bayangannya terlihat di tepi kanan setiap halaman.
  it('saat tertutup tidak bisa dijangkau keyboard maupun pembaca layar', () => {
    renderSite(<div />, { route: '/products' });

    expect(drawer()).toHaveAttribute('inert');
    expect(drawer()).not.toHaveClass('on');
  });

  it('saat dibuka bisa dipakai, lalu kembali inert setelah ditutup', async () => {
    const user = userEvent.setup();
    renderSite(<div />, { route: '/products' });

    await user.click(screen.getByRole('button', { name: 'Keranjang' }));
    expect(drawer()).not.toHaveAttribute('inert');
    expect(drawer()).toHaveClass('on');

    await user.click(within(drawer()).getByRole('button', { name: 'Tutup' }));
    expect(drawer()).toHaveAttribute('inert');
  });
});

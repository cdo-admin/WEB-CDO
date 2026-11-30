import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderSite } from '../test/renderSite.jsx';
import { useCart } from './cartContext.js';

const drawer = () => document.getElementById('cart-drawer');

function OpenSpec() {
  const { openInfo, openOrder } = useCart();
  const p = { name: 'Oksigen (O2) Medis', title: 'Oksigen (O2) Medis', img: 'assets/images/produk/oksigen.png', category: 'gas', categoryLabel: 'Produk Gas', idTitle: 'Oksigen (O2) Medis' };
  return (
    <>
      <button type="button" onClick={() => openInfo(p)}>buka spesifikasi</button>
      <button type="button" onClick={() => openOrder(p)}>buka pesan</button>
    </>
  );
}

describe('foto produk di jendela Spesifikasi / Pesan', () => {
  // Regresi: foto produk (hampir persegi) dipaksa ke bingkai lebar 144px dengan object-fit: cover,
  // sehingga tabung terpotong dan hanya bagian bahunya yang terlihat.
  it.each(['buka spesifikasi', 'buka pesan'])('%s: foto tampil utuh, tidak dipotong', async (btn) => {
    const user = userEvent.setup();
    renderSite(<OpenSpec />, { route: '/products' });

    await user.click(screen.getByRole('button', { name: btn }));

    const img = document.querySelector('#spec-modal img');
    expect(img).not.toBeNull();
    expect(img.style.objectFit).toBe('contain');
  });
});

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

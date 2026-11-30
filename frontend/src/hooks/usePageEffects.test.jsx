import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { usePageEffects } from './usePageEffects.js';

/** IntersectionObserver palsu: simpan callback agar test bisa "menggulir" elemen masuk/keluar layar. */
function stubObserver() {
  const observers = [];
  vi.stubGlobal('IntersectionObserver', class {
    constructor(cb) { this.cb = cb; this.els = new Set(); observers.push(this); }
    observe(el) { this.els.add(el); }
    unobserve(el) { this.els.delete(el); }
    disconnect() { this.els.clear(); }
  });
  const scroll = (el, isIntersecting) => act(() => {
    observers.filter((o) => o.els.has(el)).forEach((o) => o.cb([{ target: el, isIntersecting }]));
  });
  return scroll;
}

function stubReducedMotion(reduce) {
  vi.stubGlobal('matchMedia', (q) => ({ matches: reduce && q.includes('prefers-reduced-motion'), media: q, addEventListener() {}, removeEventListener() {} }));
}

function Page() {
  usePageEffects([]);
  return (
    <>
      <h2 className="scroll-fade-heading">Judul</h2>
      <div className="reveal-on-scroll">Kartu</div>
    </>
  );
}

describe('animasi muncul saat di-scroll', () => {
  // Regresi: judul kembali transparan setelah keluar layar, sehingga bagian halaman
  // terlihat kosong (mis. di Beranda ketika menggulir balik / mencetak / screenshot).
  it('judul & kartu tetap terlihat setelah pernah muncul lalu digulir keluar layar', () => {
    stubReducedMotion(false);
    const scroll = stubObserver();
    render(<Page />);
    const h = screen.getByRole('heading', { name: 'Judul' }), card = screen.getByText('Kartu');

    scroll(h, true); scroll(card, true);
    scroll(h, false); scroll(card, false);

    expect(h).toHaveClass('heading-in-view');
    expect(card).toHaveClass('opacity-100');
    expect(card).not.toHaveClass('opacity-0');
  });

  it('dengan "kurangi gerakan" di perangkat, konten langsung tampil tanpa animasi', () => {
    stubReducedMotion(true);
    stubObserver();
    render(<Page />);

    expect(screen.getByRole('heading', { name: 'Judul' })).toHaveClass('heading-in-view');
    expect(screen.getByText('Kartu')).not.toHaveClass('opacity-0');
  });
});

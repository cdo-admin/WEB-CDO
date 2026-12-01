// Form Penawaran: atur produk, ukuran, dan sub pilihan (varian) yang bisa dipesan pengunjung.
import { useEffect, useState } from 'react';
import { QUOTE_BASE_OPTIONS, PER_PRODUCT, SPECS, VARIANTS } from '../data/quoteOptions.js';
import { getConfig, setConfig, useAdminToast, useFail } from './adminLib.js';

const CATS = { gas: 'Produk Gas', service: 'Layanan', equipment: 'Perlengkapan' };
const lines = (items) => (items || []).map((i) => (typeof i === 'string' ? i : i[0] === i[1] ? i[0] : i[0] + ' | ' + i[1])).join('\n');
const parseLines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const p = l.split('|').map((x) => x.trim()); return p.length > 1 && p[1] ? [p[0], p[1]] : p[0]; });
const flatSpecs = (cat, name) => (PER_PRODUCT[name] || SPECS[cat] || []).flatMap((g) => g.items);
/** Tinggi kotak mengikuti jumlah baris, supaya daftar tidak terpotong. */
const rowsFor = (text, min = 3) => Math.max(min, String(text || '').split('\n').length + 1);
/** Jenis yang punya daftar ukuran sendiri di kode, contoh Mixed Gases -> ["ArCO", "ArHeli", ...]. */
const ownSpecVariants = (name) => Object.keys(PER_PRODUCT).filter((k) => k.startsWith(name + ' (') && k.endsWith(')')).map((k) => k.slice(name.length + 2, -1));

function buildRows(cfg) {
  const rows = QUOTE_BASE_OPTIONS.map((o) => {
    const ov = cfg.overrides[o.value] || {};
    const specs = lines(ov.specs || flatSpecs(o.category, o.value));
    const variant = ov.variant === false ? null : (ov.variant || VARIANTS[o.value] || null);
    return { key: o.value, label: o.label, category: o.category, shown: cfg.hidden.indexOf(o.value) === -1, specs, init: specs, variant, vOn: !!variant, isNew: false };
  });
  cfg.products.forEach((p) => {
    const specs = lines(p.specs || flatSpecs(p.category, p.name));
    rows.push({ key: p.name, label: p.label || p.name, category: p.category, shown: true, specs, init: specs, variant: p.variant || null, vOn: !!p.variant, isNew: true, old: p });
  });
  return rows.map((r) => ({ ...r, vLabel: r.variant ? r.variant.label : '', vPh: r.variant ? r.variant.placeholder : '', vItems: r.variant ? lines(r.variant.items) : '' }));
}

function AddProduct({ rows, onAdd }) {
  const [name, setName] = useState(''), [cat, setCat] = useState('gas'), [err, setErr] = useState('');
  const submit = (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) { setErr('Isi nama produk.'); return; }
    if (rows.some((r) => r.key.toLowerCase() === n.toLowerCase())) { setErr('Produk dengan nama ini sudah ada.'); return; }
    onAdd(n, cat); setName(''); setErr('');
  };
  return (
    <form className="card p-4 mb-4 flex flex-wrap items-end gap-3" onSubmit={submit}>
      <div className="flex-1 min-w-[220px]"><label className="lbl" htmlFor="qs-new-name">Nama produk baru</label>
        <input id="qs-new-name" className="inp" placeholder="contoh: Hidrogen (H2)" value={name} onChange={(e) => setName(e.target.value)} /></div>
      <div><label className="lbl" htmlFor="qs-new-cat">Kategori</label>
        <select id="qs-new-cat" className="inp" value={cat} onChange={(e) => setCat(e.target.value)}>{Object.entries(CATS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
      <button type="submit" className="btn btn-ghost"><i className="fa-solid fa-plus" /> Tambah ke daftar</button>
      {err && <p className="w-full text-xs font-semibold text-red-600" role="alert">{err}</p>}
    </form>
  );
}

function ProductCard({ r, onChange, onRemove }) {
  const own = ownSpecVariants(r.key);
  return (
    <div className={'card p-4' + (r.shown ? '' : ' opacity-60')}>
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <div className="font-bold text-sm flex-1 min-w-[160px]">{r.label}{r.isNew && <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">TAMBAHAN</span>}</div>
        {!r.isNew && <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" checked={r.shown} onChange={(e) => onChange({ shown: e.target.checked })} /> Tampil di form</label>}
        {r.isNew && <button type="button" className="btn btn-danger !py-1" aria-label={'Hapus ' + r.label} onClick={() => { if (window.confirm('Hapus "' + r.label + '" dari form penawaran?')) onRemove(); }}><i className="fa-solid fa-trash" /> Hapus</button>}
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <label className="lbl" htmlFor={'qs-specs-' + r.key}>Ukuran / spesifikasi (satu per baris)</label>
          <textarea id={'qs-specs-' + r.key} className="inp font-mono text-xs" rows={rowsFor(r.specs)} value={r.specs}
            placeholder="Kosong: pengunjung hanya bisa memilih Kustom" onChange={(e) => onChange({ specs: e.target.value })} />
          {!r.specs.trim() && <p className="text-[11px] text-slate-500 mt-1"><i className="fa-solid fa-circle-info" /> Daftar kosong: pengunjung memilih <b>Kustom</b> dan wajib menulis kebutuhannya di catatan.</p>}
          {own.length > 0 && <p className="text-[11px] text-slate-500 mt-1"><i className="fa-solid fa-circle-info" /> Daftar ini dipakai untuk jenis yang tidak punya daftar sendiri. Jenis {own.join(', ')} punya daftar komposisi sendiri yang muncul setelah jenisnya dipilih.</p>}
        </div>
        <div>
          <label className="flex items-center gap-2 lbl"><input type="checkbox" checked={r.vOn} onChange={(e) => onChange({ vOn: e.target.checked })} /> Pakai sub pilihan (varian)</label>
          {r.vOn ? (
            <div className="space-y-2">
              <input className="inp" aria-label="Judul sub pilihan" placeholder="Judul, contoh: Tingkat Kemurnian *" value={r.vLabel} onChange={(e) => onChange({ vLabel: e.target.value })} />
              <input className="inp" aria-label="Teks awal sub pilihan" placeholder="Teks awal, contoh: Pilih tingkat kemurnian..." value={r.vPh} onChange={(e) => onChange({ vPh: e.target.value })} />
              <textarea className="inp font-mono text-xs" aria-label="Isi sub pilihan" rows={rowsFor(r.vItems)} placeholder="WG | WG (Welding Grade)" value={r.vItems} onChange={(e) => onChange({ vItems: e.target.value })} />
            </div>
          ) : <p className="text-[11px] text-slate-400">Contoh sub pilihan: tingkat kemurnian WG / HP / UHP, atau jenis campuran gas.</p>}
        </div>
      </div>
    </div>
  );
}

export default function QuoteSettings() {
  const toast = useAdminToast(), fail = useFail();
  const [rows, setRows] = useState(null);
  const [dirty, setDirty] = useState(false);
  const load = () => getConfig('quote').then((c) => {
    const cfg = { products: [], hidden: [], overrides: {}, ...(c || {}) };
    setRows(buildRows(cfg)); setDirty(false);
  }).catch(fail);
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const edit = (fn) => { setRows(fn); setDirty(true); };
  const upd = (key, patch) => edit((r) => r.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const add = (name, cat) => {
    const specs = lines(flatSpecs(cat, name));
    edit((r) => r.concat([{ key: name, label: name, category: cat, shown: true, specs, init: specs, variant: null, vOn: false, isNew: true, vLabel: '', vPh: '', vItems: '' }]));
    toast('"' + name + '" ditambahkan di bawah ' + CATS[cat] + '. Klik Simpan semua.');
  };
  const save = () => {
    const cfg = { products: [], hidden: [], overrides: {} };
    rows.forEach((r) => {
      const specs = parseLines(r.specs), changed = r.specs !== r.init;
      let variant = null;
      if (r.vOn) { const items = parseLines(r.vItems); if (items.length) variant = { label: r.vLabel.trim() || 'Pilih jenis *', placeholder: r.vPh.trim() || 'Pilih...', items }; }
      if (r.isNew) {
        const old = r.old || {};
        cfg.products.push({ name: r.key, label: old.label || r.key, category: r.category, specs: changed || old.specs ? specs : null, variant, search: old.search !== false });
        return;
      }
      if (!r.shown) cfg.hidden.push(r.key);
      const ov = {}, baseVar = VARIANTS[r.key] || null;
      if (changed) ov.specs = specs;
      if (JSON.stringify(variant) !== JSON.stringify(baseVar)) ov.variant = variant || false;
      if (ov.specs || ov.variant !== undefined) cfg.overrides[r.key] = ov;
    });
    setConfig('quote', cfg).then(() => { toast('Form penawaran tersimpan'); load(); }).catch(fail);
  };

  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 mb-4 bg-slate-100/95 backdrop-blur border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-900">Produk di Form Penawaran</h2><p className="text-xs text-slate-500">Atur produk, ukuran, dan sub pilihan (misal WG / HP / UHP) yang bisa dipesan pengunjung di halaman Ajukan Penawaran.</p></div>
        <div className="flex items-center gap-3">
          {dirty && <span className="text-xs font-semibold text-amber-700"><i className="fa-solid fa-circle-exclamation" /> Belum disimpan</span>}
          <button type="button" className="btn btn-primary" onClick={save} disabled={!rows}><i className="fa-solid fa-floppy-disk" /> Simpan semua</button>
        </div>
      </div>
      <div className="card p-4 mb-4 text-xs text-slate-600 space-y-1">
        <p><b>Format baris:</b> tulis satu pilihan per baris. Contoh: <code>Tabung 6m³</code>. Jika tulisan di dropdown ingin berbeda dengan nilai yang dikirim: <code>nilai | tulisan</code>, contoh <code>HP | HP (High Purity)</code>.</p>
        <p>Pilihan <b>Kustom</b> otomatis selalu ada di akhir daftar ukuran. Kosongkan daftar ukuran jika produk hanya boleh Kustom.</p>
        <p><i className="fa-solid fa-circle-info text-sky-600" /> Menu ini hanya mengatur <b>form penawaran</b>. Untuk menambah atau menyembunyikan <b>kartu produk</b> di halaman Produk, buka <b>Edit Website → Produk</b>, klik kartunya, lalu pilih <b>Duplikat kartu</b> atau <b>Sembunyikan</b>.</p>
      </div>
      {rows && <AddProduct rows={rows} onAdd={add} />}
      {!rows ? <p className="text-sm text-slate-500">Memuat…</p> : Object.entries(CATS).map(([cat, title]) => {
        const list = rows.filter((r) => r.category === cat);
        return (
          <section key={cat} className="mb-6" aria-label={title}>
            <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">{title} <span className="font-normal text-slate-400">({list.length})</span></h3>
            <div className="space-y-3">
              {list.map((r) => <ProductCard key={r.key} r={r} onChange={(p) => upd(r.key, p)} onRemove={() => edit((rs) => rs.filter((x) => x.key !== r.key))} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}

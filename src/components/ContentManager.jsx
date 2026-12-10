import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2, Upload, Pencil, X, Loader2 } from 'lucide-react';
import { authFetch } from '../utils/api';
import { CATEGORIES } from '../data/products';

/* ---------- helpers ---------- */

// Phone photos are huge. Shrink stills to 1920px wide JPEG before upload so the site stays fast.
async function prepareImage(file) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 400 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1920 / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

async function uploadImage(file) {
  const prepared = await prepareImage(file);
  const form = new FormData();
  form.append('file', prepared);
  const res = await authFetch('/api/upload', { method: 'POST', body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed.');
  if (data.type !== 'image') throw new Error('Please choose a picture (jpg, png, webp or gif).');
  return data.url;
}

const card = 'bg-white border border-slate-300 shadow-industrial';
const heading = 'font-display font-extrabold uppercase tracking-wide text-2xl text-navy-900';
const note = 'text-sm text-slate-600 leading-relaxed';
const btnDark = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 bg-navy-900 hover:bg-navy-700 text-white font-display font-bold uppercase tracking-wider text-sm transition-colors disabled:opacity-50';
const btnBlue = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 bg-royal-500 hover:bg-royal-400 text-navy-950 font-display font-bold uppercase tracking-wider text-sm transition-colors disabled:opacity-50';
const iconBtn = 'h-8 w-8 inline-flex items-center justify-center bg-navy-950/80 text-white hover:bg-royal-500 hover:text-navy-950 transition-colors disabled:opacity-30';

function Message({ msg }) {
  if (!msg) return null;
  const bad = msg.type === 'error';
  return (
    <p role={bad ? 'alert' : 'status'} className={`text-sm p-3 border-l-4 ${bad ? 'bg-red-50 border-red-600 text-red-800' : 'bg-green-50 border-green-600 text-green-800'}`}>
      {msg.text}
    </p>
  );
}

/** A row of picture boxes (max N) with add / remove / move-left / move-right. Works on a list of URLs. */
function PhotoStrip({ photos, max, onChange, busy, setBusy, setMsg, label = 'Add picture', thumb = 'h-28 w-40' }) {
  const input = useRef(null);

  const add = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, max - photos.length);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setMsg(null);
    try {
      const urls = [];
      for (const f of files) urls.push(await uploadImage(f));
      await onChange([...photos, ...urls]);
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };
  const move = (i, d) => {
    const next = [...photos];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const remove = (i) => onChange(photos.filter((_, k) => k !== i));

  return (
    <div className="flex flex-wrap gap-3">
      {photos.map((src, i) => (
        <div key={src} className={`relative ${thumb} bg-navy-900 border border-slate-300`}>
          <img src={src} alt={`Picture ${i + 1}`} className="h-full w-full object-cover" />
          <span className="absolute top-1 left-1 bg-navy-950/80 text-white font-mono text-[10px] px-1.5 py-0.5">{i + 1}</span>
          <div className="absolute bottom-1 inset-x-1 flex justify-between">
            <span className="flex gap-1">
              <button type="button" className={iconBtn} disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Move earlier"><ArrowLeft className="w-4 h-4" /></button>
              <button type="button" className={iconBtn} disabled={busy || i === photos.length - 1} onClick={() => move(i, 1)} aria-label="Move later"><ArrowRight className="w-4 h-4" /></button>
            </span>
            <button type="button" className={iconBtn} disabled={busy} onClick={() => remove(i)} aria-label="Remove picture"><Trash2 className="w-4 h-4" /></button>
          </div>
        </div>
      ))}
      {photos.length < max && (
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className={`${thumb} border-2 border-dashed border-slate-400 hover:border-royal-500 hover:text-royal-700 text-slate-600 flex flex-col items-center justify-center gap-1 text-sm font-semibold transition-colors disabled:opacity-50`}
        >
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
          <span>{busy ? 'Uploading...' : label}</span>
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple className="hidden" onChange={add} />
    </div>
  );
}

/* ---------- 1. Home photo (one big picture behind the headline) ---------- */

export function HomePhotoPanel() {
  const [image, setImage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    fetch('/api/hero').then((r) => r.json()).then((d) => setImage(d.image || null)).catch(() => {});
  }, []);

  const save = async (next) => {
    const res = await authFetch('/api/hero', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: next })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Could not save.');
    setImage(next);
    setMsg({ type: 'ok', text: next ? 'Saved. The home page now uses this photo.' : 'Photo removed.' });
  };

  // PhotoStrip works on lists; this panel holds at most one picture.
  const change = (list) => save(list[list.length - 1] || null).catch((e) => setMsg({ type: 'error', text: e.message }));

  return (
    <section className={`${card} p-5 sm:p-6 space-y-4`}>
      <h2 className={heading}>Home page photo</h2>
      <p className={note}>
        This big photo sits behind the main headline at the top of the home page. Use a wide (landscape) photo of your work,
        such as a finished gate, welding in the workshop or your team on site. Dark or busy photos work best because the
        white headline must stay readable. Uploading a new photo replaces the old one.
      </p>
      <Message msg={msg} />
      <PhotoStrip photos={image ? [image] : []} max={1} onChange={change} busy={busy} setBusy={setBusy} setMsg={setMsg} label="Add photo" thumb="h-40 w-64" />
    </section>
  );
}

/* ---------- 2. Product photos (3 per product) ---------- */

function ProductPhotoRow({ product, onSaved }) {
  const [photos, setPhotos] = useState(product.images || []);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const change = async (next) => {
    const res = await authFetch(`/api/products/${product.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ images: next })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg({ type: 'error', text: data.error || 'Could not save.' }); return; }
    setPhotos(next);
    setMsg({ type: 'ok', text: 'Saved.' });
    onSaved?.();
  };

  return (
    <div className="py-5 border-t border-slate-200 first:border-t-0 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display font-bold uppercase text-lg text-navy-900">{product.name}</h3>
        <span className="font-mono text-[11px] uppercase tracking-stencil text-slate-500">{photos.length} of 3 photos</span>
      </div>
      <Message msg={msg} />
      <PhotoStrip photos={photos} max={3} onChange={change} busy={busy} setBusy={setBusy} setMsg={setMsg} thumb="h-28 w-40" />
    </div>
  );
}

export function ProductPhotosPanel() {
  const [products, setProducts] = useState(null);
  useEffect(() => {
    authFetch('/api/admin/products').then((r) => r.json()).then(setProducts).catch(() => setProducts([]));
  }, []);

  return (
    <section className={`${card} p-5 sm:p-6`}>
      <h2 className={heading}>Product photos</h2>
      <p className={`${note} mt-2 mb-2`}>
        Give each product up to 3 photos. On the shop page the photos change by themselves, and customers can also use the arrows.
        The first photo is the main one.
      </p>
      {products === null && <p className="text-sm text-slate-600 py-4">Loading products...</p>}
      {products?.map((p) => <ProductPhotoRow key={p.id} product={p} />)}
    </section>
  );
}

/* ---------- 3. Past projects ---------- */

const emptyProduct = { name: '', price: '', category: CATEGORIES[1], shortDescription: '', images: [] };

/** Admin form: add a new product to the shop (name, price in UGX, category, short note, up to 3 photos). */
export function AddProductPanel({ onAdded }) {
  const [form, setForm] = useState(emptyProduct);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await authFetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          price: Number(String(form.price).replace(/[,\s]/g, '')),
          category: form.category,
          shortDescription: form.shortDescription,
          images: form.images
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not add the product.');
      setMsg({ type: 'ok', text: `"${form.name}" is now in the shop.` });
      setForm(emptyProduct);
      onAdded?.();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className={`${card} p-5 sm:p-6 space-y-4`}>
      <h2 className={heading}>Add a new product</h2>
      <p className={note}>Give it a name, a price in UGX and (optionally) up to 3 photos. It appears in the shop straight away; you can change the price or hide it later below.</p>
      <Message msg={msg} />
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="np-name">Product name *</label>
          <input id="np-name" className="field" required maxLength={200} value={form.name} onChange={set('name')} placeholder="e.g. Decorative Steel Balcony Railing" />
        </div>
        <div>
          <label className="field-label" htmlFor="np-price">Price (UGX) *</label>
          <input id="np-price" className="field" required inputMode="numeric" pattern="[0-9, ]+" value={form.price} onChange={set('price')} placeholder="e.g. 450000" />
        </div>
        <div>
          <label className="field-label" htmlFor="np-cat">Category *</label>
          <select id="np-cat" className="field" value={form.category} onChange={set('category')}>
            {CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="field-label" htmlFor="np-desc">Short description</label>
          <textarea id="np-desc" className="field min-h-[70px]" maxLength={400} value={form.shortDescription} onChange={set('shortDescription')} placeholder="One or two sentences customers will read on the product page." />
        </div>
      </div>
      <div>
        <span className="field-label">Photos ({form.images.length} of 3)</span>
        <PhotoStrip photos={form.images} max={3} onChange={(imgs) => setForm((f) => ({ ...f, images: imgs }))} busy={busy} setBusy={setBusy} setMsg={setMsg} label="Add photo" />
      </div>
      <button type="submit" disabled={saving || busy} className={btnBlue}>
        <Plus className="w-4 h-4" /> {saving ? 'Adding...' : 'Add product'}
      </button>
    </form>
  );
}

const emptyForm = { title: '', location: '', completed: '', description: '', images: [] };

export function ProjectsPanel() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = () => fetch('/api/projects').then((r) => r.json()).then(setProjects).catch(() => {});
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const res = await authFetch(editingId ? `/api/projects/${editingId}` : '/api/projects', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not save the project.');
      setMsg({ type: 'ok', text: editingId ? 'Project updated.' : 'Project posted. It now shows on the home page under Past Projects.' });
      setForm(emptyForm);
      setEditingId(null);
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const edit = (p) => {
    setEditingId(p.id);
    setForm({ title: p.title, location: p.location, completed: p.completed, description: p.description, images: (p.images || []).slice(0, 1) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const cancel = () => { setEditingId(null); setForm(emptyForm); setMsg(null); };

  const remove = async (p) => {
    if (!window.confirm(`Delete the project "${p.title}"? This cannot be undone.`)) return;
    const res = await authFetch(`/api/projects/${p.id}`, { method: 'DELETE' });
    if (res.ok) { setMsg({ type: 'ok', text: 'Project deleted.' }); if (editingId === p.id) cancel(); load(); }
    else setMsg({ type: 'error', text: 'Could not delete the project.' });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className={`${card} p-5 sm:p-6 space-y-4`}>
        <div className="flex items-start justify-between gap-3">
          <h2 className={heading}>{editingId ? 'Edit project' : 'Post a past project'}</h2>
          {editingId && (
            <button type="button" onClick={cancel} className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-navy-900"><X className="w-4 h-4" /> Cancel</button>
          )}
        </div>
        <p className={note}>
          Add one picture of a job you have finished, with its details. On the website each project shows its one picture and its details together, and they slide along to the next project by themselves.
        </p>
        <Message msg={msg} />
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="pj-title">Project title *</label>
            <input id="pj-title" className="field" required maxLength={120} value={form.title} onChange={set('title')} placeholder="e.g. Sliding gate and fence, Lubowa" />
          </div>
          <div>
            <label className="field-label" htmlFor="pj-loc">Site / location</label>
            <input id="pj-loc" className="field" maxLength={120} value={form.location} onChange={set('location')} placeholder="e.g. Lubowa Estate, Entebbe Road" />
          </div>
          <div>
            <label className="field-label" htmlFor="pj-done">Completed (month / year)</label>
            <input id="pj-done" className="field" maxLength={40} value={form.completed} onChange={set('completed')} placeholder="e.g. October 2026" />
          </div>
          <div className="sm:col-span-2">
            <label className="field-label" htmlFor="pj-desc">What was built</label>
            <textarea id="pj-desc" className="field min-h-[90px]" maxLength={1000} value={form.description} onChange={set('description')} placeholder="Short description: steel used, size, how long it took..." />
          </div>
        </div>
        <div>
          <span className="field-label">Picture * ({form.images.length} of 1)</span>
          <PhotoStrip photos={form.images} max={1} onChange={(imgs) => setForm((f) => ({ ...f, images: imgs }))} busy={busy} setBusy={setBusy} setMsg={setMsg} label="Add picture" thumb="h-28 w-40" />
        </div>
        <button type="submit" disabled={saving || busy || form.images.length === 0} className={btnBlue}>
          {saving ? 'Saving...' : editingId ? 'Save changes' : 'Post project'}
        </button>
      </form>

      <section className={`${card} p-5 sm:p-6`}>
        <h2 className={heading}>Posted projects ({projects.length})</h2>
        {projects.length === 0 ? (
          <p className={`${note} mt-2`}>Nothing posted yet. Until you post one, the website shows sample project cards.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200">
            {projects.map((p) => (
              <li key={p.id} className="py-4 flex flex-wrap items-center gap-4">
                <img src={p.images[0]} alt="" className="h-20 w-28 object-cover bg-navy-900 border border-slate-300" />
                <div className="min-w-0 flex-1">
                  <div className="font-display font-bold uppercase text-lg text-navy-900 truncate">{p.title}</div>
                  <div className="text-sm text-slate-600 truncate">{[p.location, p.completed].filter(Boolean).join(' · ')}</div>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => edit(p)} className={btnDark}><Pencil className="w-4 h-4" /> Edit</button>
                  <button type="button" onClick={() => remove(p)} className="inline-flex items-center gap-2 min-h-[44px] px-4 border-2 border-red-700 text-red-700 hover:bg-red-700 hover:text-white font-display font-bold uppercase tracking-wider text-sm transition-colors"><Trash2 className="w-4 h-4" /> Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

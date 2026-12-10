import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';

// 1x1 transparent PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

test('home photo, past projects and product galleries', { timeout: 60000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'lmw-content-'));
  const probe = createServer(); probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
  const port = probe.address().port; await new Promise(r => probe.close(r));
  const password = randomBytes(16).toString('hex');
  const child = spawn(process.execPath, ['server/index.js'], { env: { ...process.env,
    PORT: String(port), HOST: '127.0.0.1', DATA_DIR: dir, NODE_ENV: 'test',
    ADMIN_USERNAME: 'testadmin', ADMIN_PASSWORD: password, TOKEN_SECRET: randomBytes(48).toString('hex'),
    RESEND_API_KEY: '', NOTIFY_EMAIL_TO: '', TELEGRAM_BOT_TOKEN: '', TELEGRAM_CHAT_ID: '', TRUST_PROXY: '', RENDER: '', PUBLIC_SITE_URL: 'https://example.test'
  }, stdio: ['ignore', 'pipe', 'pipe'] });
  let logs = ''; child.stdout.on('data', b => logs += b); child.stderr.on('data', b => logs += b);
  let token = ''; const base = `http://127.0.0.1:${port}`;
  async function req(path, method = 'GET', body, admin = false) {
    const headers = {}; if (admin) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    return { status: res.status, data: await res.json().catch(() => null) };
  }
  async function upload(name) {
    const form = new FormData(); form.append('file', new Blob([PNG], { type: 'image/png' }), name);
    const res = await fetch(base + '/api/upload', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form, signal: AbortSignal.timeout(5000) });
    return { status: res.status, data: await res.json().catch(() => null) };
  }
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) { if (child.exitCode !== null) break; try { if ((await req('/api/health')).status === 200) { ready = true; break; } } catch {} await new Promise(r => setTimeout(r, 150)); }
    assert(ready, `API not ready: ${logs}`);
    const login = await req('/api/admin/login', 'POST', { username: 'testadmin', password });
    assert.equal(login.status, 200); token = login.data.token;

    let a, b, c, d;
    await t.test('uploads for the content tests', async () => {
      a = (await upload('one.png')).data.url; b = (await upload('two.png')).data.url;
      c = (await upload('three.png')).data.url; d = (await upload('four.png')).data.url;
      for (const u of [a, b, c, d]) assert.match(u, /^\/uploads\//);
    });

    await t.test('home photo is admin-only and limited to our own uploads', async () => {
      assert.equal((await req('/api/hero')).data.image, null);
      assert.equal((await req('/api/hero', 'PUT', { image: a })).status, 401);
      assert.equal((await req('/api/hero', 'PUT', { image: 'https://evil.example/x.png' }, true)).status, 400);
      assert.equal((await req('/api/hero', 'PUT', { image: '/uploads/missing.png' }, true)).status, 400);
      assert.equal((await req('/api/hero', 'PUT', { image: a }, true)).status, 200);
      assert.equal((await req('/api/hero')).data.image, a);
    });

    let project;
    await t.test('past projects: validation, create, list, update', async () => {
      assert.equal((await req('/api/projects', 'POST', { title: 'Gate', images: [b] })).status, 401);
      assert.equal((await req('/api/projects', 'POST', { title: 'Gate', images: [] }, true)).status, 400);
      assert.equal((await req('/api/projects', 'POST', { title: 'Gate', images: [b, c] }, true)).status, 400); // one photo per project
      assert.equal((await req('/api/projects', 'POST', { title: 'Gate', images: ['/uploads/missing.png'] }, true)).status, 400);
      const created = await req('/api/projects', 'POST', { title: 'Gate', location: 'Kibuye', description: 'Steel gate', completed: '2026', images: [b] }, true);
      assert.equal(created.status, 201); project = created.data;
      assert.deepEqual((await req('/api/projects')).data.map(p => p.id), [project.id]);
      const updated = await req(`/api/projects/${project.id}`, 'PUT', { title: 'Gate v2', images: [c] }, true);
      assert.equal(updated.status, 200); assert.deepEqual(updated.data.images, [c]);
      assert.equal((await req(`/api/projects/${project.id}`, 'PUT', { title: 'Gate v3', images: [b, c] }, true)).status, 400);
      assert.equal((await req('/api/projects/NOPE', 'PUT', { title: 'x', images: [b] }, true)).status, 404);
    });

    let product;
    await t.test('product galleries hold up to three photos', async () => {
      product = (await req('/api/products')).data[0];
      assert(Array.isArray(product.images) && product.images.length >= 1);
      assert.equal((await req(`/api/products/${product.id}`, 'PUT', { images: [a, b, c, d] }, true)).status, 400);
      assert.equal((await req(`/api/products/${product.id}`, 'PUT', { images: ['https://evil.example/x.png'] }, true)).status, 400);
      assert.equal((await req(`/api/products/${product.id}`, 'PUT', { images: [d, c, b] }, true)).status, 200);
      const updated = (await req('/api/products')).data.find(p => p.id === product.id);
      assert.deepEqual(updated.images, [d, c, b]); assert.equal(updated.image, d);
      const adminCopy = (await req('/api/admin/products', 'GET', undefined, true)).data.find(p => p.id === product.id);
      assert.deepEqual(adminCopy.images, [d, c, b]);
    });

    await t.test('admin can add a new product with a name, price and photos', async () => {
      const body = { name: 'Decorative Balcony Railing', price: 450000, category: 'Windows & Burglar Proofing', shortDescription: 'Steel railing.', images: [d] };
      assert.equal((await req('/api/products', 'POST', body)).status, 401);
      for (const bad of [{ price: 0 }, { price: 1.5 }, { price: '450000' }, { name: '' }, { category: 'Nonsense' }, { images: ['https://evil.example/x.png'] }, { images: [a, b, c, d] }]) {
        assert.equal((await req('/api/products', 'POST', { ...body, ...bad }, true)).status, 400, JSON.stringify(bad));
      }
      const created = await req('/api/products', 'POST', body, true);
      assert.equal(created.status, 201); assert.match(created.data.id, /^decorative-balcony-railing$/);
      const again = await req('/api/products', 'POST', body, true);
      assert.equal(again.status, 201); assert.equal(again.data.id, 'decorative-balcony-railing-2');
      const listed = (await req('/api/products')).data.find(p => p.id === created.data.id);
      assert.equal(listed.name, body.name); assert.equal(listed.price, 450000); assert.equal(listed.priceFormatted, 'UGX 450,000');
      assert.equal(listed.category, body.category); assert.deepEqual(listed.images, [d]); assert.equal(listed.isQuoteBased, false);
      // it can be ordered, priced by the server, hidden and re-priced like any other product
      const order = { request_id: randomUUID(), customer_name: 'New product buyer', customer_phone: '0700000001', fulfillment_type: 'pickup', payment_method: 'Cash on Pickup', items: [{ id: created.data.id, quantity: 2, price: 1 }] };
      const placed = await req('/api/orders', 'POST', order);
      assert.equal(placed.status, 201); assert.equal(placed.data.total, 900000);
      assert.equal((await req(`/api/products/${created.data.id}`, 'PUT', { is_active: 0 }, true)).status, 200);
      assert(!(await req('/api/products')).data.some(p => p.id === created.data.id));
      assert.equal((await req('/api/orders', 'POST', { ...order, request_id: randomUUID() })).status === 201, false); // hidden products cannot be ordered
    });

    await t.test('media in use cannot be deleted; unused media can', async () => {
      const del = async url => (await req(`/api/media/${url.split('/').pop()}`, 'DELETE', undefined, true)).status;
      assert.equal(await del(a), 409);  // home photo
      assert.equal(await del(c), 409);  // project and product gallery
      assert.equal(await del(d), 409);  // product gallery
      assert.equal((await req(`/api/projects/${project.id}`, 'DELETE', undefined, true)).status, 200);
      assert.equal((await req('/api/hero', 'PUT', { image: null }, true)).status, 200);
      assert.equal((await req('/api/hero')).data.image, null);
      assert.equal(await del(a), 200);
      assert.equal(await del(c), 409);  // still in the product gallery
      const audit = (await req('/api/admin/audit', 'GET', undefined, true)).data.map(x => x.action);
      for (const action of ['hero.update', 'project.create', 'project.update', 'project.delete', 'product.update', 'product.create']) assert(audit.includes(action), action);
    });
  } finally {
    child.kill();
  }
});

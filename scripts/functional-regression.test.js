import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { randomBytes, randomUUID } from 'node:crypto';

test('isolated functional regression suite', { timeout: 60000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'lmw-functional-'));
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
  async function login(pw = password) {
    const r = await req('/api/admin/login', 'POST', { username: 'testadmin', password: pw });
    assert.equal(r.status, 200); token = r.data.token;
  }
  try {
    let ready = false;
    for (let i=0; i<100; i++) { if(child.exitCode!==null)break; try { if((await req('/api/health')).status===200){ready=true;break;} } catch {} await new Promise(r=>setTimeout(r,150)); }
    assert(ready, `API not ready: ${logs}`);
    let product;
    await t.test('protected admin, catalogue and visibility', async () => {
      assert.equal((await req('/api/admin/products')).status, 401); await login();
      product=(await req('/api/products')).data.find(p=>!p.isQuoteBased); assert(product);
      assert.equal((await req(`/api/products/${product.id}`,'PUT',{is_active:0},true)).status,200);
      assert(!(await req('/api/products')).data.some(p=>p.id===product.id));
      assert((await req('/api/admin/products','GET',undefined,true)).data.some(p=>p.id===product.id));
      assert.equal((await req(`/api/products/${product.id}`,'PUT',{is_active:1},true)).status,200);
    });
    await t.test('order validation, server prices, retries and conflict', async () => {
      const order={request_id:randomUUID(),customer_name:'Test customer',customer_phone:'0700000000',fulfillment_type:'pickup',payment_method:'Cash on Pickup',items:[{id:product.id,quantity:2,price:1}]};
      assert.equal((await req('/api/orders','POST',{...order,customer_phone:'-------'})).status,400);
      assert.equal((await req('/api/orders','POST',{...order,fulfillment_type:'delivery'})).status,400);
      const saved=await req('/api/orders','POST',order); assert.equal(saved.status,201); assert.equal(saved.data.total,product.price*2); assert.equal(saved.data.items[0].price,product.price);
      const retry=await req('/api/orders','POST',order); assert.equal(retry.status,200); assert.equal(retry.data.orderId,saved.data.orderId);
      assert.equal((await req('/api/orders','POST',{...order,notes:'Changed'})).status,409);
      assert.equal((await req('/api/orders','GET',undefined,true)).data.filter(o=>o.id===saved.data.orderId).length,1);
      assert.equal((await req(`/api/orders/${saved.data.orderId}/status`,'PATCH',{status:'Cancelled'},true)).status,200);
      assert.equal((await req('/api/stats','GET',undefined,true)).data.totalRevenue,0);
      const history=await req(`/api/admin/orders/${saved.data.orderId}/history`,'GET',undefined,true);assert.deepEqual(history.data.map(x=>x.status),['Pending','Cancelled']);
      assert.equal((await req(`/api/orders/${saved.data.orderId}`,'DELETE',undefined,true)).status,200);
      assert.equal((await req('/api/orders','POST',order)).status,410);
    });
    await t.test('public product routes, sitemap and protected monitoring',async()=>{
      assert.equal((await req('/api/public-product/'+product.id)).status,200);
      assert.equal((await req('/api/public-product/missing')).status,404);
      assert.equal((await req('/api/admin/operations')).status,401);
      assert((await req('/api/admin/operations','GET',undefined,true)).data.migrations.includes(3));
      const map=await fetch(base+'/sitemap.xml');assert.equal(map.status,200);assert((await map.text()).includes(product.id));
      assert.equal((await fetch(base+'/uploads/missing.png')).status,404);
    });
    await t.test('quotes and enquiries', async()=>{
      assert.equal((await req('/api/quotes','POST',{customer_name:'Test',customer_phone:'0700000000',project_type:'Gate'})).status,201);
      assert.equal((await req('/api/messages','POST',{name:'Test',phone:'0700000000',message:'Test enquiry'})).status,201);
      assert.equal((await req('/api/messages','POST',{name:'Test',phone:'-------',message:'Test'})).status,400);
    });
    await t.test('media reference protection and audit records', async()=>{
      const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWfQAAAAASUVORK5CYII=','base64');
      const fd=new FormData();fd.append('file',new Blob([png],{type:'image/png'}),'test.png');
      const upload=await fetch(base+'/api/upload',{method:'POST',headers:{Authorization:`Bearer ${token}`},body:fd});assert.equal(upload.status,200);const media=await upload.json();
      assert.equal((await req(`/api/products/${product.id}/media`,'PATCH',{image:media.url},true)).status,200);
      assert.equal((await req(`/api/media/${media.filename}`,'DELETE',undefined,true)).status,409);
      assert((await req('/api/admin/audit','GET',undefined,true)).data.some(r=>r.action==='product.media'));
    });
    await t.test('logout and password change revoke tokens', async()=>{
      assert.equal((await req('/api/admin/logout','POST',undefined,true)).status,200);
      assert.equal((await req('/api/admin/products','GET',undefined,true)).status,401);await login();
      assert.equal((await req('/api/admin/change-password','POST',{currentPassword:password,newPassword:password+'new'},true)).status,200);
      assert.equal((await req('/api/admin/products','GET',undefined,true)).status,401);await login(password+'new');
    });
  } finally { if(child.exitCode===null){const exited=once(child,'exit');child.kill();await exited;} await rm(dir,{recursive:true,force:true}); }
});

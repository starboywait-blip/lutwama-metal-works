// Read-only smoke check, no customer submissions or admin login.
import assert from 'node:assert/strict';
const base=new URL(process.argv[2]||'http://127.0.0.1:5000');
const get=async p=>{const start=performance.now();const r=await fetch(new URL(p,base),{signal:AbortSignal.timeout(20000)});const body=Buffer.from(await r.arrayBuffer());console.log(`${r.status} ${p} ${body.length} bytes ${Math.round(performance.now()-start)}ms`);return {r,body};};
assert.equal((await get('/api/health')).r.status,200);
const {r,body}=await get('/api/products');assert.equal(r.status,200);const products=JSON.parse(body);assert(Array.isArray(products));
let errors=0;for(const product of products){if(!product.image)continue;const media=await get(product.image);if(!media.r.ok||!(/^(image|video)\//.test(media.r.headers.get('content-type')||''))){console.error('Missing media:',product.id);errors++;}}
const home=await get('/');assert.equal(home.r.status,200);assert(home.body.toString().includes('<h1>'),'Initial HTML missing crawlable heading; use production build on API port.');
if(products.length){const page=await get('/products/'+encodeURIComponent(products[0].id));assert.equal(page.r.status,200);assert(page.body.toString().includes('application/ld+json'));}
assert.equal((await get('/products/nonexistent-test-id')).r.status,404);
assert.equal((await get('/uploads/nonexistent-test-image.png')).r.status,404);
const robots=await get('/robots.txt');assert.equal(robots.r.status,200);
const sitemap=await get('/sitemap.xml');if(sitemap.r.status===503)console.warn('PUBLIC_SITE_URL is not configured; sitemap intentionally unavailable.');else{assert.equal(sitemap.r.status,200);assert(sitemap.body.toString().includes('<urlset'));}
assert.equal(errors,0,'One or more product media files missing');

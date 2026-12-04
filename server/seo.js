import db from './db.js';
const NAME='Lutwama Metal Works';
const DESCRIPTION='Custom gates, security doors, burglar proofing, metal furniture, roof trusses, car shades and container fabrication in Kampala, Uganda.';
const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const jsonScript=value=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
export function siteOrigin(){
  try {const url=new URL(process.env.PUBLIC_SITE_URL||process.env.RENDER_EXTERNAL_URL||'');return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password&&url.pathname==='/'&&!url.search&&!url.hash?url.origin:null;}catch{return null;}
}
function products(){return db.prepare('SELECT * FROM products WHERE is_active=1 ORDER BY name').all();}
function shape(r){return {...r,isQuoteBased:Boolean(r.is_quote_based),priceFormatted:r.price_formatted,materialGauge:r.material_gauge,fallbackIcon:r.fallback_icon,shortDescription:r.short_description,fullDescription:r.full_description,specifications:(()=>{try{return JSON.parse(r.specifications)||[];}catch{return [];}})()};}
export function publicProduct(id){const row=db.prepare('SELECT * FROM products WHERE id=? AND is_active=1').get(id);return row?shape(row):null;}
const productPath=id=>`/products/${encodeURIComponent(id)}`;
const imagePath=r=>/^\/(uploads|images\/products)\/[a-zA-Z0-9._-]+\.(png|jpg|jpeg|webp|gif)$/i.test(r.image||'')?r.image:null;
export function robots(){const origin=siteOrigin();return `User-agent: *\nDisallow: /admin\nDisallow: /api/\n${origin?`Sitemap: ${origin}/sitemap.xml\n`:''}`;}
export function sitemap(){const origin=siteOrigin();return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/',...products().map(p=>productPath(p.id))].map(p=>`<url><loc>${escapeHtml(origin+p)}</loc></url>`).join('')}</urlset>`;}
export function publicPage(template,pathname){
  const p=pathname.replace(/\/+$/,'')||'/';const admin=p==='/admin';const match=p.match(/^\/products\/([^/]+)$/);let row=null;
  if(match){try{row=publicProduct(decodeURIComponent(match[1]));}catch{}}
  const status=(p==='/'||admin||row)?200:404;
  const origin=siteOrigin();const canonical=origin&&status===200&&!admin?origin+(row?productPath(row.id):'/'):null;
  const title=row?`${row.name} | ${NAME}`:admin?`Administration | ${NAME}`:status===404?`Page not found | ${NAME}`:`${NAME} | Metal Fabrication in Kampala, Uganda`;
  const desc=row?(row.short_description||row.full_description||row.name).slice(0,240):DESCRIPTION;
  const image=row&&imagePath(row);
  const meta=`<title>${escapeHtml(title)}</title>\n<meta name="description" content="${escapeHtml(desc)}">\n<meta property="og:title" content="${escapeHtml(title)}">\n<meta property="og:description" content="${escapeHtml(desc)}">\n<meta property="og:type" content="${row?'product':'website'}">${canonical?`\n<link rel="canonical" href="${escapeHtml(canonical)}"><meta property="og:url" content="${escapeHtml(canonical)}">`:''}${image&&origin?`<meta property="og:image" content="${escapeHtml(origin+image)}">`:''}`;
  const data=row?{'@context':'https://schema.org','@type':'Product',name:row.name,description:desc,sku:row.id,category:row.category,...(canonical?{url:canonical}:{}),...(image&&origin?{image:origin+image}:{}),...(!row.is_quote_based&&row.price>0?{offers:{'@type':'Offer',priceCurrency:'UGX',price:row.price,...(canonical?{url:canonical}:{})}}:{})}:{'@context':'https://schema.org','@type':'LocalBusiness',name:NAME,description:DESCRIPTION,telephone:'+256705311635',address:{'@type':'PostalAddress',streetAddress:'Kibuye–Entebbe Road',addressLocality:'Kampala',addressCountry:'UG'},...(canonical?{url:canonical}:{})};
  // Real text and crawlable links in initial HTML; React replaces this fallback once booted.
  const links=()=>`<ul>${products().map(r=>`<li><a href="${escapeHtml(productPath(r.id))}">${escapeHtml(r.name)}</a></li>`).join('')}</ul>`;
  const content=admin?'':status===404?'<main><h1>Page not found</h1><a href="/">Return to catalogue</a></main>':row?`<main><h1>${escapeHtml(row.name)}</h1><p>${escapeHtml(row.full_description||desc)}</p>${image?`<img src="${escapeHtml(image)}" alt="${escapeHtml(row.name)}" width="320" loading="lazy">`:''}<p>${escapeHtml(row.price_formatted||'Request a quote')}</p><p>${escapeHtml(row.material_gauge)} ${escapeHtml(row.dimensions)} ${escapeHtml(row.finish)}</p><a href="/#quote-builder">Request a quote</a> <a href="/">Browse all products</a></main>`:`<main><h1>${NAME}</h1><p>${DESCRIPTION}</p><h2>Product catalogue</h2>${links()}<a href="/#quote-builder">Request a quote</a></main>`;
  const html=template.replace(/<title>[\s\S]*?<\/title>/i,'').replace(/<meta\s+(?:name="description"|property="og:[^"]+")[^>]*>/gi,'').replace('</head>',()=>`${meta}${!admin&&status===200?`<script type="application/ld+json">${jsonScript(data)}</script>`:'<meta name="robots" content="noindex, nofollow">'}</head>`).replace('<div id="root"></div>',()=>`<div id="root">${content}</div>`);
  return {status,private:admin,html};
}

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = path => fs.readFileSync('site/'+path,'utf8');
assert(!/adsbygoogle|google-adsense-account/.test(read('404.html')));
const guide = require('./spending-cases.json');
for (const [slug,g] of Object.entries(guide)) {
  const page=read('cards/'+slug+'.html');
  assert(page.includes('data-spending-case') && page.includes('/cards/'+g.peer+'.html'),slug);
  assert(!/NaN|undefined원/.test(page));
  if (!g.mileUnit) assert(g.spend.length===3 && g.spend.every((n,i)=>n>0 && n<=[30,50,100][i]));
}
const {quote}=require('../site/parking-math.js');
const {products}=require('../site/data/parking.json');
const product=id=>products.find(p=>p.id===id);
assert(products.every(p=>Number.isFinite(Date.parse(p.rateChecked))));
assert.equal(quote(product('jin'),5e7,365,new Set()).before,1500000);
assert.equal(quote(product('kiwic'),1e7,365,new Set(['kiwibank 체크카드'])).before,150000);
const rows=['2026-12-27','2026-12-28','2027-01-03'].map(until=>({dataset:{until},remove(){this.removed=true}}));
const section={querySelectorAll:()=>rows.filter(r=>!r.removed),querySelector(){return this.querySelectorAll()[0]}};
let now=Date.parse('2026-12-28T23:59:59+09:00'),tick;
vm.runInNewContext(read('reader.js'),{
  document:{querySelectorAll:()=>[],querySelector:()=>section},
  Date:class extends Date { static now(){return now} },
  setTimeout:fn=>{tick=fn}
});
assert.equal(section.querySelectorAll().length,2);
now+=1000;tick();assert.equal(section.querySelectorAll().length,1);
now+=6*86400000;tick();assert(section.textContent.includes('없습니다'));
console.log('404, card comparisons, parking rates and midnight expiry passed');

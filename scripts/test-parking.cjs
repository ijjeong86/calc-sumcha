const assert=require('node:assert/strict');
const {products}=require('../site/data/parking.json');
const {quote}=require('../site/parking-math.js');
assert.equal(new Set(products.map(p=>p.id)).size,products.length);
assert(products.length>=51);
const get=(id,days=30,keys=[])=>quote(products.find(p=>p.id===id),1e7,days,new Set(keys));
assert.equal(get('kbank').net,12586);
assert.equal(get('hb',365).before,410000);
assert.equal(get('ok').net,4589);
assert.equal(get('ok',30,['결제계좌','마케팅 동의']).net,18496);
assert.equal(get('woori',30,['첫거래']).options.length,0);
assert.equal(get('ez',365,['첫거래']).before,174932);
let cases=0;
for(const p of products){
  assert.equal(p.rates.at(-1)[0],0);
  assert.equal(new URL(p.source).protocol,'https:');
  const choices=new Set(p.bonus.map(b=>b[0]));
  for(const amount of [1,5e5,1e6,5e6,1e7,5e7,1e8,...p.rates.slice(0,-1).flatMap(([n])=>[-1,0,1].map(i=>n*1e4+i))]){
    for(const days of [1,30,365]){
      const q=quote(p,amount,days,choices);
      assert.equal(q.bands.reduce((t,b)=>t+b.principal,0),amount);
      assert(q.net>=0&&q.tax>=0&&q.net+q.tax===q.before);
      assert(q.effective+1e-9>=q.base&&q.effective<=q.best+1e-9);
      cases++;
    }
  }
}
console.log(cases,'balance and period checks passed');

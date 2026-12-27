const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {annualEstimate}=require('../site/reader.js');
const {availableProduct}=require('../site/parking-math.js');
assert.deepEqual(annualEstimate(6000,12,15000,.666667),{gross:48000,net:33000,recovery:4});
assert.equal(annualEstimate(1000,0,5000,1).net,-5000);
assert.equal(annualEstimate(667,6,15000,12).net,33024);
for(const args of [[100,13,0,1],[1,1,-1,1],[1,1,1,NaN],[1,1,1,-1]])assert.equal(annualEstimate(...args),null);
for(const p of require('../site/data/parking.json').products){
  if(!p.eventWindow)continue;
  const [start,end]=p.eventWindow;
  if(start)assert.equal(availableProduct(p,start),p);
  assert.equal(availableProduct(p,end),p);
  for(const date of ['2028-01-01',...(start?['2025-01-01']:[])]){
    const after=availableProduct(p,date);
    assert(!after.bonus.some(([k])=>k==='이벤트'));
    assert.equal(after.bonus.length,p.id==='bnk'?0:1);
  }
}
for(const name of ['salary','insurance']){
  const line=fs.readFileSync('site/'+name+'.html','utf8').match(/const npBase=[^;]+;/)[0];
  for(const [base,n] of [[0,0],[10000,410000],[3210987,3210000],[8000000,6590000]]){
    assert.equal(vm.runInNewContext(line+'npBase',{base,taxable:base,NP_MIN:410000,NP_MAX:6590000}),n);
  }
}
for(const category of ['cards','posts']){
  const dir='site/'+category;
  const files=fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&f!=='index.html');
  assert(files.length);
  for(const f of files){
    const html=fs.readFileSync(dir+'/'+f,'utf8');
    assert(html.includes('id="references"')&&html.includes('href="#references"'),f);
    assert(!html.includes('본문 자료 기준 undefined'),f);
    for(const [,data] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(data);
    if(category==='posts')assert(html.includes('data-reading='),f);
    else{
      const amount=Number(html.match(/data-amount="(\d+)"/)?.[1]);
      const fee=Number(html.match(/data-fee value="(\d+)"/)?.[1]);
      assert(annualEstimate(amount,12,fee,1),f);
      assert.equal(html.match(/class="annual-test"/g).length,1);
    }
  }
  console.log(category,files.length,'passed');
}

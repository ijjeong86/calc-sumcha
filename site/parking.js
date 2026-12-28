'use strict';
(async () => {
  const el = id => document.getElementById(id);
  const calc = !!el('product');
  const num = n => n.toLocaleString('ko-KR');
  const won = n => num(n)+'원';
  const pct = n => Number(n.toFixed(4))+'%';
  const short = n => n >= 1e8 && !(n%1e8) ? num(n/1e8)+'억원' : num(n/10000)+'만원';
  const quote = ParkingMath.quote;
  const query = new URLSearchParams(location.hash.startsWith("#amount=") ? location.hash.slice(1) : location.search);
  const response = await fetch('/data/parking.json?v=4',{cache:'no-cache'});
  if (!response.ok) throw Error('data');
  const {date,products:all} = await response.json();
  const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
  const products=all.map(p=>ParkingMath.availableProduct(p,today));
  const status = p => {
    const day = p.rateChecked || date;
    return '금리 자료 대조 '+day+(Date.parse(today)-Date.parse(day)>=7*86400000?' · 최신 금리 재확인 필요':'');
  };
  const keys = p => p.bonus.map(b=>b[0]);
  const types = [...new Set(products.flatMap(keys))].sort();
  const checked = new Set(query.getAll('bonus').filter(t=>types.includes(t)));
  const compact = s => s.toLowerCase().replace(/\s/g,'');
  el('scope').textContent = (Date.parse(today)-Date.parse(date)>=7*86400000?'금리 자료 대조 후 7일 이상 지났습니다. 최신 공시를 확인하세요. ':'')+date+' 자료 기준 · '+new Set(products.map(p=>p.bank)).size+'개 금융회사 '+products.length+'개 상품. 금융회사·Npay·빠꼼이 공개 자료에서 금리 구간을 확인한 상품만 비교합니다. 가입 기간이 지정된 이벤트는 신규 가입 기준으로 기간 밖이면 우대에서 제외합니다. 전수 목록이나 실시간 공시가 아니므로 가입 전 금융회사에서 금리와 판매 여부를 확인하세요.';
  el(calc?'calcLink':'compareLink').setAttribute('aria-current','page');
  if(calc){
    for(const p of [...products].sort((a,b)=>a.bank.localeCompare(b.bank,'ko')))
      el('product').add(new Option(p.bank+' · '+p.name,p.id));
    if(products.some(p=>p.id===query.get('id'))) el('product').value=query.get('id');
  }else for(const k of types) el('condition').add(new Option(k));
  if(/^[1-9]\d{0,12}$/.test(query.get('amount'))) el('amount').value=num(Number(query.get('amount')));
  if(/^\d+$/.test(query.get('days')) && +query.get('days')>0 && +query.get('days')<=365) el('days').value=query.get('days');
  function chips(id,target,values,format){
    for(const v of values){
      const b=document.createElement('button');
      b.textContent=format(v);
      b.dataset.value=v;
      b.onclick=()=>{el(target).value=num(v); render()};
      el(id).append(b);
    }
  }
  chips('sums','amount',[5e5,1e6,5e6,1e7,5e7,1e8],short);
  chips('period','days',[1,7,30,90,365],v=>v+'일');
  function options(){
    const item=calc && products.find(p=>p.id===el('product').value);
    if(calc) el('manual').hidden=!!item;
    const list=calc ? (item?keys(item):[]) : types;
    el('perks').hidden=!list.length;
    el('options').replaceChildren();
    for(const k of list){
      const label=document.createElement('label'), input=document.createElement('input');
      input.type='checkbox';
      input.checked=checked.has(k);
      input.onchange=()=>{if(input.checked) checked.add(k);else checked.delete(k);render()};
      label.append(input,k);
      el('options').append(label);
    }
  }
  function render(){
    const amount=Number(el('amount').value.replace(/\D/g,''));
    const days=+el('days').value;
    const rate=calc ? +el('rate').value : 0;
    const custom=calc && el('product').value==='custom';
    const href=(id='')=>{
      const params=new URLSearchParams({amount,days});
      if(id) params.set('id',id);
      checked.forEach(k=>params.append('bonus',k));
      return (calc?'/parking.html':'/parking-calculator.html')+'#'+params;
    };
    el(calc?'compareLink':'calcLink').href=href();
    for(const b of document.querySelectorAll('.p-chips button')) b.setAttribute('aria-pressed',+b.dataset.value===(b.parentElement.id==='sums'?amount:days));
    el('selected').textContent=document.querySelectorAll('#options :checked').length+'개 선택';
    el('results').innerHTML='';
    if(el('count')) el('count').textContent='';
    el('notice').textContent='';
    if(!amount||!Number.isInteger(days)||days<1||days>365||custom&&(!el('rate').value||rate<0||rate>100)){
      el('lead').textContent='예치금액은 1원 이상, 기간은 1~365일, 연 금리는 0~100%로 입력해 주세요.';
      return;
    }
    let items=calc ? products.filter(p=>p.id===el('product').value) : products;
    if(custom) items=[{bank:'',name:'직접 입력 · 연 '+pct(rate),rates:[[0,rate]],bonus:[]}];
    const fits=p=>(!p.cap||amount<=p.cap*10000)&&(!p.verifiedLimit||amount<=p.verifiedLimit*10000);
    if(items.some(p=>!fits(p))) el('notice').textContent='예치 한도 또는 확인된 금리 범위를 넘는 상품은 제외합니다. 지니 파킹통장은 5천만원, 금리 확인 범위가 1억원인 상품은 1억원까지만 비교합니다.';
    let rows=items.filter(fits).map(p=>({p,q:quote(p,amount,days,checked)}));
    if(!calc){
      const cond=el('condition').value, order=el('order').value;
      rows=rows.filter(({p,q})=>
        (!el('kind').value||p.kind===el('kind').value)&&
        (!el('cycle').value||p.pay===el('cycle').value)&&
        (!cond||(cond==='우대조건 없음'?!p.bonus.length:keys(p).includes(cond)||p.tags?.includes(cond)))&&
        (!el('guard').value||amount+q.before<=1e8)&&
        q[el('basis').value]+1e-9>=Number(el('floorRate').value)&&
        compact(p.bank+p.name).includes(compact(el('query').value))
      ).sort((a,b)=>b.q[order]-a.q[order]||b.q.effective-a.q.effective);
      el('count').textContent=rows.length+'개 상품';
      if(cond&&cond!=='우대조건 없음') el('notice').textContent+=' 조건 검색은 상품만 추립니다. 우대금리를 계산하려면 ‘내 우대조건 적용’을 선택하세요.';
    }
    if(!rows.length){
      el('lead').textContent=calc?(items[0].verifiedLimit?'초과분 금리가 확인되지 않아 '+short(items[0].verifiedLimit*10000)+'까지만 계산합니다. 금융회사에서 현재 금리를 확인해 주세요.':'이 상품의 예치 한도는 '+short(items[0].cap*10000)+'입니다.'):'조건에 맞는 상품이 없습니다. 금액이나 필터를 변경해 보세요.';
      return;
    }
    const {p,q}=rows[0];
    el('lead').innerHTML=`<span>${won(amount)} · ${days}일 예상 세후 이자</span><strong>${won(q.net)}</strong>
      <span>${custom?'':status(p)}</span><b>${calc?'':'1위 · '}${p.bank} ${p.name}</b><div>적용 연 ${pct(q.effective)} · 세전 ${won(q.before)} · 세금 ${won(q.tax)}</div>`;
    function detail(p,q){
      const periods=[...new Set([1,30,365,days])].sort((a,b)=>a-b);
      return `<div class="p-detail">
        <h3>예치 기간별 예상 이자 (원)</h3>
        <table><thead><tr><th>기간</th><th>세전</th><th>세금</th><th>세후</th></tr></thead><tbody>${periods.map(d=>{
          const x=quote(p,amount,d,checked);
          return `<tr class="${d===days?'p-active':''}"><th>${d}일</th><td>${num(x.before)}</td><td>${num(x.tax)}</td><td>${num(x.net)}</td></tr>`;
        }).join('')}</tbody></table>
        ${custom?'':`<h3>${p.whole?'잔액에 따른 전액 금리':'구간별 기본금리'}</h3>
        ${q.bands.map(b=>`<div class="p-line"><span>${b.lower?short(b.lower)+(p.whole?' 이상 ':' 초과 '):''}${isFinite(b.upper)?short(b.upper)+(p.whole?' 미만':' 이하'):b.lower?'':p.verifiedLimit?short(p.verifiedLimit*10000)+' 이하':'전액'} · 연 ${pct(b.rate)}</span><b>${won(b.principal)} 적용</b></div>`).join('')}
        <h3>${p.bonus.length?'우대금리 조건':'별도 우대금리 없음'}</h3>
        ${p.bonus.map(b=>`<p><b>${q.options.includes(b)?'✓ 적용':'미적용'} · ${b[0]} +${b[1]}%p</b> ${b[2]?short(b[2]*10000)+'까지':''} ${b[4]?b[4]+'일간':''} ${b[5]?'('+b[5]+' 필수)':''}<br>${b[3]}</p>`).join('')}
        <p>${status(p)}</p><p>${p.note||''}</p><p>${p.kind} · ${p.pay} 지급 · 예금자보호 대상</p>
        ${p.reviewUrl && p.reviewUrl!==p.source?`<p><a href="${p.reviewUrl}" target="_blank" rel="noopener">추가 대조 자료 ↗</a></p>`:""}
        <div class="p-line"><a href="${p.source}" target="_blank" rel="noopener">${p.source.includes('ppakkomi')?'빠꼼이 비교 자료':p.source.includes('naver.com')?'Npay 자료':'금융회사 자료'} ↗</a>
        ${calc?'':`<a href="${href(p.id)}">이 상품 계산하기 →</a>`}</div>`}
        </div>`;
    }
    el('results').innerHTML=calc?detail(p,q):rows.map(({p,q},i)=>`<details class="p-row"><summary>
        <span>${i+1} · ${p.bank} · ${p.pay} 지급 · ${status(p)}</span>
        <b>${p.name}</b><strong>${won(q.net)}</strong>
        <span>적용 ${pct(q.effective)} · 기본 ${pct(q.base)} · 최고 ${pct(q.best)} ${q.options.length?'· 우대 적용':''}</span>
        </summary>${detail(p,q)}</details>`).join('');
  }
  el('amount').oninput=e=>{
    const input=e.target, pos=input.selectionStart, digits=input.value.slice(0,pos).replace(/\D/g,'').length;
    const raw=input.value.replace(/\D/g,'').slice(0,13);
    input.value=raw?num(Number(raw)):'';
    let n=0,i=0;
    while(i<input.value.length&&n<digits) if(/\d/.test(input.value[i++])) n++;
    input.setSelectionRange(i,i);
    render();
  };
  document.querySelectorAll('.p-pane input:not(#amount),.p-pane select,#order').forEach(input=>input.oninput=()=>{
    if(input.id==='product'){checked.clear();options()}
    render();
  });
  el('clear').onclick=()=>location.assign(location.pathname);
  options();
  render();
})().catch(error=>{
  console.error(error);
  document.getElementById('lead').textContent='금리 자료를 불러오지 못했습니다. 새로고침해 주세요.';
});

'use strict';
function annualEstimate(amount, months, fee, price) {
  if (![amount,months,fee,price].every(Number.isFinite) || amount<=0 ||
      !Number.isInteger(months) || months<0 || months>12 ||
      fee<0 || fee>1e7 || !Number.isInteger(fee) || price<0 || price>1e4) return null;
  const gross=Math.round(amount*months*price);
  const monthly=amount*price;
  const recovery=fee===0?0:monthly?Math.ceil(fee/monthly):Infinity;
  return {gross,net:gross-fee,recovery};
}
if(typeof module!=='undefined')module.exports={annualEstimate};
if(typeof document!=='undefined'){
  const won=n=>n.toLocaleString('ko-KR')+'원';
  for(const panel of document.querySelectorAll('.annual-test')){
    const months=panel.querySelector('[data-months]'),fee=panel.querySelector('[data-fee]');
    const price=panel.querySelector('[data-price]'),out=panel.querySelector('output');
    const amount=Number(panel.dataset.amount);
    const draw=()=>{
      const n=Number(months.value), cost=fee.valueAsNumber;
      if(price && price.value==='' && !price.validity.badInput && fee.value && fee.validity.valid){
        const count=n*amount;
        out.textContent=count?`${count.toLocaleString('ko-KR')}${panel.dataset.unit} 기준 · 연회비 회수에 필요한 단위 가치 ${(Math.ceil(cost/count*100)/100).toLocaleString('ko-KR')}원`:'적립이 없을 때 순혜택 '+won(-cost);
        return;
      }
      const r=annualEstimate(amount,n,cost,price?price.valueAsNumber:1);
      if(!r){out.textContent='연회비는 0~1천만원 사이 정수, 단위 가치는 0~1만원 사이로 입력하세요.';return}
      const bold=document.createElement('strong');
      bold.textContent='연간 예상 순혜택 '+won(r.net);
      out.replaceChildren(bold,'혜택 환산액 '+won(r.gross)+' − 연회비 '+won(cost));
      if(cost>0)out.append(r.recovery<=12?' · 연회비 회수까지 '+r.recovery+'개월':' · 12개월 받아도 연회비 미만');
    };
    panel.addEventListener('input',draw);
    draw();
  }
  // 긴 비교표의 행은 문서에서만 접고 원본 데이터와 합계는 바꾸지 않습니다.
  for(const [i,table] of [...document.querySelectorAll('article[data-reading] .tablewrap table')].entries()){
    const body=table.tBodies[0];
    if(!body || !table.tHead || body.rows.length<5)continue;
    const rows=[...body.rows];
    if(rows.some(r=>r.cells.length!==table.tHead.rows[0].cells.length))continue;
    const labels=rows.map(r=>r.cells[0].textContent.trim());
    if(new Set(labels).size!==rows.length||labels.some(v=>!v||v.length>38||/합계|총계|소계/.test(v)))continue;
    const panel=document.createElement('div');
    panel.className='table-compare';
    const first=table.tHead.rows[0].cells[0].textContent.trim();
    const picks=['첫 번째','두 번째'].map((which,j)=>{
      const pick=document.createElement('select');
      pick.setAttribute('aria-label',`${i+1}번 표 ${which} ${first}${j===1?' (선택 사항)':''}`);
      pick.add(new Option(j?'추가 비교':'전체 행',''));
      labels.forEach((name,k)=>pick.add(new Option(name,String(k))));
      panel.append(pick);
      return pick;
    });
    const reset=document.createElement('button');reset.type='button';reset.textContent='전체 보기';
    function refresh(){
      const vals=picks.map(s=>s.value).filter(Boolean);
      rows.forEach((row,k)=>row.hidden=!!vals.length&&!vals.includes(String(k)));
      reset.disabled=!vals.length;
    }
    picks.forEach(p=>p.addEventListener('change',refresh));
    reset.onclick=()=>{picks.forEach(p=>p.value='');refresh()};
    panel.append(reset);refresh();table.parentElement.before(panel);
  }
}

// 페이지를 열어 둔 상태에서 한국 날짜가 바뀌는 경우도 처리합니다.
;(() => {
  if (typeof document==='undefined') return;
  const section = document.querySelector('.deal-now');
  if (!section) return;
  function expire() {
    const now = Date.now() + 32400000;
    const day = new Date(now).toISOString().slice(0,10);
    for (const row of section.querySelectorAll('[data-until]')) {
      if (row.dataset.until < day) row.remove();
    }
    if (!section.querySelector('[data-until]')) {
      section.textContent = '현재 표시할 행사가 없습니다. 아래 내용은 지난 행사와 이용 방법입니다.';
      return;
    }
    setTimeout(expire,86400000-now%86400000+100);
  }
  expire();
})();

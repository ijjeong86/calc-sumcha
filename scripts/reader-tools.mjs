// 본문 수치와 출처를 재사용합니다. 예시를 상품의 보장 수익으로 해석하지 않습니다.
const safe = x => String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number = n => n.toLocaleString('ko-KR');
export const toolsHead = '<link rel="stylesheet" href="/reader.css?v=2"><script defer src="/reader.js?v=1"></script>';
const issuer = /(^|\.)(shinhancard\.com|kbcard\.com|hyundaicard\.com|samsungcard\.com|lottecard\.co\.kr|wooricard\.com|hanacard\.co\.kr|nonghyup\.com|tossbank\.com|bccard\.com|kakaobank\.com|kbanknow\.com)$/;
export function references(items, date) {
  const groups = new Map();
  for(const item of items){
    const u = new URL(item.url);
    if(!['https:','http:'].includes(u.protocol)) throw Error('출처 URL 확인 필요');
    const host = u.hostname.replace(/^www\./,'');
    const kind = /(^|\.)law\.go\.kr$/.test(host)?'법령':
      /(^|\.)(go\.kr|korea\.kr|nps\.or\.kr|nhis\.or\.kr|bok\.or\.kr|kosaf\.go\.kr|fss\.or\.kr|hf\.go\.kr|work24\.go\.kr|hometax\.go\.kr|comwel\.or\.kr)$/.test(host)?'공공기관':
      issuer.test(host)?'금융회사':'참고 자료';
    if(!groups.has(kind)) groups.set(kind,[]);
    groups.get(kind).push(`<li><a href="${safe(item.url)}" target="_blank" rel="noopener">${safe(item.title)}</a> <small>${safe(host)}</small></li>`);
  }
  return `<section class="post-src" id="references"><h2>출처와 기준일</h2><p>본문 자료 기준 ${safe(date)} · 링크를 열면 원문으로 이동합니다.</p>${['법령','공공기관','금융회사','참고 자료'].filter(k=>groups.has(k)).map(k=>`<h3>${k}</h3><ul>${groups.get(k).join('')}</ul>`).join('')}</section>`;
}
const pointNames = {
  'bc-paybooc':'페이북 머니',
  'hana-paymoney-check':'네이버페이 포인트','kb-coupang-wow':'쿠팡캐시','kb-modu-check':'포인트리',
  'shinhan-deep-dream':'마이신한포인트','shinhan-deep-dream-check':'마이신한포인트',
  'hyundai-m':'M포인트','hyundai-zero-edition3-point':'M포인트'
};
export function unit(c){
  if(c.mileage?.kind==='direct') return '마일';
  if(c.slug.startsWith('hana-moving-')) return '하나머니';
  if(pointNames[c.slug])return pointNames[c.slug];
  const label = c.picking?.rewardLabel || '';
  return label.includes('포인트리')?'포인트리':/점|P$/.test(label)?'포인트':'원';
}
export function pointRows(c) {
  const u=unit(c);
  return c.picking.rows.map(([a,b,v,d])=>[a,b,u==='원'?v:String(v).replace(/^([\d,]+)원$/, '$1 '+u),d]);
}
export function reward(c) {
  const u=unit(c);
  if(u==='마일')return c.mileage.estimate;
  return number(c.picking.benefit)+(u==='원'?'원':' '+u);
}
export function annualTool(c, fee){
  const u=unit(c), mile=u==='마일', cash=u==='원', mpoint=u==='M포인트';
  const n=mile ? Number(c.mileage.estimate.replace(/[^\d]/g,'')) : c.picking.benefit;
  const spend=mile?1000000:c.picking.spend;
  if(!Number.isFinite(n)||!Number.isFinite(fee)||n<=0||spend<=0)throw Error('혜택 예시 확인 필요 '+c.slug);
  const prompt=c.slug==='kakao-moim-check'?'매번 300원을 받으면 연간 얼마일까?':mile?'마일을 얼마로 평가하면 연회비를 넘길까?':cash?(fee?'몇 달 할인받아야 연회비를 넘길까?':'자주 쓰는 달만 따지면 1년에 얼마일까?'):'쌓은 포인트를 실제로 쓰면 얼마나 남을까?';
  const value=mile?'':mpoint?'0.666667':'1';
  return `<section class="annual-test" data-amount="${n}" data-unit="${u}">
    <h2>${prompt}</h2>
    <p>${safe(c.name)} · ${mile?'국내 일반':'예시'} ${number(spend)}원 결제 → <b>${safe(reward(c))}</b></p>
    <div class="annual-fields">
      <label>같은 혜택을 받는 기간<select data-months>${Array.from({length:13},(_,i)=>`<option value="${i}"${i===12?' selected':''}>${i}개월</option>`).join('')}</select></label>
      <label>내 연회비 (원)<input type="number" min="0" max="10000000" step="1" data-fee value="${fee}"></label>
${cash?'':`<label>${mile?'1마일':u==='페이북 머니'?'1머니':'1점'}당 가치 (원)<input data-price type="number" min="0" max="10000" step="any" value="${value}" placeholder="직접 입력"></label>`}
    </div><output aria-live="polite"></output>
    <small>기본 연회비는 표시된 본인카드 최저액입니다. ${mpoint?'M포인트는 1.5점당 1 H-Coin 전환 기준으로 시작해요.':mile?'마일 가치는 사용할 항공권과 공제 마일에 맞게 입력하세요.':cash?'':u==='페이북 머니'?'기본값은 1머니당 1원을 가정합니다.':'기본값은 1점당 1원을 가정합니다.'} 월 예시를 선택한 횟수만큼 합산하고 연회비를 한 번 뺍니다. 나머지 달의 혜택은 0으로 보며 연간 한도·일회성 혜택·전월실적은 자동 판정하지 않습니다.</small>
    <noscript>연간 예상 가치는 월 혜택에 사용 개월 수와 단위 가치를 곱하고 연회비를 빼서 구합니다.</noscript></section>`;
}
export function cardFaq(c){
  const repeated = new Set(['이 예시에는 어떤 혜택이 들어갔나요?','계산할 때 어떤 점을 확인해야 하나요?','월별 한도는 어떻게 적용되나요?','한 달에 얼마나 할인받을까?','100만원 예시는 어떻게 계산했나요?']);
  return (c.faq||[]).map(f=>{
    if(!repeated.has(f.q))return f;
    const pay=c.picking?.rows?.[0]?.[0];
    const q=f.q.startsWith('이 예시')?`${pay || c.name} 외의 혜택도 예시에 포함됐나요?`:
      f.q.startsWith('월별')?`${c.name}의 월 한도는 어떻게 적용되나요?`:
      f.q.startsWith('한 달')?`${number(c.picking.spend)}원 결제 예시에서 어떤 할인을 받나요?`:
      f.q.startsWith('100만원')?`${c.name}로 100만원 결제할 때 마일 계산 기준은요?`:
      `${c.name} 혜택을 계산할 때 확인할 조건은요?`;
    return {...f,q};
  });
}
export function readingMode(p,cat){
  if (cat==='deals'||p.refresh) return ['deal','결제 전 확인할 내용','행사 기간과 대상 결제 수단은 판매처에서 다시 확인하세요.'];
  if (cat==='support')return ['apply','신청 전 확인할 내용','대상과 신청 기한은 해당 연도 모집 공고가 기준입니다.'];
  if (cat==='issue')return ['news','발표 내용과 해석','발표 당시 수치입니다. 다른 시점의 통계와 비교할 때 기준 기간을 맞춰 주세요.'];
  if (cat==='tax')return ['tax','공제·신고 기준','신고 연도와 소득 귀속연도를 구분하고 해당 연도 안내를 확인하세요.'];
  if (cat==='work')return ['work','급여·근무 조건','근로계약과 실제 근무 기간에 따라 적용 결과가 달라질 수 있습니다.'];
  if (cat==='home')return ['home','계약 전 확인할 내용','대출 조건과 주거 지원 요건은 지역과 계약 시점에 따라 다릅니다.'];
  return ['money','비교할 조건과 금액','상품 가입일의 금리와 과세 방식, 중도해지 조건을 함께 확인하세요.'];
}

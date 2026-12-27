// 같은 결제 패턴으로 두 장을 각각 쓸 때의 월 혜택. 실적과 당월 지출을 섞지 않는다.
const group = {
  cards:['kakao-moim-check','toss-moim-check'],
  pattern:'각각 모임통장으로 저녁 8시에 하루 한 번, 일반 음식점에서 10만원씩 결제해요. 다른 모임원의 한도 사용은 없다고 봅니다.',
  labels:['건당 300~3,000원','건당 500원, 월 5회'],
  calc:n=>[ [300*n,3000*n],500*Math.min(n,5) ],
  read:'10번 모이면 토스는 다섯 번까지만 지급해요. 카카오는 지급액이 무작위라 최저·최고 범위만 표시했어요. 점심 모임은 토스 식당 시간대에 들어가지 않아요.'
};
const flat='kbank-plus-check';
const plans={
  'check/kakao':{...group,tip:'개인 장보기에는 주말 캐시백이 있는 프렌즈, 모임 회비로 한 번에 5만원 이상 자주 결제할 때는 모임 체크카드를 먼저 살펴보세요.'},
  'check/toss':{...group,tip:'편의점·교통비는 개인 체크카드로, 여러 명이 나눠 쓰는 저녁 식비는 모임카드로 비교하세요. 모임카드 한도는 통장 단위예요.'},
  'check/kbank':{
    cards:[flat,'kakao-friends-check'],tip:'온라인 지출이 많다면 ONE의 캐시백 옵션을, 오프라인 장보기와 배달을 자주 이용하면 플러스의 특별 캐시백 조건을 확인하세요.',
    pattern:'전월 인정액 50만원, 평일마다 다른 날 이마트 매장에서 5만원씩 결제해요. 플러스 시즌2 적용 매장을 가정합니다.',
    labels:['기본 0.3% + 건당 1천원','평일 0.2%'],
    calc:n=>[n*300+Math.min(n*2000,20000),n*200],
    read:'한 번에 10만원을 쓰면 특별 캐시백은 1천원이에요. 서로 다른 날 5만원씩 결제하면 2천원이 돼요. 시즌 종료 시에는 기본 혜택부터 다시 비교하세요.'},
  'check/nh':{
    cards:['nh-haebom-check',flat],tip:'버스·지하철 이용이 중심이면 모두의카드, 온라인 쇼핑과 도서 구매가 많다면 해봄의 온라인 한도를 확인하세요.',
    pattern:'전월 인정액은 50만원으로 고정하고 G마켓에서 다른 날 5만원씩 직접 결제해요. 케이뱅크는 기본 혜택만 적용해요.',
    labels:['건당 2,500원, 월 8천원','기본 0.3%'],
    calc:n=>[Math.min(8000,n*5000),n*300],
    read:'해봄은 네 번째 결제에서 쇼핑 한도에 닿아요. 할인 대상 매출은 절반만 실적에 잡혀 다음 달 구간이 달라질 수 있어요.'},
  'check/woori':{
    cards:['woori-oha2-check',flat],tip:'스타벅스 사이렌오더를 자주 쓰면 T-WON의 한도를, 패션 쇼핑과 배달을 번갈아 쓰면 오하CHECK의 영역별 한도를 살펴보세요.',
    pattern:'전월 국내 인정액 50만원, 다른 날 무신사에서 5만원씩 직접 결제해요. 케이뱅크는 기본 캐시백만 적용해요.',
    labels:['건당 1천원, 쇼핑 월 4천원','기본 0.3%'],
    calc:n=>[Math.min(n*2000,4000),300*n],
    read:'오하는 2만원만 써도 한 건 상한에 닿아요. 전월 인정액이 20만~50만원 미만이면 이 표의 쇼핑 한도는 2천원으로 줄어들어요.'},
  'credit/bc':{
    cards:['bc-paybooc','hyundai-zero-edition3-discount'],tip:'대한항공 마일을 모으는 분은 에어 플러스의 결제월 보너스를, 현장에서 페이북 QR을 쓰는 분은 페이북카드의 적립 제외 조건을 확인하세요.',
    pattern:'전월 인정액 50만원, 특별 적립처가 아닌 국내 일반 가맹점에서 매번 10만원을 결제해요. BC는 페이북 QR, 현대는 일반 결제예요.',
    labels:['페이북 머니 1%','청구할인 0.8%'],
    calc:n=>[1000*n,800*n],
    read:'두 카드 모두 연회비 1만5천원 차감 전입니다. 페이북 머니를 1단위당 0.8원으로 쓰면 두 혜택의 가치가 같아요. 일반 IC 결제에는 BC 기본 적립이 없어요.'}
};
export function comparison(path,all){
  const p=plans[path];
  if(!p)return '';
  const cards=p.cards.map(slug=>all.find(c=>c.slug===slug));
  const first=path==='check/toss'?1:0;
  const fmt=n=>n.toLocaleString('ko-KR');
  const amounts=[3,5,10].map(p.calc);
  return `<section class="spend-guide" aria-label="월 지출 비교">
    <h2>어떤 결제에 유리할까요?</h2><p>${p.tip}</p>
    <h3>타사 카드와 월 지출별 비교</h3><p>${p.pattern}</p>
    <div class="tablewrap"><table><thead><tr><th scope="col">월 결제</th>${[first,1-first].map(i=>`<th scope="col"><a href="/cards/${cards[i].slug}.html">${cards[i].name}</a><small>${p.labels[i]}</small></th>`).join('')}</tr></thead>
    <tbody>${amounts.map((pair,j)=>`<tr><th scope="row">${[30,50,100][j]}만원</th>${[first,1-first].map(i=>`<td>${[pair[i]].flat().map(fmt).join('~')}${cards[i].slug==='bc-paybooc'?' 머니':'원'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p>${p.read}</p><small>2026. 12. 27. 기준 · 카드명에서 적용 조건과 원문을 확인하세요. <a href="/about.html#editorial">계산·검증 기준</a></small></section>`;
}

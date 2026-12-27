// 잔액 경계는 만원 단위, 연이율은 % 단위. 마지막 구간의 0은 상한 없음.
const ParkingMath = (() => {
  function quote(p, amount, days, choices) {
    const options = p.bonus.filter(([key,,,,,requires]) => choices.has(key) && (!requires || choices.has(requires)));
    let lower = 0;
    const bands = p.rates.map(([limit, rate]) => {
      const upper = limit ? limit * 10000 : Infinity;
      const principal = p.whole ? (amount >= lower && amount < upper ? amount : 0) :
        Math.max(0, Math.min(upper, amount) - lower);
      const band = {lower, upper, rate, principal};
      lower = upper;
      return band;
    });
    const base = bands.reduce((sum,b) => sum+b.rate*b.principal,0);
    const extra = options.reduce((sum,[,rate,limit,,duration]) =>
      sum + rate*Math.min(amount,limit ? limit*10000 : amount)*Math.min(days,duration || days)/days,0);
    const gross = (base+extra)*days/36500;
    const before = Math.round(gross);
    const net = Math.round(gross*0.846);
    const best = Math.max(...bands.map(b=>b.rate+p.bonus.reduce((sum,[,rate,limit]) =>
      sum+(!limit || limit*10000>b.lower ? rate : 0),0)));
    return {before,net,tax:before-net,base:base/amount,effective:(base+extra)/amount,best,bands,options};
  }
  function availableProduct(p,today) {
    const w=p.eventWindow;
    if(!w || (today>=w[0] && today<=w[1])) return p;
    return {...p,bonus:p.bonus.filter(([key])=>key!=='이벤트' && !(p.id==='bnk' && key==='마케팅 동의')),
      note:p.note+' · 이벤트 가입 기간 외로 우대 제외 ('+w[0]+' ~ '+w[1]+')'};
  }
  return {quote,availableProduct};
})();
if (typeof module !== 'undefined') module.exports = ParkingMath;

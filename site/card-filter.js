(() => {
  const panel = document.querySelector('#card-filter');
  const areas = {air:'항공권', oil:'주유', transit:'교통·택시', cafe:'카페', food:'외식·배달', store:'편의점', mart:'마트', shop:'쇼핑', phone:'통신', media:'구독·문화', bills:'공과금·생활', rent:'렌탈', health:'병원·약국', book:'교육·서점', pay:'간편결제', overseas:'해외', basic:'일반 결제'};
  const methods = {discount:'할인', per:'건당 할인', point:'적립', cash:'캐시백', waive:'수수료 면제'};
  const data = JSON.parse(document.querySelector('#card-facets').textContent);
  const normalize = s => s.toLowerCase().replace(/\s/g,'');
  const cards = [...document.querySelectorAll('.cgrid li')].map(el => {
    const slug = el.querySelector('a').pathname.split('/').pop().replace(/\.html$/, '');
    const rows = (data[slug] || []).map(([keys, method, note, limit]) => ({keys:keys.split(' '), method, note, limit}));
    const label = el.querySelector('.card-hook') || el.querySelector('.ctxt span:last-child');
    const cap = el.querySelector('.month-cap span');
    const travel = el.querySelector('[data-travel]')?.dataset.travel.split(' ') || [];
    return {el, travel, rows, label, cap, monthly:cap?.textContent, initial:label.textContent, text:normalize(el.textContent + slug + (travel.includes('korean') ? '스카이패스 SKYPASS' : ''))};
  });
  const url = new URL(location.href);
  const search = panel.querySelector('input');
  search.value = url.searchParams.get('q') || '';
  const state = {use:'', benefit:''};
  const matches = (row, use, benefit) => (!use || row.keys.includes(use)) &&
    (!benefit || row.method === benefit || (benefit === 'discount' && row.method === 'per'));
  const groups = [];
  for (const [key, labels] of [['use',areas],['benefit',methods]]) {
    const group = panel.querySelector('[data-key="'+key+'"]');
    const requested = url.searchParams.get(key);
    if (Object.hasOwn(labels, requested)) state[key] = requested;
    for (const [value, label] of [['','전체'], ...Object.entries(labels)]) {
      if (value && state[key] !== value && !cards.some(c => c.rows.some(r => key === 'use' ? r.keys.includes(value) : matches(r, '', value)))) continue;
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => {
        state[key] = state[key] === value ? '' : value;
        render();
      };
      group.append(button);
      groups.push({key, value, label, button});
    }
  }
  const travelNames = {korean:'대한항공 마일리지', direct:'항공 마일리지 직접 적립', transfer:'포인트 마일리지 전환', lounge:'공항 라운지 무료 이용', fees:'해외 결제 수수료 면제'};
  const travel = new Set((url.searchParams.get('travel') || '').split(',').filter(k => Object.hasOwn(travelNames,k)));
  const travelButtons = [];
  function toggled(key) {
    const next = new Set(travel);
    if (!key) return new Set();
    if (!next.delete(key)) {
      if (key==='direct') next.delete('transfer');
      if (key==='transfer') next.delete('direct');
      next.add(key);
    }
    return next;
  }
  const fits = (c, selected) => [...selected].every(k => c.travel.includes(k));
  for (const [key,label] of [['','전체'],...Object.entries(travelNames)]) {
    if (key && !travel.has(key) && !cards.some(c => c.travel.includes(key))) continue;
    const button = document.createElement('button');
    button.onclick = () => {
      const next = toggled(key);
      travel.clear();
      next.forEach(k => travel.add(k));
      render();
    };
    panel.querySelector('[data-key="travel"]').append(button);
    travelButtons.push({key,label,button});
  }
  panel.querySelector('#travel-row').hidden = travelButtons.length === 1;
  function render() {
    const {use,benefit} = state;
    const query = normalize(search.value);
    let count = 0;
    const found = cards.filter(c => c.text.includes(query));
    const subset = found.filter(c => fits(c,travel));
    const candidates = found.filter(c => !(use || benefit) || c.rows.some(r => matches(r,use,benefit)));
    for (const {key,label,button} of travelButtons) {
      const on = key ? travel.has(key) : !travel.size;
      const next = key && on ? travel : toggled(key);
      const n = candidates.filter(c => fits(c,next)).length;
      button.textContent = label + ' ' + n;
      button.setAttribute('aria-pressed',on);
      button.disabled = !!key && !on && !n;
    }
    for (const c of cards) {
      const row = c.rows.find(r => matches(r,use,benefit));
      c.el.hidden = !fits(c,travel) || !c.text.includes(query) || (!!(use || benefit) && !row);
      if (!c.el.hidden) count++;
      if (c.cap) c.cap.textContent = row && (use || benefit) && !c.travel.includes('direct') ? row.limit : c.monthly;
      c.label.textContent = row && (use || benefit) ? methods[row.method] + ' · ' + row.note : c.initial;
    }
    for (const section of document.querySelectorAll('.deal-group')) {
      section.hidden = !section.querySelector('.cgrid li:not([hidden])');
    }
    for (const {key,value,label,button} of groups) {
      const n = subset.filter(c => c.rows.some(r => matches(r,key==='use'?value:use,key==='benefit'?value:benefit))).length;
      button.setAttribute('aria-pressed',state[key]===value);
      button.textContent = label + ' ' + n;
      button.disabled = !n && !!value && state[key]!==value;
    }
    panel.querySelector('output').textContent = count ? '카드 '+count+'종' : '조건에 맞는 카드가 없어요. 다른 조건을 선택해 보세요.';
    panel.querySelector('small').textContent = travel.size ? '여행 조건을 함께 선택하면 모두 충족하는 카드만 보여요. 직접 적립과 포인트 전환은 바꿔 선택할 수 있어요.' : benefit==='per' ? '건별 결제 금액에 따라 할인이 달라지거나 한 건당 한도가 있는 카드예요.' : '등록된 혜택 기준이에요. 사용처와 혜택을 하나씩 선택해 보세요.';
    for (const [k,v] of Object.entries({...state,travel:[...travel].join(','),q:search.value.trim()})) {
      if (v) url.searchParams.set(k,v); else url.searchParams.delete(k);
    }
    history.replaceState(null,'',url);
    for (const a of document.querySelectorAll('.ciss a, .crumb a[href^="/cards/"]')) {
      const target = new URL(a.href);
      target.search = '';
      for (const key of ['use','benefit','travel','q']) if (url.searchParams.has(key)) target.searchParams.set(key,url.searchParams.get(key));
      a.href = target.href;
    }
  }
  panel.querySelector('.clear').onclick = () => {
    travel.clear();
    state.use = state.benefit = search.value = '';
    render();
  };
  search.addEventListener('input', render);
  render();
  panel.hidden = false;
})();

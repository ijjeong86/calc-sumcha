// 최근 5일 방문자 그래프 (사주노트 서버 카운터, 안 되면 무료 카운터 abacus.jasoncameron.dev)
// 같은 브라우저는 하루에 한 번만 셉니다. 서비스가 응답하지 않으면 위젯을 숨깁니다.
(function () {
  var box = document.getElementById("visit");
  if (!window.fetch) return;
  var NS = "calc-sumcha", BASE = "https://abacus.jasoncameron.dev";
  function day(o) { return new Date(Date.now() + 9 * 3600e3 - o * 864e5).toISOString().slice(0, 10); }
  var days = [4, 3, 2, 1, 0].map(day), today = days[4];
  var seen = false;
  try { seen = localStorage.getItem("calc-visit-day") === today; } catch (e) {}
  // 검색엔진 로봇·자동화 브라우저·링크 미리보기는 숫자만 보고 세지 않아요
  var BOT = /bot|crawl|spider|slurp|yeti|daum|bingpreview|headless|lighthouse|pagespeed|preview|scrap|facebookexternalhit|kakaotalk-scrap|whatsapp|telegram|python|curl|wget|playwright|puppeteer/i;
  if (navigator.webdriver || BOT.test(navigator.userAgent || "")) seen = true;
  // 첫 유입과 첫 클릭을 한국 날짜별로 구분해요. 원본 주소나 검색어는 전송하지 않아요.
  function channel() {
    const names = ['naver','blog','cafe','google','daum','bing','kakao','band','threads','instagram','facebook','youtube','saju','other','direct'];
    const tag = (new URLSearchParams(location.search).get('utm_source')||'').trim().toLowerCase();
    if(names.includes(tag)) return tag;
    if(tag==='kakaotalk') return 'kakao';
    if(tag==='naver_blog')return 'blog';
    let host='';
    try { host=new URL(document.referrer).hostname; } catch {}
    if(!host || /(^|\.)calc-sumcha\.com$/.test(host))return 'direct';
    const groups={blog:['blog.naver.com'],cafe:['cafe.naver.com'],naver:['naver.com','naver.me'],google:['google.com','google.co.kr','google.co.jp'],daum:['daum.net'],bing:['bing.com'],kakao:['kakao.com','kakaotalk.com'],band:['band.us'],threads:['threads.net','threads.com'],instagram:['instagram.com'],facebook:['facebook.com','fb.com'],youtube:['youtube.com','youtu.be'],saju:['saju-note.co.kr']};
    for(const [name,domains] of Object.entries(groups))if(domains.some(d=>host===d||host.endsWith('.'+d)))return name;
    return 'other';
  }
  function track(click){
    const date=day(0),key='calc-metrics-v1';
    let state;
    try{state=JSON.parse(localStorage.getItem(key));}catch{return;}
    if(!state||state.date!==date)state={date,src:channel()};
    const page=/^\/(index\.html)?$/.test(location.pathname)?'home':location.pathname.startsWith('/posts/deals/')?'deals':location.pathname.startsWith('/posts/')?'posts':location.pathname.startsWith('/cards')?'cards':'tools';
    function record(event){
      const params=new URLSearchParams({action:'calc-event',event,src:state.src,page});
      fetch('https://saju-note.co.kr/api/account?'+params,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
    }
    const visit=!state.visited,first=click&&!state.clicked;
    state.visited=true;
    if(click)state.clicked=true;
    try{localStorage.setItem(key,JSON.stringify(state));}catch{return;}
    if(visit)record('visit');
    if(click)record(first?'first':'click');
  }
  function measure(click){
    if(navigator.locks && navigator.locks.request)navigator.locks.request('calc-stats',()=>track(click)).catch(()=>{});
    else track(click);
  }
  if(!navigator.webdriver && !BOT.test(navigator.userAgent||'')){
    measure(false);
    function onLink(e){
      if(!e.isTrusted || (e.type==='auxclick' && e.button!==1))return;
      const a=e.target.closest && e.target.closest('a[href]');
      if(!a)return;
      const url=new URL(a.href,location.href);
      if(url.origin==='https://open.kakao.com' && url.pathname==='/o/gGi6hhRi')measure(true);
    }
    document.addEventListener('click',onLink,true);
    document.addEventListener('auxclick',onLink,true);
  }
  if(!box)return;
  // 1순위: 사주노트 서버의 방문자 카운터 → 안 되면 예전 무료 카운터(abacus)
  function fromOwn() {
    return fetch("https://saju-note.co.kr/api/account?action=visit&site=calc" + (seen ? "" : "&hit=1"))
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (j) { if (!j || !j.values || j.values.length !== 5) throw 0; return j.values; });
  }
  function req(path) {
    return fetch(BASE + path).then(function (r) { return r.ok ? r.json() : { value: 0 }; })
      .then(function (j) { return j && typeof j.value === "number" ? j.value : 0; })
      .catch(function () { return null; });
  }
  function fromAbacus() {
    return Promise.all(days.map(function (d, i) {
      return req((i === 4 && !seen ? "/hit/" : "/get/") + NS + "/v-" + d);
    })).then(function (vals) { if (vals[4] === null) throw 0; return vals; });
  }
  fromOwn().catch(fromAbacus).then(function (vals) {
    try { localStorage.setItem("calc-visit-day", today); } catch (e) {}
    draw(vals.map(function (v) { return v || 0; }));
  }).catch(function () {});              // 둘 다 안 되면 표시하지 않음

  function draw(vals) {
    var W = 230, H = 118, L = 22, R = 22, T = 30, B = 30;
    var max = Math.max.apply(null, vals.concat([1])), min = Math.min.apply(null, vals);
    var span = Math.max(max - min, max * 0.25, 1);
    var xs = vals.map(function (_, i) { return L + i * (W - L - R) / 4; });
    var ys = vals.map(function (v) { return T + (H - T - B) * (1 - (v - (max - span)) / span); });
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="display:block;max-width:100%;height:auto" role="img" aria-label="최근 5일 방문자 수">';
    for (var i = 0; i < 4; i++) {
      s += '<line x1="' + xs[i] + '" y1="' + ys[i] + '" x2="' + xs[i + 1] + '" y2="' + ys[i + 1] + '" class="v-line' + (i === 3 ? ' v-line-now' : '') + '" stroke="#1d6a56" stroke-opacity=".45" stroke-width="1.6"' + (i === 3 ? ' stroke-dasharray="3 3"' : '') + '/>';
    }
    vals.forEach(function (v, i) {
      var now = i === 4;
      s += '<text x="' + xs[i] + '" y="' + (ys[i] - 10) + '" class="v-num" font-size="11" font-weight="600" text-anchor="middle" fill="#1d6a56">' + v.toLocaleString("ko-KR") + '</text>';
      s += now ? '<circle cx="' + xs[i] + '" cy="' + ys[i] + '" r="5" class="v-dot-now" fill="#fff" stroke="#1d6a56" stroke-width="2.5"/>'
               : '<circle cx="' + xs[i] + '" cy="' + ys[i] + '" r="3.5" class="v-dot" fill="#1d6a56"/>';
      s += '<text x="' + xs[i] + '" y="' + (H - 8) + '" class="v-day' + (now ? ' v-day-now' : '') + '" font-size="10.5" text-anchor="middle" fill="#5d6b66">' + Number(days[i].slice(8)) + '</text>';
    });
    s += '</svg>';
    box.querySelector(".visit-chart").innerHTML = s;
    box.querySelector(".visit-today").textContent = "오늘 " + vals[4].toLocaleString("ko-KR") + "명";
    box.hidden = false;
  }
})();

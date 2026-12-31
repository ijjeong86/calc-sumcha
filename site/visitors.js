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
  var BOT = /bot|crawl|spider|slurp|yeti|monitoring|uptime|phantomjs|bingpreview|headless|lighthouse|pagespeed|preview|scrap|facebookexternalhit|kakaotalk-scrap|whatsapp|telegram|python|curl|wget|playwright|puppeteer/i;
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
    if(excluded())return;
    const date=day(0),key='calc-metrics-v1';
    let state;
    try{state=JSON.parse(localStorage.getItem(key));}catch{return;}
    if(!state||state.date!==date)state={date,src:channel()};
    const page=/^\/(index\.html)?$/.test(location.pathname)?'home':location.pathname.startsWith('/posts/deals/')?'deals':location.pathname.startsWith('/posts/')?'posts':location.pathname.startsWith('/cards')?'cards':'tools';
    function record(event){
      send({event,src:state.src,page});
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
  const pref='calc-stats-off';
  function excluded(){
    try{return localStorage.getItem(pref)==='1'}catch{return true}
  }
  const privacy=document.getElementById('stats-switch');
  if(privacy){
    function label(){privacy.textContent=excluded()?'이 브라우저 집계 다시 허용':'이 브라우저 통계에서 제외'}
    privacy.onclick=()=>{try{localStorage.setItem(pref,excluded()?'0':'1');label()}catch{privacy.textContent='저장공간을 사용할 수 없어 집계에서 제외됩니다.'}};
    label();
  }
  const skip=excluded()||location.hash==='#stats-settings'||navigator.webdriver||BOT.test(navigator.userAgent||'')||
    !/^(www\.)?calc-sumcha\.com$/.test(location.hostname);
  const canonical=document.querySelector('link[rel="canonical"]');
  const path=canonical?new URL(canonical.href,location.href).pathname:'/404.html';
  function send(fields){
    if(skip||excluded())return;
    const params=new URLSearchParams({action:'calc-event',...fields});
    fetch('https://saju-note.co.kr/api/account?'+params,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}).catch(()=>{});
  }
  // 한 탭에서 30분 이상 활동이 없거나 한국 날짜가 바뀌면 새 세션.
  let started=false,activeSince=null,total=0,sent=0,hadInput=false,session;
  function saveSession(){
    session.last=Date.now();
    try{sessionStorage.setItem('calc-session',JSON.stringify(session))}catch{}
  }
  function flush(){
    if(!started||!session||session.date!==day(0)||excluded())return;
    const now=performance.now();
    if(activeSince!==null){
      total=Math.min(1800000,total+now-activeSince);
      activeSince=document.hidden?null:now;
    }
    const seconds=Math.floor(total/1000)-sent;
    if(!seconds&&session.input&&session.engaged)return;
    sent+=seconds;
    session.duration+=seconds;
    const engaged=!session.engaged&&(session.views>=2||session.duration>=10);
    const input=!session.input&&hadInput;
    if(engaged)session.engaged=true;
    if(input)session.input=true;
    if(!seconds&&!engaged&&!input)return;
    saveSession();
    send({event:'activity',date:session.date,seconds,engaged:+engaged,input:+input});
  }
  function view(){
    if(started||document.hidden||excluded())return;
    started=true;
    activeSince=shownAt??performance.now();
    const date=day(0);
    try{session=JSON.parse(sessionStorage.getItem('calc-session'))}catch{}
    const start=!session||session.date!==date||Date.now()-session.last>=1800000;
    if(start)session={date,views:0,duration:0};
    session.views++;
    saveSession();
    function count(){
      if(excluded())return;
      let entry=false;
      try{
        entry=localStorage.getItem('calc-entry')!==date;
        localStorage.setItem('calc-entry',date);
        seen=localStorage.getItem('calc-visit-day')===date;
      }catch{return}
      send({event:'view',path,entry:+entry,start:+start,src:channel()});
      track(false);
      return counter();
    }
    if(navigator.locks?.request)navigator.locks.request('calc-stats',count).catch(()=>{});
    else count();
    flush();
    setTimeout(flush,Math.max(100,10100-(performance.now()-activeSince)));
  }
  let shownAt=null;
  if(!skip){
    function interact(e){
      if(!e.isTrusted||document.hidden||excluded())return;
      if(!hadInput){hadInput=true;view();flush()}
      if(e.type!=='click'&&e.type!=='auxclick')return;
      if(e.type==='auxclick'&&e.button!==1)return;
      const a=e.target.closest?.('a[href]');
      if(a&&new URL(a.href,location.href).href.split(/[?#]/)[0]==='https://open.kakao.com/o/gGi6hhRi')measure(true);
    }
    for(const type of ['pointerdown','keydown','wheel','touchstart','click','auxclick'])
      document.addEventListener(type,interact,{capture:true,passive:true});
    function visible(){
      if(document.hidden){flush();shownAt=null;return}
      if(started&&activeSince===null&&(session.date!==day(0)||Date.now()-session.last>=1800000)){
        started=false;total=sent=0;hadInput=false;
        days=[4,3,2,1,0].map(day);today=days[4];
      }
      if(shownAt===null)shownAt=performance.now();
      if(!started)setTimeout(()=>{if(shownAt!==null&&performance.now()-shownAt>=1490)view()},1500);
      else if(activeSince===null)activeSince=performance.now();
    }
    document.addEventListener('visibilitychange',visible);
    window.addEventListener('pagehide',()=>{flush();activeSince=null;shownAt=null});
    window.addEventListener('pageshow',visible);
    setInterval(()=>{if(!document.hidden)flush()},60000);
    visible();
  }else{
    seen=true;
    if(box)counter();
  }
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
  function counter(){
    return fromOwn().catch(fromAbacus).then(function (vals) {
    if(!seen)try { localStorage.setItem("calc-visit-day", today); } catch (e) {}
    if(box)draw(vals.map(function (v) { return v || 0; }));
  }).catch(function () {});              // 둘 다 안 되면 표시하지 않음

  }
  function draw(vals) {
    var W = 230, H = 118, L = 22, R = 22, T = 30, B = 30;
    var max = Math.max.apply(null, vals.concat([1])), min = Math.min.apply(null, vals);
    var span = Math.max(max - min, max * 0.25, 1);
    var xs = vals.map(function (_, i) { return L + i * (W - L - R) / 4; });
    var ys = vals.map(function (v) { return T + (H - T - B) * (1 - (v - (max - span)) / span); });
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="display:block;max-width:100%;height:auto" role="img" aria-label="최근 5일 방문 브라우저 수">';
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
    box.querySelector(".visit-today").textContent = "오늘 " + vals[4].toLocaleString("ko-KR") + "건";
    box.hidden = false;
  }
})();

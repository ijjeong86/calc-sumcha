// 공통 메뉴
(function () {
  const bar = document.querySelector(".topnav");
  if (!bar) return;
  const button = bar.querySelector(".nav-toggle");
  const groups = [...bar.querySelectorAll(".dd")];
  function closeGroups(except) {
    groups.forEach(group => { if (group !== except) group.open = false; });
  }
  function mobile(open) {
    bar.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
    if (!open) closeGroups();
  }
  button.addEventListener("click", () => mobile(!bar.classList.contains("open")));
  groups.forEach(group => group.addEventListener("toggle", () => {
    if (group.open) closeGroups(group);
  }));
  function dismiss(event) {
    if (!bar.contains(event.target)) mobile(false);
  }
  document.addEventListener("click", dismiss);
  document.addEventListener("focusin", dismiss);
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const open = groups.find(group => group.open);
    if (open) {
      open.open = false;
      open.querySelector("summary").focus();
    } else if (bar.classList.contains("open")) {
      mobile(false);
      button.focus();
    }
  });
  const narrow = matchMedia("(max-width: 940px)");
  narrow.addEventListener?.("change", () => mobile(false));
})();

// 예전 글꼴 미리보기 기록 지우기
try { sessionStorage.removeItem("fontPreview"); } catch (e) {}

// 밝은 화면 / 어두운 화면 전환 (처음엔 기기 설정을 따르고, 누르면 이 기기에 기억해요)
(function () {
  var bar = document.querySelector(".topnav");
  if (!bar) return;
  var root = document.documentElement, mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  var isDark = function () { var t = root.getAttribute("data-theme"); return t ? t === "dark" : !!(mq && mq.matches); };
  var SUN = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  var b = document.createElement("button");
  b.type = "button"; b.className = "theme-toggle";
  function paint() {
    var d = isDark();
    b.innerHTML = d ? SUN : MOON;
    b.setAttribute("aria-label", d ? "밝은 화면으로 바꾸기" : "어두운 화면으로 바꾸기");
    b.title = d ? "밝은 화면" : "어두운 화면";
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", d ? "#111614" : "#ffffff");
  }
  b.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    paint();
  });
  if (mq && mq.addEventListener) mq.addEventListener("change", function () { if (!root.getAttribute("data-theme")) paint(); });
  var tog = bar.querySelector(".nav-toggle");
  bar.insertBefore(b, tog || null);
  paint();
})();

// 즐겨찾기(★): 계산기·글·돈 달력 페이지 제목 옆 별을 누르면 이 기기(브라우저)에 저장돼요. 홈 계산기 목록 맨 위에 모여요.
(function () {
  var KEY = "favs", MAX = 24, mem = null;
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return mem || []; } }
  function save(list) { mem = list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  var path = location.pathname.replace(/\/index\.html$/, "/");
  var isHome = path === "/" || path === "";
  var h1 = document.querySelector("main h1, header h1, h1");
  var isPost = !!document.querySelector("main.post");
  var isTool = !!document.querySelector("#form, aside.result") || /\/(money-calendar|support|apptech|subscription)\.html$/.test(path);
  function title() {
    var t = (h1 ? h1.textContent : document.title).replace(/^\[[^\]]+\]\s*/, "").trim();
    if (isPost) t = t.split(/[:?]/)[0].trim();
    return t.length > 34 ? t.slice(0, 33) + "…" : t;
  }
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
  if (!isHome && h1 && (isPost || isTool)) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "fav-btn";
    var on = function () { return load().some(function (f) { return f.u === path; }); };
    var paint = function () { var o = on(); b.classList.toggle("on", o); b.setAttribute("aria-pressed", o); b.innerHTML = STAR + "<span>" + (o ? "즐겨찾기됨" : "즐겨찾기") + "</span>"; b.title = o ? "즐겨찾기에서 빼기" : "홈 화면 즐겨찾기에 추가"; };
    b.addEventListener("click", function () {
      var list = load().filter(function (f) { return f.u !== path; });
      var added = !on();
      if (added) list.unshift({ u: path, t: title(), k: isPost ? "post" : "calc" });
      save(list.slice(0, MAX)); paint();
      var t = document.createElement("div"); t.className = "share-toast on"; t.setAttribute("role", "status");
      t.textContent = added ? "즐겨찾기에 담았어요. 홈 화면 맨 위에서 볼 수 있어요" : "즐겨찾기에서 뺐어요";
      document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2200);
    });
    paint();
    h1.insertAdjacentElement("afterend", b);
  }
  if (isHome) {
    var groups = document.querySelector(".calc-groups"); if (!groups) return;
    var draw = function () {
      var old = groups.querySelector(".fav-group"); if (old) old.remove();
      var list = load();
      var g = document.createElement("div"); g.className = "calc-group fav-group";
      if (!list.length) { g.innerHTML = '<p class="fav-hint">' + STAR + ' 계산기나 글 옆 <b>☆</b>을 누르면 여기에 모여요.</p>'; groups.insertBefore(g, groups.firstChild); return; }
      g.innerHTML = '<h3>★ 내 즐겨찾기</h3><ul>' + list.map(function (f, i) {
        var t = String(f.t || "").replace(/[<>&"]/g, "");
        return '<li><a href="' + String(f.u).replace(/"/g, "") + '"><b>' + t + '</b></a><button type="button" class="fav-x" data-i="' + i + '" aria-label="' + t + ' 즐겨찾기에서 빼기">×</button></li>';
      }).join("") + "</ul>";
      groups.insertBefore(g, groups.firstChild);
    };
    groups.addEventListener("click", function (e) { var x = e.target.closest(".fav-x"); if (!x) return; var l = load(); l.splice(+x.dataset.i, 1); save(l); draw(); if (window.__paintMini) window.__paintMini(); });
    window.__drawFavs = draw;
    draw();
  }
})();

// 목록에서 바로 즐겨찾기: 홈 계산기 버튼·최신 글 카드·글 목록 카드에 작은 별을 붙여요 (글에 들어가지 않고 누를 수 있게)
(function () {
  var KEY = "favs", MAX = 24;
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function save(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/></svg>';
  function norm(href) { try { var u = new URL(href, location.href); return u.pathname; } catch (e) { return href; } }
  function short(t, post) { t = String(t || "").replace(/^\[[^\]]+\]\s*/, "").trim(); if (post) t = t.split(/[:?]/)[0].trim(); return t.length > 34 ? t.slice(0, 33) + "…" : t; }
  var items = [];
  document.querySelectorAll(".calc-group:not(.fav-group) li > a, ul.latest li > a, ul.cards li > a").forEach(function (a) {
    var li = a.parentElement, u = norm(a.getAttribute("href")), post = /\/posts\/[^/]+\.html$/.test(u);
    if (!post && !/\.html$/.test(u)) return;
    var b = a.querySelector("b"), t = short(b ? b.textContent : (a.querySelector("img") || {}).alt, post);
    var s = document.createElement("button"); s.type = "button"; s.className = "fav-mini" + (post ? "" : " in-pill");
    s.dataset.u = u; s.dataset.t = t; s.dataset.k = post ? "post" : "calc";
    li.classList.add("has-fav"); li.appendChild(s); items.push(s);
  });
  if (!items.length) return;
  function paint() { var set = {}; load().forEach(function (f) { set[f.u] = 1; });
    items.forEach(function (s) { var on = !!set[s.dataset.u]; s.classList.toggle("on", on); s.innerHTML = STAR; s.setAttribute("aria-pressed", on); s.setAttribute("aria-label", s.dataset.t + (on ? " 즐겨찾기에서 빼기" : " 즐겨찾기에 추가")); s.title = on ? "즐겨찾기에서 빼기" : "즐겨찾기"; }); }
  document.addEventListener("click", function (e) {
    var s = e.target.closest(".fav-mini"); if (!s) return; e.preventDefault(); e.stopPropagation();
    var l = load(), had = l.some(function (f) { return f.u === s.dataset.u; });
    l = l.filter(function (f) { return f.u !== s.dataset.u; });
    if (!had) l.unshift({ u: s.dataset.u, t: s.dataset.t, k: s.dataset.k });
    save(l.slice(0, MAX)); paint();
    if (window.__drawFavs) window.__drawFavs();
  }, true);
  window.__paintMini = paint;
  paint();
})();

// 글 썸네일을 못 불러오면 빈 상자 대신 색 상자로 보여요
document.querySelectorAll("ul.latest img, ul.cards img, .post-rel img").forEach(function (img) {
  function fail() { img.classList.add("img-fail"); img.removeAttribute("src"); img.alt = ""; }
  if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) fail(); else img.addEventListener("error", fail, { once: true });
});

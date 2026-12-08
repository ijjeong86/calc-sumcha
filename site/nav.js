// 메뉴: 휴대폰 ☰ 열고 닫기, 펼침 메뉴 하나만 열기, 바깥 누르면 닫기
(function () {
  var bar = document.querySelector(".topnav");
  if (!bar) return;
  var btn = bar.querySelector(".nav-toggle"), dds = bar.querySelectorAll(".dd");
  if (btn) btn.addEventListener("click", function () {
    var open = bar.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
    btn.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
  });
  dds.forEach(function (d) {
    d.addEventListener("toggle", function () {
      if (d.open) dds.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });
  document.addEventListener("click", function (e) {
    if (!bar.contains(e.target)) dds.forEach(function (d) { d.open = false; });
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { dds.forEach(function (d) { d.open = false; }); bar.classList.remove("open"); if (btn) btn.setAttribute("aria-expanded", "false"); }
  });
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
      if (!list.length) { g.innerHTML = '<p class="fav-hint">' + STAR + ' 자주 쓰는 계산기나 글에서 제목 아래 <b>즐겨찾기</b>를 누르면 여기에 모여요.</p>'; groups.insertBefore(g, groups.firstChild); return; }
      g.innerHTML = '<h3>★ 내 즐겨찾기</h3><ul>' + list.map(function (f, i) {
        var t = String(f.t || "").replace(/[<>&"]/g, "");
        return '<li><a href="' + String(f.u).replace(/"/g, "") + '"><b>' + t + '</b></a><button type="button" class="fav-x" data-i="' + i + '" aria-label="' + t + ' 즐겨찾기에서 빼기">×</button></li>';
      }).join("") + "</ul>";
      groups.insertBefore(g, groups.firstChild);
    };
    groups.addEventListener("click", function (e) { var x = e.target.closest(".fav-x"); if (!x) return; var l = load(); l.splice(+x.dataset.i, 1); save(l); draw(); });
    draw();
  }
})();

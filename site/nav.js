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

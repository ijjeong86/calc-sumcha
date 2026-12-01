// 공유 버튼: 계산기·글·돈 달력 페이지 아래에 붙어요.
// - 휴대폰: 기기 공유창(카카오톡·문자·밴드 등), PC: 링크 복사
// - 계산기: "결과 공유하기"는 지금 넣은 값을 주소에 담아 보내요. 받은 사람이 열면 같은 계산이 바로 떠요.
//   (#form 안의 id 있는 입력칸을 자동으로 담아요. 따로 상태가 있는 페이지는 window.SHARE_STATE = {get, set}을 정의해요)
// - 정부지원금 조회·앱테크처럼 개인 정보·기록이 담기는 페이지는 링크만 공유해요 (body에 data-share="link").
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var form = $("#form");
  var linkOnly = document.body.getAttribute("data-share") === "link" || /\/(support|apptech)\.html$/.test(location.pathname);
  var canState = !linkOnly && (!!window.SHARE_STATE || !!form);
  var SKIP = /^(usd|crate|base)$/; // 그날 환율처럼 받는 사람 쪽에서 새로 받아야 하는 값

  // ---------- 상태 담기·되살리기 ----------
  function fields() {
    if (!form) return [];
    return Array.prototype.filter.call(form.querySelectorAll("input[id],select[id],textarea[id]"), function (el) {
      return el.type !== "button" && el.type !== "submit" && el.type !== "file" && !SKIP.test(el.id);
    });
  }
  function changed(el) {
    if (el.type === "checkbox" || el.type === "radio") return el.checked !== el.defaultChecked;
    if (el.tagName === "SELECT") { var d = Array.prototype.find.call(el.options, function (o) { return o.defaultSelected; }) || el.options[0]; return d ? el.value !== d.value : true; }
    return el.value !== el.defaultValue;
  }
  function b64(s) { return btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64(s) { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return decodeURIComponent(escape(atob(s))); }
  function stateUrl() {
    var u = new URL(location.href); u.hash = "";
    u.search = "";
    if (window.SHARE_STATE) { try { u.searchParams.set("s", b64(JSON.stringify(window.SHARE_STATE.get()))); } catch (e) { } }
    else fields().forEach(function (el) {
      if (!changed(el)) return;
      u.searchParams.set(el.id, el.type === "checkbox" || el.type === "radio" ? (el.checked ? "1" : "0") : el.value);
    });
    return u.toString();
  }
  function cleanUrl() { var u = new URL(location.href); u.search = ""; return u.toString(); }
  function applyState() {
    var q = new URLSearchParams(location.search); if (!q.toString()) return false;
    if (window.SHARE_STATE && q.get("s")) { try { window.SHARE_STATE.set(JSON.parse(unb64(q.get("s")))); return true; } catch (e) { return false; } }
    if (!form) return false;
    var hit = false;
    fields().forEach(function (el) {
      if (!q.has(el.id)) return;
      var v = q.get(el.id);
      if (el.type === "checkbox" || el.type === "radio") el.checked = v === "1"; else el.value = v;
      el.dispatchEvent(new Event("change", { bubbles: true }));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      hit = true;
    });
    return hit;
  }

  // ---------- 알림 ----------
  function toast(msg) {
    var t = $(".share-toast"); if (!t) { t = document.createElement("div"); t.className = "share-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (ok, no) {
      var a = document.createElement("textarea"); a.value = text; a.style.position = "fixed"; a.style.opacity = "0"; document.body.appendChild(a); a.select();
      try { document.execCommand("copy") ? ok() : no(); } catch (e) { no(e); } a.remove();
    });
  }
  function title() { var h = $("h1"); return (h ? h.textContent.trim() : document.title) + " | 숨차의 경제노트"; }
  function resultText() {
    var big = $(".hero .big"), lab = $(".hero .lab, #heroLab");
    if (!big || !big.textContent.trim()) return "";
    return (lab ? lab.textContent.trim() + " " : "") + big.textContent.trim();
  }
  function share(withState) {
    var url = withState ? stateUrl() : cleanUrl();
    var r = withState ? resultText() : "";
    var text = r ? "계산해 보니 " + r + " 나왔어요. 내 숫자로도 바로 계산해 볼 수 있어요." : "";
    var mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
    if (navigator.share && mobile) {
      navigator.share({ title: title(), text: text, url: url }).catch(function () { });
      return;
    }
    copy((text ? text + "\n" : "") + url).then(function () {
      toast(withState ? "결과가 담긴 링크를 복사했어요. 카카오톡에 붙여 넣으세요" : "링크를 복사했어요. 카카오톡에 붙여 넣으세요");
    }, function () { prompt("아래 링크를 복사하세요", url); });
  }

  // ---------- 버튼 넣기 ----------
  function bar(kind) {
    var d = document.createElement("div");
    d.className = "share-bar" + (kind === "calc" ? " is-calc" : "");
    var msg = kind === "calc" ? "이 계산, 필요한 사람에게 보내 주세요"
      : kind === "post" ? "도움이 됐다면 필요한 사람에게 보내 주세요"
      : "필요한 사람에게 보내 주세요";
    d.innerHTML = '<p class="share-msg">' + msg + '</p><div class="share-btns">' +
      (kind === "calc" && canState ? '<button type="button" class="share-main" data-s="1"><span aria-hidden="true">↗</span> 결과 공유하기</button><button type="button" data-s="0">링크만 복사</button>'
        : '<button type="button" class="share-main" data-s="0"><span aria-hidden="true">↗</span> 공유하기</button>') +
      "</div>";
    d.addEventListener("click", function (e) { var b = e.target.closest("button[data-s]"); if (b) share(b.getAttribute("data-s") === "1"); });
    return d;
  }
  function mount() {
    var result = $("aside.result"), post = $("main.post");
    if (result) { result.appendChild(bar("calc")); }
    else if (post) {
      var after = $(".post-faq", post) || $("article.post-body", post);
      if (after) after.insertAdjacentElement("afterend", bar("post"));
    } else {
      var now = $("#monthList") || $("#now"); // 돈 달력
      if (now) now.insertAdjacentElement("afterend", bar("page"));
    }
  }

  mount();
  if (canState && location.search) {
    var done = applyState();
    // 환율·금리처럼 늦게 받아 오는 값이 화면을 다시 그리면 한 번 더 맞춰요
    if (done && !window.SHARE_STATE) setTimeout(applyState, 1500);
    if (done) { var chip = $("#exampleChip"); if (chip) chip.hidden = true; toast("보내 준 계산 결과를 불러왔어요"); }
  }
})();

// 홈택스 연말정산 간소화 PDF 불러오기
// - PDF는 방문자의 브라우저 안에서만 읽어요. 서버로 보내지 않아요.
// - pdf.js(cdnjs)를 버튼을 누를 때만 불러와요.
// - 국세청 '소득·세액공제 증명서류' 양식의 [항목] 제목과 '합계·인별합계금액' 줄을 읽어 계산기 칸(만원)에 넣어요.
(function (root) {
  "use strict";
  var PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  function num(s) { return +String(s).replace(/[^\d]/g, "") || 0; }

  // 페이지 글자 조각을 같은 높이끼리 묶어 줄로 만들어요
  function linesOf(items) {
    var rows = [];
    items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      var x = it.transform[4], y = it.transform[5];
      var r = null;
      for (var i = 0; i < rows.length; i++) if (Math.abs(rows[i].y - y) < 3) { r = rows[i]; break; }
      if (!r) { r = { y: y, parts: [] }; rows.push(r); }
      r.parts.push({ x: x, s: it.str });
    });
    rows.sort(function (a, b) { return b.y - a.y; });
    return rows.map(function (r) { r.parts.sort(function (a, b) { return a.x - b.x; }); return r.parts.map(function (p) { return p.s.trim(); }).join("  "); });
  }

  // 줄 목록(페이지별)을 읽어 항목별 금액(원)을 돌려줘요
  function parse(pages) {
    var out = { np: 0, hi: 0, ei: 0, cc: 0, dc: 0, cul: 0, mkt: 0, bus: 0, sub: 0, ps: 0, irp: 0, ins: 0, edu: 0, don: 0, rent: 0, medS: 0, medO: 0 };
    var found = {}, skipped = {}, year = null, self = null;
    var person = {}; // key: 섹션|주민번호앞자리 → 값 (페이지가 나뉘어도 한 번만 세요)
    var med = {};    // 주민번호앞자리 → {m, g, p, real}
    var sec = "";
    function put(key, val) { if (!(key in person) || val > person[key]) person[key] = val; }
    pages.forEach(function (lines) {
      var who = null;
      for (var i = 0; i < lines.length; i++) {
        var L = lines[i].replace(/합\s+계/g, "합계").replace(/총\s+합계/g, "총합계").replace(/인\s*별\s*합계\s*금\s*액/g, "인별합계금액"), m;
        if (!year && (m = L.match(/(20\d\d)년\s*귀속/))) year = +m[1];
        if ((m = L.match(/\[\s*([^\]]+?)\s*\]/))) sec = m[1].replace(/\s+/g, " ");
        if ((m = L.match(/(\d{6})-[\d*]/))) who = who || m[1];
        if (!sec) continue;
        // 첫 번째로 나오는 사람의 주민번호를 근로자 본인으로 봐요 (건강보험·국민연금 가입자)
        if (!self && who && /건강보험|국민연금|고용보험/.test(sec)) self = who;
        var p = who || "?";
        if (/^건강보험/.test(sec) && (m = L.match(/^\s*총합계\s+([\d,]+)/))) { put("hi|" + p, num(m[1])); continue; }
        if (/^국민연금/.test(sec) && (m = L.match(/^\s*총합계\s+([\d,]+)/))) { put("np|" + p, num(m[1])); continue; }
        if (/^고용보험/.test(sec) && (m = L.match(/^\s*합계\s+([\d,]+)\s*$/))) { put("ei|" + p, num(m[1])); continue; }
        if (/주택마련저축/.test(sec) && (m = L.match(/^\s*합계\s+([\d,]+)\s*$/))) { put("sub|" + p, num(m[1])); continue; }
        if (/보장성/.test(sec) && (m = L.match(/^\s*인별합계금액\s+([\d,]+)/))) { put("ins|" + p, num(m[1])); continue; }
        if (/^의료비/.test(sec)) {
          med[p] = med[p] || { m: 0, g: 0, c: 0, real: 0 };
          if ((m = L.match(/^\s*의료비\s*인별합계금액\s+([\d,]+)/))) med[p].m = Math.max(med[p].m, num(m[1]));
          else if ((m = L.match(/^\s*안경구입비\s*인별합계금액\s+([\d,]+)/))) med[p].g = Math.max(med[p].g, num(m[1]));
          else if ((m = L.match(/^\s*산후조리원\s*인별합계금액\s+([\d,]+)/))) med[p].c = Math.max(med[p].c, num(m[1]));
          continue;
        }
        if (/실손의료보험금/.test(sec) && (m = L.match(/^\s*인별합계금액\s+([\d,]+)/))) { med[p] = med[p] || { m: 0, g: 0, c: 0, real: 0 }; med[p].real = Math.max(med[p].real, num(m[1])); continue; }
        // 신용카드·직불카드·현금영수증: '집계' 표의 숫자 줄 (일반 전통시장 대중교통 문화체육 [주택임차료] 합계)
        if (/신용카드|직불카드|현금영수증/.test(sec) && /^\s*일반\s+전통시장/.test(L)) {
          var nums = (lines[i + 1] || "").match(/[\d,]+/g);
          if (nums && nums.length >= 5) {
            var v = nums.map(num), kind = /신용카드/.test(sec) ? "c" : "d";
            var extra = v.length >= 6 ? v[4] : 0; // 현금영수증 주택임차료
            put("card" + kind + "|" + sec + "|" + p, 1); // 표시만
            put("gen|" + sec + "|" + p, v[0] + extra);
            put("mkt|" + sec + "|" + p, v[1]);
            put("bus|" + sec + "|" + p, v[2]);
            put("cul|" + sec + "|" + p, v[3]);
          }
          continue;
        }
        if (/연금저축/.test(sec) && (m = L.match(/^\s*(?:인별)?합계(?:금액)?\s+([\d,]+)\s*$/))) { put("ps|" + p, num(m[1])); continue; }
        if (/퇴직연금/.test(sec) && (m = L.match(/^\s*(?:인별)?합계(?:금액)?\s+([\d,]+)\s*$/))) { put("irp|" + p, num(m[1])); continue; }
        if (/^교육비/.test(sec) && (m = L.match(/^\s*인별합계금액\s+([\d,]+)/))) { put("edu|" + p, num(m[1])); continue; }
        if (/^기부금/.test(sec) && (m = L.match(/^\s*인별합계금액\s+([\d,]+)/))) { put("don|" + p, num(m[1])); continue; }
        if (/월세/.test(sec) && (m = L.match(/^\s*(?:인별)?합계(?:금액)?\s+([\d,]+)\s*$/))) { put("rent|" + p, num(m[1])); continue; }
        if (!/소득기준 초과|건강보험|국민연금|고용보험|주택마련|보장성|의료비|실손|신용카드|직불카드|현금영수증|연금저축|퇴직연금|교육비|기부금|월세/.test(sec)) skipped[sec] = 1;
      }
    });
    Object.keys(person).forEach(function (k) {
      var f = k.split("|")[0], v = person[k];
      if (/^card/.test(f)) return;
      if (f === "gen") { if (/신용카드/.test(k)) out.cc += v; else out.dc += v; found[/신용카드/.test(k) ? "신용카드" : /직불/.test(k) ? "체크카드" : "현금영수증"] = 1; return; }
      out[f] += v;
      found[{ hi: "건강보험", np: "국민연금", ei: "고용보험", sub: "주택청약", ins: "보장성 보험", ps: "연금저축", irp: "IRP·퇴직연금", edu: "교육비", don: "기부금", rent: "월세", mkt: "전통시장", bus: "대중교통", cul: "문화체육" }[f] || f] = 1;
    });
    // 의료비: 본인·65세 이상·6세 이하는 한도 없는 칸, 그 밖의 가족은 700만원 한도 칸
    var y = year || new Date().getFullYear() - 1;
    Object.keys(med).forEach(function (p) {
      var d = med[p];
      var amt = d.m + Math.min(d.g, 500000) + Math.min(d.c, 2000000) - d.real;
      if (amt <= 0 && !d.m && !d.g) return;
      amt = Math.max(0, amt);
      var age = null;
      if (/^\d{6}$/.test(p)) { var yy = +p.slice(0, 2), full = yy + (yy > (y % 100) ? 1900 : 2000); age = y - full; }
      if (p === self || (age !== null && (age >= 65 || age <= 6))) out.medS += amt; else out.medO += amt;
      found["의료비"] = 1;
    });
    return { values: out, found: Object.keys(found), skipped: Object.keys(skipped), year: year };
  }

  function loadPdfjs() {
    if (root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
    return new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = PDFJS; s.async = true;
      s.onload = function () { root.pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER; ok(root.pdfjsLib); };
      s.onerror = function () { no(new Error("PDF 읽기 도구를 불러오지 못했어요")); };
      document.head.appendChild(s);
    });
  }

  function read(file, askPassword) {
    return loadPdfjs().then(function (lib) {
      return file.arrayBuffer().then(function (buf) {
        var task = lib.getDocument({ data: new Uint8Array(buf) });
        task.onPassword = function (update, reason) {
          var pw = askPassword(reason === 2);
          if (pw == null) { task.destroy(); return; }
          update(pw);
        };
        return task.promise;
      });
    }).then(function (doc) {
      var jobs = [];
      for (var i = 1; i <= doc.numPages; i++) jobs.push(doc.getPage(i).then(function (pg) { return pg.getTextContent(); }).then(function (tc) { return linesOf(tc.items); }));
      return Promise.all(jobs).then(function (pages) { doc.destroy(); return parse(pages); });
    });
  }

  var api = { parse: parse, linesOf: linesOf, read: read };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.YE_PDF = api;
})(typeof window !== "undefined" ? window : globalThis);

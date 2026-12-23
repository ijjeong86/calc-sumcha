import { existsSync } from "node:fs";
// posts 폴더의 글(.md)을 사이트 글 페이지로 바꿔 site/posts/ 에 만들고,
// 글 목록(site/posts/index.html)과 사이트맵(site/sitemap.xml)을 새로 만듭니다.
// GitHub Actions가 사이트를 올릴 때마다 실행해요.
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";

// ---------- 외부 패키지 없이 쓰는 간단한 YAML · 마크다운 변환기 ----------
function unq(v) {
  v = v.trim();
  if (v.startsWith('"')) { try { return JSON.parse(v); } catch { return v.slice(1, -1); } }
  if (v.startsWith("'") && v.endsWith("'")) return v.slice(1, -1).replace(/''/g, "'");
  return v;
}
function parseYaml(src) {
  const lines = src.split(/\r?\n/).filter(l => l.trim() && !l.trim().startsWith("#"));
  const out = {}; let i = 0;
  const ind = l => l.match(/^ */)[0].length;
  while (i < lines.length) {
    const m = lines[i].match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (!m) { i++; continue; }
    const [, key, rest] = m; i++;
    if (rest.trim()) { out[key] = unq(rest); continue; }
    const block = [];
    while (i < lines.length && ind(lines[i]) > 0) block.push(lines[i++]);
    if (!block.length) { out[key] = ""; continue; }
    if (block[0].trim().startsWith("- ")) {
      const arr = []; let cur = null;
      for (const b of block) {
        const t = b.trim();
        if (t.startsWith("- ")) {
          const body = t.slice(2); const km = body.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
          if (km && !body.startsWith('"')) { cur = { [km[1]]: unq(km[2]) }; arr.push(cur); }
          else { cur = null; arr.push(unq(body)); }
        } else if (cur) { const km = t.match(/^([A-Za-z_][\w-]*):\s*(.*)$/); if (km) cur[km[1]] = unq(km[2]); }
      }
      out[key] = arr;
    } else {
      const obj = {};
      for (const b of block) { const km = b.trim().match(/^([A-Za-z_][\w-]*):\s*(.*)$/); if (km) obj[km[1]] = unq(km[2]); }
      out[key] = obj;
    }
  }
  return out;
}
const escH = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function inline(t) {
  t = escH(t);
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a, h) => {
    const ext = /^https?:/.test(h) && !h.startsWith(SITE);
    return `<a href="${h.replace(/"/g, "&quot;")}"${ext ? ' target="_blank" rel="noopener"' : ""}>${a}</a>`;
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  return t;
}
const marked = { parseInline: inline };
function mdToHtml(md, onH2) {
  const L = md.replace(/\r\n/g, "\n").split("\n"); let i = 0, out = "";
  const isTable = k => /^\s*\|.*\|\s*$/.test(L[k] || "") && /^\s*\|[\s:|-]+\|\s*$/.test(L[k + 1] || "");
  const cells = l => l.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim());
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{2,4})\s+(.*)$/))) { const lv = m[1].length, txt = inline(m[2]); out += lv === 2 ? onH2(txt) : `<h${lv}>${txt}</h${lv}>\n`; i++; continue; }
    if (isTable(i)) {
      const hd = cells(L[i]); i += 2; let rows = "";
      while (i < L.length && /^\s*\|/.test(L[i])) { rows += `<tr>${cells(L[i]).map(c => `<td>${inline(c)}</td>`).join("")}</tr>`; i++; }
      out += `<div class="tablewrap"><table><thead><tr>${hd.map(c => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>\n`; continue;
    }
    if (/^\s*[-*]\s+/.test(l)) { let items = ""; while (i < L.length && /^\s*[-*]\s+/.test(L[i])) { items += `<li>${inline(L[i].replace(/^\s*[-*]\s+/, ""))}</li>`; i++; } out += `<ul>${items}</ul>\n`; continue; }
    if (/^\s*\d+[.)]\s+/.test(l)) { let items = ""; while (i < L.length && /^\s*\d+[.)]\s+/.test(L[i])) { items += `<li>${inline(L[i].replace(/^\s*\d+[.)]\s+/, ""))}</li>`; i++; } out += `<ol>${items}</ol>\n`; continue; }
    if (/^>\s?/.test(l)) { let q = []; while (i < L.length && /^>\s?/.test(L[i])) q.push(L[i++].replace(/^>\s?/, "")); out += `<blockquote><p>${inline(q.join(" "))}</p></blockquote>\n`; continue; }
    let para = [];
    while (i < L.length && L[i].trim() && !/^(#{2,4}\s|\s*[-*]\s|\s*\d+[.)]\s|>)/.test(L[i]) && !isTable(i)) para.push(L[i++].trim());
    out += `<p>${inline(para.join(" "))}</p>\n`;
  }
  return out;
}

const SITE = "https://calc-sumcha.com";
// 분류: 이름 → 주소(/posts/주소/), 소개, 관련 계산기
const CAT_INFO = [
  { name: "세금·연금", key: "tax", desc: "연말정산, 부가세, 자동차세, 퇴직연금처럼 해마다 바뀌는 세금과 연금 제도를 내 돈 기준으로 정리했어요.", calcs: [["/yearend.html", "연말정산 계산기"], ["/vat.html", "부가세 계산기"], ["/severance.html", "퇴직금 계산기"]] },
  { name: "월급·직장", key: "work", desc: "최저임금, 주휴수당, 퇴직금, 실업급여처럼 직장인과 알바가 꼭 알아야 할 월급 이야기를 모았어요.", calcs: [["/salary.html", "연봉 실수령액 계산기"], ["/insurance.html", "4대보험 계산기"], ["/freelance.html", "3.3% 계산기"], ["/hourly.html", "시급·주휴수당 계산기"], ["/unemployment.html", "실업급여 계산기"]] },
  { name: "대출·부동산", key: "home", desc: "대출 규제, 금리, 전월세, 중개수수료처럼 집과 대출에 관한 제도를 계산 예시와 함께 정리했어요.", calcs: [["/loan.html", "대출 이자 계산기"]] },
  { name: "예적금·투자", key: "money", desc: "예금·적금 금리, 복리, 절세 계좌까지 돈을 모으고 불리는 방법을 숫자로 비교했어요.", calcs: [["/savings.html", "예금·적금 이자 계산기"], ["/compound.html", "복리 계산기"]] },
  { name: "지원금·혜택", key: "support", desc: "근로장려금, 청년·출산 지원금처럼 신청해야 받는 정부 지원금의 조건과 금액을 정리했어요.", calcs: [["/support.html", "정부지원금 조회"]] },
  { name: "할인·쿠폰", key: "deals", desc: "해외직구·여행·패션·뷰티 쇼핑몰에서 할인 받는 방법과 카드 혜택을 정리했어요. 쿠폰을 쓰기 전에 면세 한도와 조건까지 같이 확인하세요.", calcs: [["/cards.html", "카드 혜택 계산기"], ["/customs.html", "해외직구 관세 계산기"], ["/subscription.html", "구독료 계산기"], ["/exchange.html", "환전 계산기"]], groups: ["오늘의 할인", "해외직구", "여행", "패션·뷰티", "구독 서비스", "카드 혜택"] },
  { name: "경제 이슈", key: "issue", desc: "기준금리, 환율, 새 경제 정책이 내 대출·예금·생활비에 어떤 영향을 주는지 풀어 썼어요.", calcs: [["/loan.html", "대출 이자 계산기"], ["/savings.html", "예금·적금 이자 계산기"]] },
];
const CATS = Object.fromEntries(CAT_INFO.map(c => [c.name, c.key]));

// ---------- 공통 틀: car.html에서 머리말·광고·메뉴·바닥글을 가져와요 ----------
const tpl = await readFile("site/car.html", "utf8");
const abs = s => s.replace(/(href|src)="(?!https?:|#|\/|mailto:|tel:|data:)([^"]+)"/g, '$1="/$2"');
const headRaw = tpl.split("</head>")[0].replace(/<!-- calc-ld -->[\s\S]*?<!-- \/calc-ld -->\n?/, ""); // 계산기 구조화 데이터는 글에 넣지 않아요
const rails = abs(tpl.split("<body>\n")[1].split('<div class="wrap">')[0]);
const navRaw = tpl.match(/<div class="topnav">[\s\S]*?<\/nav><\/div>/)[0];
const bottomStart = tpl.indexOf("  <!-- [쿠팡파트너스 상품 자리]");
const noteEnd = tpl.indexOf("</p>", tpl.indexOf('id="coupangNote"')) + 4;
const bottom = abs(tpl.slice(bottomStart, noteEnd));
const tail = abs(tpl.slice(tpl.indexOf('<div class="visit"')));
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function head({ title, desc, url, image, extra = "" }) {
  let h = headRaw;
  h = h.replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`);
  h = h.replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`);
  h = h.replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`);
  h = h.replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`);
  h = h.replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`);
  h = h.replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`);
  h = h.replace(/(<meta property="og:image" content=")[^"]*/, `$1${image}`);
  h = h.replace(/(<meta property="og:type" content=")[^"]*/, `$1article`);
  return abs(h) + extra + "\n</head>\n<body>\n";
}
function nav(current) {
  let n = abs(navRaw.replace(/ aria-current="page"/g, "").replace(/ class="is-current"/g, ""));
  if (current) n = n.replace(`href="/posts/${current}/"`, `href="/posts/${current}/" aria-current="page"`);
  return n;
}
const coupangScript = `<script>(function(){var s=document.getElementById("adCoupang");if(s&&s.children.length)document.getElementById("coupangNote").hidden=false;})();</script>\n`;

// ---------- 글 읽기 ----------
async function listMd() {
  const out = [];
  for (const dir of ["posts", "."]) {
    let names = [];
    try { names = await readdir(dir); } catch { continue; }
    for (const n of names) {
      if (!n.endsWith(".md") || ["readme.md", "claude.md"].includes(n.toLowerCase())) continue;
      out.push(dir === "." ? n : `${dir}/${n}`);
    }
  }
  return out;
}
function parse(src, file) {
  const m = src.replace(/^﻿/, "").match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!m) throw new Error(`${file}: 맨 위 --- 정보 칸이 없어요`);
  const meta = parseYaml(m[1]);
  for (const k of ["title", "slug", "category", "date"]) if (!meta[k]) throw new Error(`${file}: ${k} 칸이 비었어요`);
  meta.date = String(meta.date instanceof Date ? meta.date.toISOString().slice(0, 10) : meta.date);
  if (meta.updated) meta.updated = String(meta.updated instanceof Date ? meta.updated.toISOString().slice(0, 10) : meta.updated);
  meta.slug = String(meta.slug).toLowerCase().replace(/[^a-z0-9-]/g, "-");
  // 할인·쿠폰 글처럼 주기적으로 고치는 글(refresh:)은 제목 앞에 [YYYY년 M월]을 붙여요
  if (meta.refresh) { const [y, mo, dd] = (meta.updated || meta.date).split("-"); meta.title = meta.refresh === "daily" ? `[${+mo}월 ${+dd}일] ${meta.title}` : `[${y}년 ${+mo}월] ${meta.title}`; }
  meta.body = m[2];
  meta.file = file;
  return meta;
}

// ---------- 본문 변환 ----------
function renderBody(md) {
  const toc = []; let n = 0;
  const html = mdToHtml(md, txt => { n++; const id = `s${n}`; toc.push({ id, text: txt.replace(/<[^>]+>/g, "").replace(/^\d+[.)]\s*/, "") }); return `<h2 id="${id}">${txt}</h2>\n`; });
  return { html, toc };
}
const fmtDate = d => { const [y, mo, da] = d.split("-"); return `${y}년 ${Number(mo)}월 ${Number(da)}일`; };

// ---------- 글 페이지 ----------
function pagePost(p, all) {
  const url = `${SITE}/posts/${p.slug}.html`;
  const { html, toc } = renderBody(p.body);
  const plain = p.body.replace(/[#|*>\-\[\]()`]/g, "");
  const mins = Math.max(1, Math.round(plain.length / 500));
  const faq = Array.isArray(p.faq) ? p.faq : [];
  const sources = Array.isArray(p.sources) ? p.sources : [];
  const related = all.filter(x => x.slug !== p.slug && x.category === p.category).concat(all.filter(x => x.slug !== p.slug && x.category !== p.category)).slice(0, 4);
  const ld = [{
    "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description || "",
    datePublished: p.date, dateModified: p.updated || p.date, author: { "@type": "Person", name: "숨차" },
    publisher: { "@type": "Organization", name: "숨차의 경제노트" }, mainEntityOfPage: url
  }];
  if (faq.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faq.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  const extra = `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
  const image = p.image ? `${SITE}/${String(p.image).replace(/^\//, "")}` : `${SITE}/og-site.png`;
  const catSlug = CATS[p.category] || "issue";
  let s = head({ title: p.title, desc: p.description || p.title, url, image, extra }) + rails;
  s += `<div class="wrap">\n${nav(catSlug)}\n<main class="post">\n`;
  s += `<nav class="crumb" aria-label="위치"><a href="/posts/">정보 글</a> › <a href="/posts/${catSlug}/">${esc(p.category)}</a></nav>\n`;
  s += `<h1>${esc(p.title)}</h1>\n<p class="post-meta">${fmtDate(p.date)} 작성${p.updated ? ` · ${fmtDate(p.updated)} 수정` : ""} · ${mins}분 읽기</p>\n`;
  if (p.lead) s += `<p class="post-lead">${esc(p.lead)}</p>\n`;
  if (Array.isArray(p.summary) && p.summary.length) s += `<section class="post-sum"><h2 class="sum-h">3줄 요약</h2><ul>${p.summary.map(x => `<li>${marked.parseInline(String(x))}</li>`).join("")}</ul></section>\n`;
  if (Array.isArray(p.deals) && p.deals.length) s += `<section class="deal-now post-body"><h2>지금 진행 중인 행사 <small>${fmtDate(p.updated || p.date)} 확인</small></h2><div class="tablewrap"><table><tr><th>행사</th><th>기간</th><th>내용</th></tr>${p.deals.map(d => `<tr><td>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="${d.sponsored === "true" ? "sponsored " : ""}noopener">${esc(d.name)}</a>` : esc(d.name)}</td><td>${esc(d.period || "")}</td><td>${marked.parseInline(String(d.note || ""))}</td></tr>`).join("")}</table></div></section>\n`;
  if (p.calc && p.calc.url) s += `<a class="post-cta" href="${esc(p.calc.url)}"><span>${esc(p.calc.label || "계산기로 바로 계산하기")}</span><b>→</b></a>\n`;
  if (toc.length > 1) s += `<nav class="post-toc" aria-label="목차"><b>목차</b><ol>${toc.map(t => `<li><a href="#${t.id}">${t.text}</a></li>`).join("")}</ol></nav>\n`;
  s += `<!-- [글 광고 자리] 애드센스 승인 후 광고 코드를 아래 칸 안에 넣어요 -->\n<div class="ad-slot" id="adPost"></div>\n`;
  s += `<article class="post-body">\n${html}</article>\n`;
  if (p.calc && p.calc.url) s += `<a class="post-cta" href="${esc(p.calc.url)}"><span>${esc(p.calc.label || "계산기로 바로 계산하기")}</span><b>→</b></a>\n`;
  if (faq.length) s += `<section class="post-faq"><h2>자주 묻는 질문</h2>${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${marked.parseInline(String(f.a))}</p></details>`).join("")}</section>\n`;
  if (sources.length) s += `<section class="post-src"><h2>참고한 자료</h2><ol>${sources.map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a></li>`).join("")}</ol></section>\n`;
  if (Array.isArray(p.log) && p.log.length) s += `<section class="post-log"><h2>업데이트 내역</h2><ul>${p.log.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>\n`;
  if (related.length) s += `<section class="post-rel"><h2>함께 보면 좋은 글</h2><ul>${related.map(r => `<li><a href="/posts/${r.slug}.html">${r.image ? `<img class="card-img" src="${esc(sq(r.image))}" alt="${esc(r.title)}" loading="lazy" width="300" height="300">` : ""}<span class="rel-cat">${esc(r.category)}</span>${esc(r.title)}</a></li>`).join("")}</ul></section>\n`;
  const REF = { daily: "매일", weekly: "매주", biweekly: "2주마다", monthly: "매달", quarterly: "석 달마다" };
  s += p.refresh
    ? `<p class="post-note">이 글은 ${fmtDate(p.updated || p.date)} 기준 각 쇼핑몰·카드사 공식 안내를 바탕으로 정리했고, ${REF[p.refresh] || "주기적으로"} 다시 확인해 고쳐요. 행사와 쿠폰은 예고 없이 바뀌거나 일찍 끝날 수 있으니 결제 전에 공식 페이지에서 한 번 더 확인하세요.</p>\n`
    : `<p class="post-note">이 글은 ${fmtDate(p.updated || p.date)} 기준 공개된 법령과 공식 안내를 바탕으로 정리했어요. 세법과 제도는 바뀔 수 있으니 실제 신고·신청 전에는 국세청 등 공식 기관에서 한 번 더 확인하세요.</p>\n`;
  s += `</main>\n${bottom}\n</div>\n${coupangScript}${tail}`;
  return s;
}

// 목록용 정사각 썸네일(-sq.jpg)이 있으면 그걸 써요
function sq(img) { const s = String(img).replace(/\.(jpg|png|webp)$/, "-sq.$1"); return existsSync("site" + (s.startsWith("/") ? s : "/" + s)) ? s : img; }
// ---------- 글 목록 (전체 + 분류별) ----------
const card = p => `<li><a href="/posts/${p.slug}.html">${p.image ? `<img class="card-img" src="${esc(sq(p.image))}" alt="${esc(p.title)}" loading="lazy" width="300" height="300">` : ""}<span class="rel-cat">${esc(p.category)}</span><b>${esc(p.title)}</b>${p.description ? `<span class="card-desc">${esc(p.description)}</span>` : ""}<span class="card-date">${fmtDate(p.updated || p.date)}</span></a></li>`;
function chips(all, cur) {
  return `<nav class="cat-chips" aria-label="분류"><a href="/posts/"${cur ? "" : ' aria-current="page"'}>전체 ${all.length}</a>${CAT_INFO.map(c => `<a href="/posts/${c.key}/"${cur === c.key ? ' aria-current="page"' : ""}>${esc(c.name)} ${all.filter(p => p.category === c.name).length}</a>`).join("")}</nav>\n`;
}
function pageIndex(all) {
  const url = `${SITE}/posts/`;
  let s = head({ title: "정보 글 | 숨차의 경제노트", desc: "세금·연금, 월급·직장, 대출·부동산, 예적금·투자, 지원금, 경제 이슈까지 계산기와 함께 보면 좋은 돈 정보 모음", url, image: `${SITE}/og-site.png` }) + rails;
  s += `<div class="wrap">\n${nav("")}\n<main class="post-list">\n<h1>정보 글</h1>\n<p class="post-lead">정부 제도가 바뀔 때마다 내 돈이 어떻게 달라지는지 정리했어요. 글마다 관련 계산기로 바로 이어져요.</p>\n`;
  s += chips(all, "");
  s += `<ul class="cards">${all.map(card).join("")}</ul>\n`;
  s += `</main>\n${bottom}\n</div>\n${coupangScript}`;
  // 예전 주소(/posts/#분류)로 들어오면 분류 페이지로 보내요
  s += `<script>(function(){var m={tax:"tax",work:"work",money:"money",car:"tax",life:"support",home:"home",support:"support",issue:"issue"},h=location.hash.slice(1);if(m[h])location.replace("/posts/"+m[h]+"/");})();</script>\n`;
  s += tail;
  return s;
}
function pageCat(c, all) {
  const url = `${SITE}/posts/${c.key}/`;
  const list = all.filter(p => p.category === c.name);
  let s = head({ title: `${c.name} 정보 | 숨차의 경제노트`, desc: c.desc, url, image: `${SITE}/og-site.png` }) + rails;
  s += `<div class="wrap">\n${nav(c.key)}\n<main class="post-list">\n<nav class="crumb" aria-label="위치"><a href="/posts/">정보 글</a> › ${esc(c.name)}</nav>\n<h1>${esc(c.name)}</h1>\n<p class="post-lead">${esc(c.desc)}</p>\n`;
  if (c.calcs.length) s += `<div class="cat-calcs">${c.calcs.map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join("")}</div>\n`;
  s += chips(all, c.key);
  if (c.groups && list.length) { // 할인·쿠폰: 묶음(group)별로 나눠 보여 줘요
    const gs = c.groups.concat(list.some(p => !c.groups.includes(p.group)) ? ["기타"] : []);
    s += `<nav class="deal-jump" aria-label="묶음">${gs.filter(g => list.some(p => (c.groups.includes(p.group) ? p.group : "기타") === g)).map((g, i) => `<a href="#g${i}">${esc(g)}</a>`).join("")}</nav>\n`;
    gs.forEach((g, i) => { const l = list.filter(p => (c.groups.includes(p.group) ? p.group : "기타") === g); if (l.length) s += `<section class="deal-group" id="g${i}"><h2>${esc(g)}</h2><ul class="cards">${l.map(card).join("")}</ul></section>\n`; });
  } else
  s += list.length ? `<ul class="cards">${list.map(card).join("")}</ul>\n` : `<p class="cards-empty">이 분류의 글은 곧 올라와요. 다른 분류 글을 먼저 둘러보세요.</p>\n`;
  s += `</main>\n${bottom}\n</div>\n${coupangScript}${tail}`;
  return s;
}

// ---------- 사이트맵 ----------
async function sitemap(all) {
  const pages = (await readdir("site")).filter(n => n.endsWith(".html") && !n.startsWith("google") && n !== "404.html");
  const pri = { "index.html": "1.0", "yearend.html": "0.9", "salary.html": "0.9", "savings.html": "0.9", "loan.html": "0.9", "car.html": "0.9", "margin.html": "0.9", "severance.html": "0.9", "hourly.html": "0.9", "vat.html": "0.9", "unemployment.html": "0.9", "compound.html": "0.9", "exchange.html": "0.9", "support.html": "0.9", "customs.html": "0.9", "apptech.html": "0.9", "subscription.html": "0.9", "money-calendar.html": "0.9", "insurance.html": "0.9", "freelance.html": "0.9", "car-tax.html": "0.9", "cards.html": "0.9" };
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  // 계산기·소개 페이지는 매번 오늘 날짜를 넣으면 구글이 lastmod를 믿지 않게 돼요. 실제로 파일이 바뀐 날(git 기록)만 넣고, 모르면 비워 둬요.
  const { execSync } = await import("node:child_process");
  const gitDate = n => { try { return execSync(`git log -1 --format=%cs -- site/${n}`, { encoding: "utf8" }).trim(); } catch { return ""; } };
  const lm = d => d ? `<lastmod>${d}</lastmod>` : "";
  const newest = all.reduce((m, p) => ((p.updated || p.date) > m ? (p.updated || p.date) : m), "");
  const urls = pages.map(n => `  <url><loc>${SITE}/${n === "index.html" ? "" : n}</loc>${lm(n === "index.html" ? newest : gitDate(n))}<priority>${pri[n] || "0.5"}</priority></url>`);
  urls.push(`  <url><loc>${SITE}/posts/</loc>${lm(newest)}<priority>0.8</priority></url>`);
  for (const c of CAT_INFO) { const d = all.filter(p => p.category === c.name).reduce((m, p) => ((p.updated || p.date) > m ? (p.updated || p.date) : m), ""); urls.push(`  <url><loc>${SITE}/posts/${c.key}/</loc>${lm(d)}<priority>0.8</priority></url>`); }
  for (const p of all) urls.push(`  <url><loc>${SITE}/posts/${p.slug}.html</loc><lastmod>${p.updated || p.date}</lastmod><priority>0.7</priority></url>`);
  await writeFile("site/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);
}

// ---------- RSS (네이버 서치어드바이저 제출용) ----------
async function rss(all) {
  const rfc = d => new Date(d + "T09:00:00+09:00").toUTCString();
  const items = [...all].sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date)).slice(0, 50).map(p => {
    const url = `${SITE}/posts/${p.slug}.html`;
    return `<item><title>${esc(p.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${esc(p.description || p.lead || "")}</description><category>${esc(p.category)}</category><pubDate>${rfc(p.updated || p.date)}</pubDate></item>`;
  });
  await writeFile("site/rss.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>숨차의 경제노트</title><link>${SITE}/</link><description>세금·대출·지원금·할인 정보와 돈 계산기</description><language>ko</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>\n${items.join("\n")}\n</channel></rss>\n`);
}

// ---------- 실행 ----------
const posts = [];
for (const f of await listMd()) {
  try { posts.push(parse(await readFile(f, "utf8"), f)); }
  catch (e) { console.error("건너뜀:", e.message); }
}
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const live = posts.filter(p => p.date <= today && p.draft !== true)          // 날짜가 미래인 글은 그날 자동 공개
  .sort((a, b) => (b.date + b.slug).localeCompare(a.date + a.slug));
const seen = new Set();
const unique = live.filter(p => (seen.has(p.slug) ? (console.error("주소 중복으로 건너뜀:", p.file), false) : seen.add(p.slug)));
await mkdir("site/posts", { recursive: true });
for (const p of unique) await writeFile(`site/posts/${p.slug}.html`, pagePost(p, unique));
await writeFile("site/posts/index.html", pageIndex(unique));
for (const c of CAT_INFO) { await mkdir(`site/posts/${c.key}`, { recursive: true }); await writeFile(`site/posts/${c.key}/index.html`, pageCat(c, unique)); }
for (const p of unique) if (!CATS[p.category]) console.error("분류 이름 확인 필요:", p.file, p.category);
await sitemap(unique);
await rss(unique);
// 첫 화면에 최신 글 5편 넣기
try {
  let home = await readFile("site/index.html", "utf8");
  const a = "<!--LATEST_POSTS_START-->", b = "<!--LATEST_POSTS_END-->";
  if (home.includes(a) && unique.length) {
    const card = (p, small) => `<li><a href="posts/${p.slug}.html">${p.image ? `<img src="${esc(sq(p.image).replace(/^\//, ""))}" alt="${esc(p.title)}" loading="lazy" width="300" height="300">` : ""}<span><b>${esc(p.title)}</b><small>${esc(small)}</small></span></a></li>`;
    // 최신 정보 글: 할인·쿠폰은 아래 따로 보여 주니 빼요
    const li = unique.filter(p => p.category !== "할인·쿠폰").slice(0, 5).map(p => card(p, p.category)).join("");
    home = home.slice(0, home.indexOf(a) + a.length) + `<ul class="latest">${li}</ul>` + home.slice(home.indexOf(b));
    // 할인·쿠폰: 최근에 확인(갱신)한 순서로 5편
    const da = "<!--DEALS_START-->", db = "<!--DEALS_END-->";
    if (home.includes(da)) {
      const md = d => { const [, m, dd] = String(d).split("-"); return `${+m}월 ${+dd}일 확인`; };
      const deals = unique.filter(p => p.category === "할인·쿠폰").sort((x, y) => String(y.updated || y.date).localeCompare(String(x.updated || x.date))).slice(0, 5);
      home = home.slice(0, home.indexOf(da) + da.length) + `<ul class="latest">${deals.map(p => card(p, `${p.group || "할인·쿠폰"} · ${md(p.updated || p.date)}`)).join("")}</ul>` + home.slice(home.indexOf(db));
    }
    await writeFile("site/index.html", home);
  }
} catch (e) { console.error("첫 화면 최신 글 넣기 실패:", e.message); }
console.log(`글 ${unique.length}편 생성 (대기 ${posts.length - live.length}편)`);

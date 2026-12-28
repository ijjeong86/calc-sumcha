import { readingPaths } from "./reading-paths.mjs";
import { comparison } from "./issuer-examples.mjs";
import { annualTool, cardFaq, readingMode, references, reward, pointRows, toolsHead, unit } from "./reader-tools.mjs";
import { existsSync } from "node:fs";
// posts 폴더의 글(.md)을 사이트 글 페이지로 바꿔 site/posts/ 에 만들고,
// 글 목록(site/posts/index.html)과 사이트맵(site/sitemap.xml)을 새로 만듭니다.
// GitHub Actions가 사이트를 올릴 때마다 실행해요.
import { readFile, writeFile, readdir, mkdir, unlink } from "node:fs/promises";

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
  { name: "세금·연금", key: "tax", desc: "연말정산, 부가세, 자동차세, 퇴직연금처럼 해마다 바뀌는 세금과 연금 제도를 내 돈 기준으로 정리했어요.", calcs: [["/yearend.html", "연말정산 계산기"], ["/guide.html", "연말정산 공제 가이드"], ["/vat.html", "부가세 계산기"], ["/severance.html", "퇴직금 계산기"]] },
  { name: "월급·직장", key: "work", desc: "최저임금, 주휴수당, 퇴직금, 실업급여처럼 직장인과 알바가 꼭 알아야 할 월급 이야기를 모았어요.", calcs: [["/salary.html", "연봉 실수령액 계산기"], ["/insurance.html", "4대보험 계산기"], ["/freelance.html", "3.3% 계산기"], ["/hourly.html", "시급·주휴수당 계산기"], ["/unemployment.html", "실업급여 계산기"]] },
  { name: "대출·부동산", key: "home", desc: "대출 규제, 금리, 전월세, 중개수수료처럼 집과 대출에 관한 제도를 계산 예시와 함께 정리했어요.", calcs: [["/loan.html", "대출 이자 계산기"]] },
  { name: "예적금·투자", key: "money", desc: "예금·적금 금리, 복리, 절세 계좌까지 돈을 모으고 불리는 방법을 숫자로 비교했어요.", calcs: [["/parking.html", "파킹통장 비교"], ["/parking-calculator.html", "파킹통장 이자 계산기"], ["/savings.html", "예금·적금 이자 계산기"], ["/compound.html", "복리 계산기"]] },
  { name: "지원금·혜택", key: "support", desc: "근로장려금, 청년·출산 지원금처럼 신청해야 받는 정부 지원금의 조건과 금액을 정리했어요.", calcs: [["/support.html", "정부지원금 조회"]] },
  { name: "할인·쿠폰", key: "deals", desc: "해외직구·여행·패션·뷰티 쇼핑몰에서 할인 받는 방법과 카드 혜택을 정리했어요. 쿠폰을 쓰기 전에 면세 한도와 조건까지 같이 확인하세요.", calcs: [["/cards.html", "카드 혜택 계산기"], ["/customs.html", "해외직구 관세 계산기"], ["/subscription.html", "구독료 계산기"], ["/exchange.html", "환전 계산기"]], groups: ["오늘의 할인", "해외직구", "여행", "패션·뷰티", "구독 서비스", "카드 혜택"] },
  { name: "경제 이슈", key: "issue", desc: "기준금리, 환율, 새 경제 정책이 내 대출·예금·생활비에 어떤 영향을 주는지 풀어 썼어요.", calcs: [["/loan.html", "대출 이자 계산기"], ["/savings.html", "예금·적금 이자 계산기"]] },
];
const CATS = Object.fromEntries(CAT_INFO.map(c => [c.name, c.key]));

// ---------- 카드 모음 (cards/*.json) : 카드 메뉴에 사용할 상품을 읽어요 ----------
const ISS = [
  ["shinhan", "신한카드", "#2f6bff", "#0a2c95", "#fff"], ["kb", "KB국민카드", "#ffcf3f", "#e3a300", "#3b2f00"], ["samsung", "삼성카드", "#2c4fd8", "#13246e", "#fff"],
  ["hyundai", "현대카드", "#444", "#111", "#fff"], ["lotte", "롯데카드", "#ef3b3b", "#a8101a", "#fff"], ["woori", "우리카드", "#1f86d6", "#0b4f8c", "#fff"],
  ["hana", "하나카드", "#19ad9f", "#00756d", "#fff"], ["nh", "NH농협카드", "#22b35a", "#0a7a37", "#fff"], ["bc", "BC카드", "#f05a5a", "#b8262c", "#fff"],
  ["ibk", "IBK기업은행", "#2878c8", "#124a85", "#fff"], ["toss", "토스뱅크", "#3b8cff", "#0b55d9", "#fff"], ["kakao", "카카오뱅크", "#ffe14d", "#f2c200", "#3a2f00"],
  ["kbank", "케이뱅크", "#3a3fd9", "#1d1f8a", "#fff"], ["post", "우체국", "#e8483d", "#a52018", "#fff"], ["etc", "기타", "#6b7a72", "#3c4741", "#fff"]];
const ISSM = Object.fromEntries(ISS.map(x => [x[0], { key: x[0], name: x[1], c1: x[2], c2: x[3], ink: x[4] }]));
const cases = JSON.parse(await readFile("scripts/spending-cases.json","utf8"));
const CARD_LIST = [];
const draftCards = new Set();
try {
  for (const n of (await readdir("cards")).filter(n => n.endsWith(".json")).sort()) {
    try { const c = JSON.parse(await readFile(`cards/${n}`, "utf8")); if (!ISSM[c.ikey]) c.ikey = "etc"; if (c.draft !== true) CARD_LIST.push(c);
      else if (/^[a-z0-9-]+$/.test(c.slug) && n === c.slug + ".json") draftCards.add(c.slug); }
    catch (e) { console.error("카드 건너뜀:", n, e.message); }
  }
} catch { /* cards 폴더 없음 */ }
// 공개 후 초안으로 되돌린 카드의 이전 생성물만 배포 대상에서 제거합니다.
for (const slug of draftCards) {
  const path = `site/cards/${slug}.html`;
  if (!existsSync(path) || CARD_LIST.some(c => c.slug === slug)) continue;
  const html = await readFile(path, "utf8");
  if (!html.includes(`rel="canonical" href="https://calc-sumcha.com/cards/${slug}.html"`) ||
      !html.includes('<article class="post-body">')) throw Error(`초안의 기존 파일 확인 필요: ${path}`);
  await unlink(path);
}
CARD_LIST.sort((a, b) => ISS.findIndex(x => x[0] === a.ikey) - ISS.findIndex(x => x[0] === b.ikey) || a.name.localeCompare(b.name, "ko"));
const TYPES = [["credit", "신용카드"], ["check", "체크카드"]];
// 사이트 공통 메뉴. 시즌 링크는 season.mjs가 관리합니다.
const headerSource = await readFile("site/car.html", "utf8");
const headerPattern = /<div class="topnav">[\s\S]*?<\/nav><\/div>/;
const header = headerSource.match(headerPattern)[0];
const beforeSeason = header.split("<!--S-->")[0];
const seasonLink = header.match(/<!--S-->[\s\S]*?<!--\/S-->/)[0].replace(/ aria-current="page"/g, "");
const calculators = header.match(/<details class="dd" data-k="calc">[\s\S]*?<\/details>/)[0]
  .replace(/ aria-current="page"| class="is-current"/g, "")
  .replace(/<a href="\/(money-calendar|support|apptech)\.html">[^<]*<\/a>/g, "")
  .replace("생활 · 혜택 · 부업", "생활 · 부업");

function menuGroup(key, label, content, wide = false) {
  return `<details class="dd" data-k="${key}"><summary>${label}</summary><div class="dd-panel${wide ? " dd-wide" : ""}">${content}</div></details>`;
}
const menuLink = (path, name) => `<a href="${path}">${name}</a>`;
const column = (title, content) => `<div class="dd-col"><b>${title}</b>${content}</div>`;
// 메뉴와 카드 목록에서 동일한 필터 키와 이름을 사용합니다.
const filterLabels = {
  use: {air:'항공권', oil:'주유', transit:'교통·택시', cafe:'카페', food:'외식·배달', store:'편의점', mart:'대형마트', shop:'쇼핑', phone:'통신비', media:'구독·문화', bills:'공과금·생활', rent:'렌탈', health:'병원·약국', book:'교육·서점', pay:'간편결제', overseas:'해외', basic:'일반 결제'},
  benefit: {discount:'할인', per:'건당 할인', point:'적립', cash:'캐시백', waive:'수수료 면제'},
  fee: {free:'연회비 없음', low:'1만원 이하', mid:'1만원 초과~3만원 이하', high:'3만원 초과~5만원 미만', premium:'5만원 이상'},
  travel: {korean:'대한항공 마일리지', direct:'항공 마일리지 직접 적립', transfer:'포인트 마일리지 전환', lounge:'공항 라운지 무료 이용', fees:'해외 결제 수수료 면제'}
};
function cardNav() {
  const types = TYPES.map(([type, label]) => {
    const issuers = ISS.filter(([key]) => CARD_LIST.some(c => c.type === type && c.ikey === key));
    return column(label, menuLink(`/cards/${type}/`, label + " 전체") +
      issuers.map(([key, name]) => menuLink(`/cards/${type}/${key}/`, name)).join(""));
  });
  const shortcuts = key => Object.entries(filterLabels[key])
    .map(([value, label]) => menuLink('/cards/?' + key + '=' + value, label)).join("");
  const quick = '<div class="dd-col dd-uses"><b>혜택별 찾기 · 사용처</b>' + shortcuts("use") + '</div>' +
    column("혜택 방식", shortcuts("benefit") + "<b>여행·마일리지</b>" + shortcuts("travel"));
  return "<!--CARDNAV-->" + menuGroup("cards", "카드",
    '<div class="dd-card-head">' + menuLink("/cards/", "전체 카드 비교 →") +
    menuLink("/cards.html", "카드 혜택 계산기 →") + '</div>' +
    '<div class="dd-fees"><b>연회비</b>' + shortcuts("fee") + '</div>' + types.join("") + quick, true) + "<!--/CARDNAV-->";
}
const categoryLinks = keys => keys.map(key => menuLink(`/posts/${key}/`, CAT_INFO.find(c => c.key === key).name)).join("");
const groups = calculators + cardNav() +
  menuGroup("economy", "경제 정보", categoryLinks(["work","tax","home","money"]) + menuLink("/parking.html","파킹통장 비교") + categoryLinks(["issue"]) + menuLink("/posts/", "전체 글 보기 →")) +
  menuGroup("life", "생활 혜택", categoryLinks(["support","deals"]) + menuLink("/support.html","정부지원금 조회") + menuLink("/apptech.html","앱테크 체크리스트")) +
  menuLink("/money-calendar.html", "돈 달력");
function headerFor(path) {
  const seasonal = seasonLink.replace(`href="${path}"`, `href="${path}" aria-current="page"`);
  const selected = groups.replace(/<details class="dd" data-k="([^"]+)">[\s\S]*?<\/details>|<a [^>]*>[^<]*<\/a>/g, (item, key) => {
    if (!path || !item.includes(`href="${path}"`)) return item;
    if (key === "calc" && path === "/cards.html") return item;
    return item.replace("<summary>", '<summary class="is-current">')
      .replace(`href="${path}"`, `href="${path}" aria-current="page"`);
  });
  return beforeSeason + seasonal + selected + "</nav></div>";
}
for (const file of (await readdir("site")).filter(name => name.endsWith(".html"))) {
  const path = "site/" + file;
  const src = await readFile(path, "utf8");
  if (!headerPattern.test(src)) continue;
  const out = src.replace(headerPattern, () => headerFor(file === "index.html" ? "" : "/" + file));
  if (out !== src) await writeFile(path, out);
}

// ---------- 공통 틀: car.html에서 머리말·광고·메뉴·바닥글을 가져와요 ----------
const tpl = await readFile("site/car.html", "utf8");
const abs = s => s.replace(/(href|src)="(?!https?:|#|\/|mailto:|tel:|data:)([^"]+)"/g, '$1="/$2"');
const headRaw = tpl.split("</head>")[0].replace(/<!-- calc-ld -->[\s\S]*?<!-- \/calc-ld -->\n?/, ""); // 계산기 구조화 데이터는 글에 넣지 않아요
const rails = abs(tpl.split("<body>\n")[1].split('<div class="wrap">')[0]);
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
  return headerFor(current ? `/posts/${current}/` : "/posts/");
}
const coupangScript = `<script>(function(){var s=document.getElementById("adCoupang");if(s&&s.children.length)document.getElementById("coupangNote").hidden=false;})();</script>\n`;
// ---------- 카톡 오픈채팅 알림방 배너 (첫 화면 할인·쿠폰 섹션 · 글 하단 · 글 목록) ----------
const KKO_BANNER = `<aside class="kko-banner" aria-label="쿠팡·토스 최저가 카톡 알림방"><div class="kko-txt"><strong class="kko-title">🛒 생필품 · 물가방어 실시간 최저가 알림방</strong><span class="kko-desc">광고 도배 없이 최근 7일 최저가 · 쿠팡/토스 특가만 하루 몇 건씩 먼저 알려드려요.</span></div><a class="kko-btn" href="https://open.kakao.com/o/gGi6hhRi" target="_blank" rel="noopener noreferrer">카톡 알림방 입장하기 →</a></aside>`;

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
// 본문과 같은 주제, 같은 계산기를 활용하는 글을 우선합니다.
const topicCache = new WeakMap();
function topics(post) {
  if (!topicCache.has(post)) {
    const words = post.title.match(/[가-힣]{2,}|[A-Za-z]{2,}/g) || [];
    const tags = new Set(post.slug.split("-").filter(x => /^[a-z]{3,}$/.test(x) && !["application","guide","calculation","monthly","annual","deadline","tax","how","comparison"].includes(x)));
    for (const word of words) {
      for (let i=0; i+2<=word.length; i++) {
        const pair = word.slice(i,i+2);
        if (!["계산","방법","얼마","하면","신청","기준","정리","조건","까지","받는","올해","하는","내년"].includes(pair)) tags.add(pair);
      }
    }
    topicCache.set(post,tags);
  }
  return topicCache.get(post);
}
function topicIndex(key, list) {
  const published = new Set(list.map(p => p.slug));
  const groups = (readingPaths[key] || []).map(([name, entries]) => {
    const links = Object.entries(entries).filter(([slug]) => published.has(slug))
      .map(([slug, label]) => '<a href="/posts/'+slug+'.html">'+esc(label)+'</a>');
    return links.length ? '<li><strong>'+esc(name)+'</strong> '+links.join(' · ')+'</li>' : '';
  }).join('');
  return groups ? '<nav class="topic-index" aria-label="주제별 바로가기"><h2>주제별로 찾기</h2><ul>'+groups+'</ul></nav>\n' : '';
}
function relatedPosts(p, all) {
  const group = readingPaths[CATS[p.category]]?.find(([, entries]) => Object.hasOwn(entries, p.slug))?.[1];
  const tags = topics(p);
  return all.filter(x => x !== p).map(x => {
    let score = x.category === p.category ? 3 : 0;
    if (p.calc?.url && p.calc.url === x.calc?.url) score += 2;
    if (group && Object.hasOwn(group,x.slug)) score += 25;
    if (x.body.includes('/posts/'+p.slug+'.html')) score += 8;
    for (const tag of topics(x)) if (tags.has(tag)) score += tag.length>2 ? 3 : 1;
    if (p.body.includes('/posts/'+x.slug+'.html')) score -= 50;
    return {x,score};
  }).sort((a,b)=>b.score-a.score).slice(0,4).map(r=>r.x);
}
const revised = p => [p.exampleUpdated, p.updated, p.date].filter(Boolean).sort().at(-1);

function pagePost(p, all) {
  const url = `${SITE}/posts/${p.slug}.html`;
  const { html, toc } = renderBody(p.body);
  const plain = p.body.replace(/[#|*>\-\[\]()`]/g, "");
  const mins = Math.max(1, Math.round(plain.length / 500));
  const faq = Array.isArray(p.faq) ? p.faq : [];
  const sources = Array.isArray(p.sources) ? p.sources : [];
  const related = relatedPosts(p, all);
  const ld = [{
    "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.description || "",
    datePublished: p.date, dateModified: revised(p), author: { "@type": "Person", name: "숨차", url: SITE + "/about.html#editorial" },
    publisher: { "@type": "Organization", name: "숨차의 경제노트" }, mainEntityOfPage: url
  }];
  if (faq.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faq.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  if (p.image) ld[0].image = SITE + "/" + String(p.image).replace(/^\//, "");
  ld[0].articleSection = p.category;
  ld[0].inLanguage = "ko-KR";
  ld[0].citation = sources.map(s => s.url);
  const extra = toolsHead + `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
  const image = p.image ? `${SITE}/${String(p.image).replace(/^\//, "")}` : `${SITE}/og-site.png`;
  const catSlug = CATS[p.category] || "issue";
  const [mode,heading,notice] = readingMode(p, catSlug);
  const actionFirst = ["apply","deal","work"].includes(mode);
  let s = head({ title: p.title, desc: p.description || p.title, url, image, extra }) + rails;
  s += `<div class="wrap">\n${nav(catSlug)}\n<main class="post">\n`;
  s += `<nav class="crumb" aria-label="위치"><a href="/posts/">정보 글</a> › <a href="/posts/${catSlug}/">${esc(p.category)}</a></nav>\n`;
  s += `<h1>${esc(p.title)}</h1>\n<p class="post-meta"><a href="/about.html#editorial">숨차 · 작성 기준</a> · ${fmtDate(p.date)} 작성${p.updated ? ` · ${fmtDate(p.updated)} 수정` : ""}${p.exampleUpdated ? ` · ${fmtDate(p.exampleUpdated)} 사례 보강` : ""} · ${mins}분 읽기</p>\n`;
  if (sources.length) s += `<p class="evidence">${esc(notice)} <a href="#references">출처 ${sources.length}건 확인</a></p>\n`;
  if (p.lead) s += `<p class="post-lead">${esc(p.lead)}</p>\n`;
  if (Array.isArray(p.summary) && p.summary.length) s += `<section class="post-sum" data-layout="${mode}"><h2 class="sum-h">${heading}</h2><ul>${p.summary.map(x => `<li>${marked.parseInline(String(x))}</li>`).join("")}</ul></section>\n`;
  const active = (p.deals || []).filter(d => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.expires || "")) {
      console.warn("종료일 또는 재확인 기한이 없어 제외:",p.slug,d.name);
      return false;
    }
    return (!d.starts || d.starts<=today) && today<=d.expires;
  });
  if (p.deals?.length && !active.length) s += '<p class="post-note">현재 표시할 행사가 없습니다. 아래 내용은 지난 행사와 이용 방법입니다.</p>';
  if (active.length) s += `<section class="deal-now post-body"><h2>지금 진행 중인 행사 <small>${fmtDate(p.updated || p.date)} 확인</small></h2><div class="tablewrap"><table><tr><th>행사</th><th>기간</th><th>내용</th></tr>${active.map(d => `<tr data-until="${esc(d.expires)}"><td>${d.url ? `<a href="${esc(d.url)}" target="_blank" rel="${d.sponsored === "true" ? "sponsored " : ""}noopener">${esc(d.name)}</a>` : esc(d.name)}</td><td>${esc(d.period || "")}</td><td>${marked.parseInline(String(d.note || ""))}</td></tr>`).join("")}</table></div></section>\n`;
  if (actionFirst && p.calc && p.calc.url) s += `<a class="post-cta" href="${esc(p.calc.url)}"><span>${esc(p.calc.label || "계산기로 바로 계산하기")}</span><b>→</b></a>\n`;
  if (toc.length > 1) s += `<nav class="post-toc" aria-label="목차"><b>목차</b><ol>${toc.map(t => `<li><a href="#${t.id}">${t.text}</a></li>`).join("")}</ol></nav>\n`;
  s += `<!-- [글 광고 자리] 애드센스 승인 후 광고 코드를 아래 칸 안에 넣어요 -->\n<div class="ad-slot" id="adPost"></div>\n`;
  s += `<article class="post-body" data-reading="${mode}">\n${html}</article>\n`;
  if (!actionFirst && p.calc && p.calc.url) s += `<a class="post-cta" href="${esc(p.calc.url)}"><span>${esc(p.calc.label || "계산기로 바로 계산하기")}</span><b>→</b></a>\n`;
  if (faq.length) s += `<section class="post-faq"><h2>자주 묻는 질문</h2>${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${marked.parseInline(String(f.a))}</p></details>`).join("")}</section>\n`;
  if (sources.length) s += references(sources, p.updated || p.date);
  if (Array.isArray(p.log) && p.log.length) s += `<section class="post-log"><h2>업데이트 내역</h2><ul>${p.log.map(x => `<li>${esc(x)}</li>`).join("")}</ul></section>\n`;
  if (related.length) s += `<section class="post-rel"><h2>함께 보면 좋은 글</h2><ul>${related.map(r => `<li><a href="/posts/${r.slug}.html">${r.image ? `<img class="card-img" src="${esc(sq(r.image))}" alt="${esc(r.title)}" loading="lazy" width="300" height="300">` : ""}<span class="rel-cat">${esc(r.category)}</span>${esc(r.title)}</a></li>`).join("")}</ul></section>\n`;
  s += KKO_BANNER + "\n";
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
  s += KKO_BANNER + "\n";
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
  let s = head({ title: `${c.name} 정보 | 숨차의 경제노트`, desc: c.desc, url, extra: '<style>.topic-index{margin:20px 0;padding:16px;border:1px solid var(--line);border-radius:14px;line-height:1.75}.topic-index h2{font-size:1.08rem;margin:0 0 8px}.topic-index ul{padding:0;margin:0;list-style:none}.topic-index li+li{margin-top:9px}.topic-index strong{display:inline-block;min-width:10em}.topic-index a{display:inline-block;text-decoration:underline;text-underline-offset:3px}@media(max-width:650px){.topic-index strong{display:block}}</style>', image: `${SITE}/og-site.png` }) + rails;
  s += `<div class="wrap">\n${nav(c.key)}\n<main class="post-list">\n<nav class="crumb" aria-label="위치"><a href="/posts/">정보 글</a> › ${esc(c.name)}</nav>\n<h1>${esc(c.name)}</h1>\n<p class="post-lead">${esc(c.desc)}</p>\n`;
  if (c.calcs.length) s += `<div class="cat-calcs">${c.calcs.map(([h, t]) => `<a href="${h}">${esc(t)}</a>`).join("")}</div>\n`;
  s += chips(all, c.key);
  s += topicIndex(c.key, list);
  s += KKO_BANNER + "\n";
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
  for (const c of CAT_INFO) { const d = all.filter(p => p.category === c.name).reduce((m, p) => revised(p) > m ? revised(p) : m, ""); urls.push(`  <url><loc>${SITE}/posts/${c.key}/</loc>${lm(d)}<priority>0.8</priority></url>`); }
  for (const p of all) urls.push(`  <url><loc>${SITE}/posts/${p.slug}.html</loc><lastmod>${revised(p)}</lastmod><priority>0.7</priority></url>`);
  if (CARD_LIST.length) {
    const cd = CARD_LIST.reduce((m, c) => ((c.updated || c.date) > m ? (c.updated || c.date) : m), "");
    urls.push(`  <url><loc>${SITE}/cards/</loc>${lm(cd)}<priority>0.8</priority></url>`);
    for (const [t] of TYPES) { const l = CARD_LIST.filter(c => c.type === t); if (!l.length) continue; urls.push(`  <url><loc>${SITE}/cards/${t}/</loc>${lm(cd)}<priority>0.8</priority></url>`);
      for (const k of [...new Set(l.map(c => c.ikey))]) urls.push(`  <url><loc>${SITE}/cards/${t}/${k}/</loc>${lm(cd)}<priority>0.6</priority></url>`); }
    for (const c of CARD_LIST) urls.push(`  <url><loc>${SITE}/cards/${c.slug}.html</loc><lastmod>${cardRevision(c)}</lastmod><priority>0.7</priority></url>`);
  }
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

// ---------- 카드 모음 페이지: /cards/ , /cards/credit|check/ , /cards/<종류>/<카드사>/ , /cards/<slug>.html ----------
const CARD_CSS = `<style>
.cgrid{list-style:none;padding:0;margin:14px 0 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px}
.cgrid li a{display:flex;flex-direction:column;height:100%;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--surface);color:var(--ink);text-decoration:none;transition:transform .15s,box-shadow .15s}
.cgrid li a:hover{transform:translateY(-2px);box-shadow:0 10px 24px rgba(16,32,26,.08)}
.cgrid .cthumb{background:var(--accent-soft);padding:22px 26px;display:flex;justify-content:center}
.cgrid .cthumb svg{width:100%;max-width:230px;height:auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.18))}
.cgrid .ctxt{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px}
.cgrid .ctxt b{font-size:1.02rem;line-height:1.45}
.cgrid .ctxt span{font-size:.84rem;color:var(--muted);line-height:1.5}
.cgrid .ctxt .month-cap{background:var(--accent-soft);color:var(--ink);padding:9px 11px;border-radius:9px;line-height:1.6;overflow-wrap:anywhere}
.cgrid .month-cap strong{color:var(--accent);display:block;font-size:.79rem}
.cgrid .travel-info{display:grid;gap:4px;border-top:1px solid var(--line);padding:10px 0 0;margin-top:4px}
.cgrid .travel-info strong,.cgrid .travel-info b{color:var(--accent)}
.cgrid .travel-info b{font-size:1.08rem}
.cgrid .ctag{font-size:.76rem!important;color:var(--accent)!important;font-weight:600}
.ciss{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}
.ciss a{padding:7px 13px;border:1px solid var(--line);border-radius:999px;color:var(--ink);text-decoration:none;font-size:.88rem;font-weight:600;background:var(--surface)}
.ciss a[aria-current]{background:var(--accent);border-color:var(--accent);color:#fff}
.annual-fee,.cgrid .ctxt .annual-fee{display:flex;align-items:baseline;gap:8px;color:var(--ink);font-size:.9rem;font-weight:600;line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}
.annual-fee strong{flex:none;color:var(--accent);font-size:.84rem}
.post>p.annual-fee{margin:12px 0;padding:12px 16px;border:1px solid var(--line);border-radius:12px;font-size:1rem}
.chero{display:flex;justify-content:center;background:var(--accent-soft);border-radius:16px;padding:26px 20px;margin:14px 0}
.cplate{display:flex;justify-content:center;align-items:center;width:100%}
.cplate img{max-width:100%;max-height:150px;width:auto;height:auto;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.18))}
.chero .cplate img{max-height:260px}
.cplate .csvg{display:none;width:100%}
.cplate.fail img{display:none}.cplate.fail .csvg{display:flex;justify-content:center}
.cgrid .cthumb{min-height:194px;align-items:center}
.ccredit{font-size:.76rem;color:var(--muted);text-align:center;margin:-6px 0 12px}
.chero svg{width:100%;max-width:320px;height:auto;filter:drop-shadow(0 10px 16px rgba(0,0,0,.2))}
.pc-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.pc-grid>div{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--surface)}
.pc-grid h3{margin:0 0 6px;font-size:.98rem}
.pc-grid ul{margin:0;padding-left:18px}
@media (max-width:640px){.pc-grid{grid-template-columns:1fr}}
</style>`;
// 카드 모양 그림: 카드사별 색 묶음 중 하나 + 무늬 6가지를 카드 slug로 골라 카드마다 다르게 그려요.
// 카드 파일에 "theme": {"c1":"#..","c2":"#..","ink":"#fff","pattern":0~5}를 넣으면 그 값을 써요.
const PAL = {
  shinhan: [["#2f6bff", "#0a2c95", "#fff"], ["#00a3e0", "#0a4fa8", "#fff"], ["#1d2b64", "#0b0f2e", "#fff"], ["#6d5dfc", "#2b1d9e", "#fff"], ["#e9eef8", "#b9c6e4", "#14306e"], ["#13b5a6", "#0a5f7c", "#fff"], ["#ff7a59", "#c2324a", "#fff"], ["#2c2c2c", "#0d0d0d", "#e9c46a"]],
  kb: [["#ffcf3f", "#e3a300", "#3b2f00"], ["#5b4a3a", "#2b2118", "#ffd34d"], ["#ff9f43", "#d9480f", "#fff"], ["#f6e7b4", "#d9bf6a", "#3b2f00"], ["#7c5cff", "#3d2a9e", "#fff"]],
  hyundai: [["#444", "#111", "#fff"], ["#c9ccd1", "#8b9099", "#111"], ["#1e3a5f", "#0b1a2e", "#fff"], ["#b08d57", "#6b4f22", "#fff"], ["#e5e5e5", "#bdbdbd", "#111"]],
  hana: [["#19ad9f", "#00756d", "#fff"], ["#7fd6c9", "#2a9d8f", "#063b36"], ["#0b4f4a", "#032b28", "#fff"], ["#ff8fab", "#d6336c", "#fff"]],
  toss: [["#3b8cff", "#0b55d9", "#fff"], ["#191f28", "#06080b", "#fff"], ["#f2f4f6", "#c9cfd6", "#191f28"]],
  samsung: [["#2c4fd8", "#13246e", "#fff"], ["#111", "#000", "#fff"]], lotte: [["#ef3b3b", "#a8101a", "#fff"], ["#222", "#000", "#ff5a5a"]],
  woori: [["#1f86d6", "#0b4f8c", "#fff"], ["#7ec8f2", "#2a7fc0", "#06263f"]], nh: [["#22b35a", "#0a7a37", "#fff"]], bc: [["#f05a5a", "#b8262c", "#fff"]],
  ibk: [["#2878c8", "#124a85", "#fff"]], kakao: [["#ffe14d", "#f2c200", "#3a2f00"], ["#191919", "#000", "#ffe14d"]], kbank: [["#3a3fd9", "#1d1f8a", "#fff"]], post: [["#e8483d", "#a52018", "#fff"]], etc: [["#6b7a72", "#3c4741", "#fff"]]
};
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
function cardTheme(c) {
  // 같은 카드사 안에서 순서대로 다른 색을 주고, 무늬는 slug 해시로 골라요
  const pal = PAL[c.ikey] || PAL.etc;
  const same = CARD_LIST.filter(x => x.ikey === c.ikey).map(x => x.slug).sort();
  const idx = Math.max(0, same.indexOf(c.slug));
  const [c1, c2, ink] = pal[idx % pal.length];
  const t = { c1, c2, ink, pattern: (hash(c.slug) + idx) % 6 };
  return Object.assign(t, c.theme || {});
}
function cardPattern(n, ink) {
  const o = `fill="${ink}" opacity=".10"`, so = `stroke="${ink}" stroke-opacity=".14" fill="none"`;
  switch (n) {
    case 1: return Array.from({ length: 9 }, (_, k) => `<path d="M${120 + k * 26} 0 L${40 + k * 26} 202" ${so} stroke-width="10"/>`).join("");
    case 2: return [0, 1, 2, 3].map(k => `<path d="M0 ${130 + k * 18} C 80 ${100 + k * 18}, 160 ${170 + k * 18}, 320 ${120 + k * 18}" ${so} stroke-width="3"/>`).join("");
    case 3: return Array.from({ length: 6 }, (_, r) => Array.from({ length: 8 }, (_, q) => `<circle cx="${190 + q * 17}" cy="${20 + r * 17}" r="2.6" ${o}/>`).join("")).join("");
    case 4: return `<circle cx="270" cy="150" r="95" ${so} stroke-width="22"/><circle cx="270" cy="150" r="45" ${so} stroke-width="10"/>`;
    case 5: return `<path d="M200 0 L320 0 L320 120 Z" ${o}/><path d="M240 202 L320 120 L320 202 Z" ${o}/><path d="M150 202 L230 130 L260 202 Z" fill="${ink}" opacity=".06"/>`;
    default: return `<circle cx="292" cy="-10" r="120" fill="#fff" opacity=".08"/><circle cx="330" cy="210" r="90" fill="#000" opacity=".07"/>`;
  }
}
function cardSvg(c, big) {
  const i = ISSM[c.ikey] || ISSM.etc, th = cardTheme(c), id = `g${c.slug.replace(/[^a-z0-9]/g, "")}${big ? "b" : ""}`;
  const words = String(c.name).replace(i.name, "").replace(/^\s*(KB국민|신한카드|현대카드|하나|토스뱅크)\s*/, "").trim() || c.name;
  const lines = []; let cur = "";
  for (const w of words.split(/\s+/)) { if ((cur + " " + w).trim().length > 14 && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur);
  const L = lines.slice(0, 2), y0 = L.length > 1 ? 150 : 168, ink = th.ink;
  return `<svg viewBox="0 0 320 202" role="img" aria-label="${esc(c.name)} 카드 모양 그림"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${th.c1}"/><stop offset="1" stop-color="${th.c2}"/></linearGradient><clipPath id="${id}c"><rect width="320" height="202" rx="16"/></clipPath></defs>`
    + `<rect x="0" y="0" width="320" height="202" rx="16" fill="url(#${id})"/><g clip-path="url(#${id}c)">${cardPattern(th.pattern, ink)}</g>`
    + `<text x="22" y="36" fill="${ink}" font-family="SUIT,sans-serif" font-size="15" font-weight="700">${esc(i.name)}</text>`
    + `<text x="298" y="36" fill="${ink}" opacity=".85" text-anchor="end" font-family="SUIT,sans-serif" font-size="11" font-weight="700" letter-spacing="1.5">${c.type === "credit" ? "CREDIT" : "CHECK"}</text>`
    + `<rect x="22" y="60" width="40" height="30" rx="6" fill="#e9c46a" opacity=".95"/><path d="M22 75h40M42 60v30" stroke="#b88a2a" stroke-width="1" opacity=".6"/>`
    + `<text x="22" y="116" fill="${ink}" opacity=".9" font-family="SUIT,sans-serif" font-size="13" font-weight="600">${esc(c.hook || "")}</text>`
    + L.map((t, k) => `<text x="22" y="${y0 + k * 24}" fill="${ink}" font-family="SUIT,sans-serif" font-size="${L.length > 1 ? 19 : 21}" font-weight="800">${esc(t)}</text>`).join("")
    + `</svg>`;
}
// 실제 카드 이미지(카드사 공식 페이지의 이미지 주소, c.plate)가 있으면 그걸 불러오고, 못 불러오면 그림으로 바꿔요
function cardVis(c, big) {
  const svg = cardSvg(c, big);
  if (!c.plate) return svg;
  const iss = (ISSM[c.ikey] || ISSM.etc).name;
  return `<span class="cplate"><img src="${esc(c.plate)}" alt="${esc(c.name)} 카드 디자인 (이미지: ${esc(iss)})" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('fail')"><span class="csvg">${svg}</span></span>`;
}
function travelInfo(c) {
  const m = c.mileage, f = CARD_FACETS[c.slug] || {};
  const tags = [m && 'korean', m?.kind, f.lounge && 'lounge', f.feeFree && 'fees'].filter(Boolean);
  if (!tags.length) return '';
  const direct = m?.kind === 'direct';
  const miles = m ? `<strong>대한항공 · ${direct ? '직접 적립' : '포인트 전환'}</strong>
    <span>국내 일반 100만원 기준</span><b>${esc(m.estimate)}</b>
    ${direct ? `<span>${m.scenarios.slice(1).map(row => esc(row[0]) + ' ' + esc(row[2])).join(' · ')}</span><span>${esc(m.caption || '전월 50만원 이상 · 보너스 제외 · 한도 내')}</span>` : `<span>${esc(m.preview)}</span><span>월 전환 · ${esc(m.monthly)}</span>`}
    <span>연간 · ${esc(m.annual)}</span>` : '';
  return `<span class="travel-info" data-travel="${tags.join(' ')}">${miles}${f.lounge ? `<span>공항 라운지 무료 · ${esc(f.lounge)}</span>` : ''}${f.feeFree ? `<span>해외 결제 수수료 면제 · ${esc(f.feeFree)}</span>` : ''}</span>`;
}

function feeText(c) {
  if (!c.fee?.trim()) throw new Error("연회비 누락 " + c.slug);
  const fee = c.fee.replace(/^없음/, "0원").replace(/(?:(\d+)만)?(?:(\d)천)?원/g,
    (text, man, cheon) => man || cheon ? won2(Number(man || 0) * 10000 + Number(cheon || 0) * 1000) : text);
  return fee;
}
function annualFee(c) {
  return '<strong>연회비</strong> ' + esc(feeText(c));
}
function lowestFee(c) {
  // 발급수수료와 가족카드를 제외하고, 본인 발급 옵션 중 최저 연회비를 사용합니다.
  const value = feeText(c);
  if (value.startsWith("0원")) return 0;
  const amounts = [...value.split("가족카드")[0].replace(/,/g, "").matchAll(/(\d+)(?=원|~)/g)].map(m => Number(m[1]));
  if (!amounts.length) throw new Error("연회비 구간 확인 필요 " + c.slug);
  return Math.min(...amounts);
}
function feeBand(c) {
  const min = lowestFee(c);
  return min === 0 ? "free" : min <= 10000 ? "low" : min <= 30000 ? "mid" : min < 50000 ? "high" : "premium";
}
const cardLi = c => `<li><a href="/cards/${c.slug}.html"><span class="cthumb">${cardVis(c)}</span><span class="ctxt"><span class="ctag">${esc((ISSM[c.ikey] || ISSM.etc).name)} · ${c.type === "credit" ? "신용카드" : "체크카드"}</span><b>${esc(c.name)} ${c.mileage?.kind === 'direct' ? '마일리지·연회비·적립 한도' : '혜택, 전월실적, 피킹률, 장단점 정리'}</b><span class="annual-fee">${annualFee(c)}</span><span class="card-hook">${esc(c.hook || "")}${c.mileage?.caption ? '' : ' · 전월실적 '+esc(c.min || "-")}</span><span class="month-cap"><strong>월 한도</strong><span>${esc(CARD_FACETS[c.slug]?.monthly || "상품설명서 확인")}</span></span>${travelInfo(c)}</span></a></li>`;
const tbl2 = (head, rows) => `<div class="tablewrap"><table><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</table></div>`;
const won2 = n => Number(n).toLocaleString("ko-KR") + "원";
const CARD_FACETS = JSON.parse(await readFile("scripts/card-facets.json","utf8"));
const FILTER_CSS = `<style>
.wrap>.post-list{width:100%;min-width:0}
.spend-guide{border-top:1px solid var(--line);padding-top:18px;line-height:1.7;overflow-wrap:anywhere}
.spend-guide h2,.spend-guide h3{font-size:1.15rem;margin:0 0 8px}
.spend-guide h3{margin-top:20px}
.spend-guide p{margin:7px 0 14px}
.spend-guide table{width:100%;font-variant-numeric:tabular-nums;table-layout:fixed;border-collapse:collapse}
.spend-guide th,.spend-guide td{padding:12px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:normal}
.spend-guide thead th{background:var(--accent-soft)}
.spend-guide th:first-child{width:18%;text-align:left}
.spend-guide small{display:block;color:var(--muted);font-weight:400}
.spend-guide a{color:var(--accent);text-decoration:underline;text-underline-offset:3px}
@media(max-width:550px){.spend-guide table{font-size:13px}.spend-guide th,.spend-guide td{padding:9px 3px}.spend-guide th:first-child{width:20%}}

#card-filter{margin:18px 0;padding:18px 20px 12px;background:var(--surface);border:1px solid var(--line);border-radius:16px}
#card-filter[hidden],#travel-row[hidden],.cgrid li[hidden],.deal-group[hidden]{display:none!important}
.cf-head,.cf-foot{display:flex;align-items:center;justify-content:space-between;gap:12px}
.cf-head input{background:var(--surface);border:1px solid var(--line);color:var(--ink);border-radius:9px;font:inherit;font-size:16px;padding:7px 12px;width:min(55%,245px)}
.cf-row{display:flex;gap:12px;margin:14px 0;font-size:.88rem}
.cf-row b{flex:0 0 46px;padding-top:6px}
.cf-row div{display:flex;flex-wrap:wrap;gap:6px}
#card-filter button{cursor:pointer;font:inherit;color:var(--ink);background:transparent;border:1px solid var(--line);padding:6px 11px;border-radius:20px;line-height:1.45}
#card-filter button:disabled{opacity:.43;cursor:default}
#card-filter button:enabled:hover{border-color:var(--accent)}
#card-filter button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent);font-weight:700}
.cf-fee-note{margin-top:-6px;font-size:.8rem;word-break:keep-all}
.cf-fee-note,#card-filter small{display:block;color:var(--muted);line-height:1.55}
.cf-foot{margin-top:12px;border-top:1px solid var(--line);padding-top:10px;font-size:.92rem}
.cf-foot output{color:var(--accent);font-weight:700}
#card-filter .clear{flex-shrink:0;border:0;text-decoration:underline;text-underline-offset:3px}
@media(max-width:540px){#card-filter{padding:14px 12px 8px}.cf-row{display:block;font-size:.82rem}.cf-row div{margin-top:6px;gap:5px}#card-filter button{padding:7px 9px}.cf-head{flex-wrap:wrap}.cf-head input{width:100%}}
</style>`;

function pageCardList(t, ikey) {
  const tn = t ? TYPES.find(x => x[0] === t)[1] : "카드";
  const list = CARD_LIST.filter(c => (!t || c.type === t) && (!ikey || c.ikey === ikey));
  const iname = ikey ? ISSM[ikey].name : "";
  const path = t ? `/cards/${t}/${ikey ? ikey + "/" : ""}` : "/cards/";
  const title = ikey ? `${iname} ${tn} 추천 모음 | 혜택·전월실적·피킹률 정리` : t ? `${tn} 모음ZIP | 카드사별 ${tn} 혜택·전월실적·피킹률 정리` : "카드 모음ZIP | 신용카드·체크카드 혜택·전월실적·피킹률 정리";
  const desc = ikey ? `${iname} ${tn}의 할인·적립 혜택, 전월실적 조건, 한 달 사용 예시로 계산한 피킹률과 장단점을 카드사 공식 상품 페이지 기준으로 정리했어요.` : `카드사별 인기 ${tn}의 혜택, 전월실적, 피킹률, 장단점을 카드사 공식 상품 페이지 기준으로 한곳에 모았어요. 발급 링크 없이 정보만 정리해요.`;
  let s = head({ title, desc, url: SITE + path, image: `${SITE}/og-cards.png`, extra: CARD_CSS + FILTER_CSS }) + rails;
  const n = headerFor(path);
  s += `<div class="wrap">\n${n}\n<main class="post-list">\n<nav class="crumb" aria-label="위치"><a href="/cards/">카드 모음</a>${t ? ` › <a href="/cards/${t}/">${tn}</a>` : ""}${ikey ? ` › ${esc(iname)}` : ""}</nav>\n`;
  s += `<h1>${ikey ? `${esc(iname)} ${tn}` : t ? `${tn} 모음ZIP` : "카드 모음ZIP"}</h1>\n<p class="post-lead">${esc(desc)}</p>\n`;
  s += `<div class="cat-calcs"><a href="/cards.html">카드 혜택 계산기 — 결제 한 건에 카드별로 얼마?</a></div>\n`;
  if (t) { const iss = ISS.filter(x => CARD_LIST.some(c => c.type === t && c.ikey === x[0])); s += `<nav class="ciss" aria-label="카드사"><a href="/cards/${t}/"${ikey ? "" : ' aria-current="page"'}>전체 ${CARD_LIST.filter(c => c.type === t).length}</a>${iss.map(x => `<a href="/cards/${t}/${x[0]}/"${ikey === x[0] ? ' aria-current="page"' : ""}>${x[1]} ${CARD_LIST.filter(c => c.type === t && c.ikey === x[0]).length}</a>`).join("")}</nav>\n`; }
  else s += `<nav class="ciss" aria-label="종류">${TYPES.map(([k, v]) => `<a href="/cards/${k}/">${v} ${CARD_LIST.filter(c => c.type === k).length}</a>`).join("")}</nav>\n`;
  const facets = Object.fromEntries(list.map(c => [c.slug, CARD_FACETS[c.slug]?.offers || []]));
  s += `<section id="card-filter" hidden aria-label="카드 필터">
  <div class="cf-head"><strong>혜택으로 찾기</strong><input type="search" maxlength="60" placeholder="카드명·카드사 검색" aria-label="카드명·카드사 검색"></div>
  <div class="cf-row"><b>사용처</b><div role="group" aria-label="사용처" data-key="use"></div></div>
  <div class="cf-row"><b>혜택</b><div role="group" aria-label="혜택" data-key="benefit"></div></div>
  <div class="cf-row"><b>연회비</b><div role="group" aria-label="연회비" data-key="fee"></div></div>
  <div class="cf-fee-note">본인카드의 국내·해외겸용, 모바일 단독 등 발급 옵션 중 가장 낮은 연회비 기준이에요. 0원은 ‘연회비 없음’에만 포함해요.</div>
  <div class="cf-row" id="travel-row"><b>여행</b><div role="group" aria-label="항공·여행" data-key="travel"></div></div>
  <small></small><div class="cf-foot"><output aria-live="polite"></output><button class="clear">초기화</button></div>
</section>
<script id="filter-labels" type="application/json">${JSON.stringify(filterLabels).replace(/</g, "\\u003c")}</script>
<script id="fee-bands" type="application/json">${JSON.stringify(Object.fromEntries(list.map(c => [c.slug,feeBand(c)]))).replace(/</g, "\\u003c")}</script>
<script id="card-facets" type="application/json">${JSON.stringify(facets).replace(/</g, "\\u003c")}</script>
<script src="/card-filter.js?v=6" defer></script>\n`;

  if (!t) for (const [k, v] of TYPES) { const l = CARD_LIST.filter(c => c.type === k); if (l.length) s += `<section class="deal-group"><h2>${v}</h2><ul class="cgrid">${l.map(cardLi).join("")}</ul></section>\n`; }
  else s += list.length ? `<ul class="cgrid">${list.map(cardLi).join("")}</ul>\n` : `<p class="cards-empty">이 카드사 카드는 곧 올라와요.</p>\n`;
  if (ikey) s += comparison(t+"/"+ikey,CARD_LIST);
  s += `<p class="post-note">카드별 출처와 기준일은 상세 페이지에 표시하며, 카드 발급(제휴) 링크는 넣지 않아요. 혜택은 카드사 사정으로 바뀔 수 있으니 신청 전 상품설명서를 꼭 확인하세요.</p>\n`;
  s += `</main>\n${bottom}\n</div>\n${coupangScript}${tail}`;
  return s;
}
function cardRevision(c) { return [c.updated || c.date, cases[c.slug] ? "2026-12-28" : "2026-12-27"].sort().at(-1); }
function cardPeers(c) {
  const uses = x => new Set((CARD_FACETS[x.slug]?.offers || []).map(a=>a[0]));
  const mine = uses(c);
  const direct = x => x.mileage?.kind === "direct";
  return CARD_LIST.filter(x=>x!==c && c.type===x.type && direct(x)===direct(c)).map(x=>{
    let score = c.ikey===x.ikey ? 1 : 0;
    if (x.min===c.min) score+=2;
    if (x.picking?.spend && x.picking.spend===c.picking?.spend) score+=3;
    if (x.ikey!==c.ikey && x.min===c.min) score+=1;
    for(const use of uses(x)) if(mine.has(use)) score+=use==='basic'?1:5;
    return {x,score};
  }).sort((a,b)=>b.score-a.score).slice(0,3).map(v=>v.x);
}
function cardComparison(c, peers) {
  if (!peers.length) return "";
  const direct = c.mileage?.kind === "direct";
  const sample = x => {
    const p = x.picking;
    if (direct) return x.mileage.estimate;
    if (!p?.spend) return "상품 조건 참조";
    return won2(p.spend)+" 결제 시 "+reward(x);
  };
  const rows = [c,...peers.slice(0,2)].map(x=>[x.name,feeText(x),x.min,x.hook,sample(x)]);
  const note = direct
    ? "각 상품의 100만원 결제 예시입니다. 전월실적과 건별 절사, 보너스 인정 조건에 따라 실제 마일이 달라져요."
    : "상품별로 결제액과 사용처가 다른 예시입니다. 포인트는 상품별 단위로 표시하며 연회비는 별도입니다. 주로 쓰는 곳과 전월실적을 먼저 비교하세요.";
  return `<section class="post-body" data-card-comparison><h2>${direct?'마일리지 카드':c.type==='check'?'체크카드':'신용카드'} ${rows.length}종 비교</h2>
  <p>${note}</p>${tbl2(["상품","연회비","전월실적","주요 혜택",direct?"100만원 예시":"월 이용 예시"],rows)}
  <p>${peers.slice(0,2).map(x=>`<a href="/cards/${x.slug}.html">${esc(x.name)} 조건 보기</a>`).join(" · ")}</p></section>`;
}
function spendingCase(c) {
  const g = cases[c.slug];
  if (!g) return "";
  const other = CARD_LIST.find(x=>x.slug===g.peer);
  if (!other) throw Error("비교 카드 확인: "+c.slug);
  const fee = lowestFee(c), unit = g.mileUnit ? "마일" : g.unit;
  const value = g.mileUnit ? 10 : 1;
  const rows = [30,50,100].map((total,i)=>{
    const amount = (g.mileUnit ? total : g.spend[i])*10000;
    const n = g.mileUnit ? Math.round(amount/g.mileUnit) :
      g.rate ? Math.min(g.cap, Math.floor(amount*g.rate/100)) : g.cap;
    const monthly = g.mileUnit ? amount/g.mileUnit*value : n*value;
    const months = Math.ceil(fee/monthly);
    return [total+"만원",won2(amount), (g.mileUnit?"약 ":"")+n.toLocaleString("ko-KR")+unit,
      !fee?"연회비 없음":months>12?"연간 "+won2(Math.round(fee-12*monthly))+" 부족":months+"개월"];
  });
  const basis = g.mileUnit ? "국내 일반 일시불만 반영했어요. 1마일 10원 가정, 보너스·우대와 건별 절사 제외." :
    g.target+" "+(g.rate?g.rate+"% 혜택":"1회 정액 혜택")+
    "만 계산하고 나머지는 혜택 없는 지출로 봤어요."+(unit==="점"?" 1점당 1원으로 사용한다고 가정해요.":"");
  const tier = g.mileUnit ? c.min : c.tiers.rows.find(r=>r[0]==="예시 구간")?.[1] || c.min;
  return `<section class="post-body" data-spending-case><h2>${esc(g.title)}</h2><p>${esc(g.body)}</p>
${g.question?`<h3>${esc(g.question)}</h3><p>${esc(g.example)}</p>`:""}
  <p><a href="/cards/${other.slug}.html">${esc(other.name)} 조건 보기</a> · 비교 카드 연회비 ${esc(feeText(other))}</p>
  <h3>월 지출에 따른 ${esc(g.target||"국내 일반 결제")} 예시</h3>
  <p>전월 기준 · ${esc(tier)}${g.mileUnit?"":" (첫 적용 구간)"}. 이번 달 지출만 바꿨어요. ${esc(basis)}</p>
  ${tbl2(["월 총액","대상 결제액","예상 혜택","연회비 회수"],rows)}
  ${fee?`<p>본인 최저 연회비 ${won2(fee)} 기준으로 월평균 ${won2(Math.ceil(fee/12))} 상당이 필요해요. 같은 혜택이 매달 반복되는 경우예요.</p>`:""}</section>\n`;
}

function pageCard(c) {
  const url = `${SITE}/cards/${c.slug}.html`, i = ISSM[c.ikey] || ISSM.etc, tn = c.type === "credit" ? "신용카드" : "체크카드", p = c.picking || {};
  const rel = cardPeers(c);
  const faq = cardFaq(c), src = c.sources || [];
  const ld = [{ "@context": "https://schema.org", "@type": "Article", headline: c.title, description: c.description, datePublished: c.date, dateModified: cardRevision(c), author: { "@type": "Person", name: "숨차" }, publisher: { "@type": "Organization", name: "숨차의 경제노트" }, mainEntityOfPage: url }];
  if (faq.length) ld.push({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(f => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });
  let s = head({ title: c.title, desc: c.description, url, image: c.plate?.startsWith("/") ? SITE+c.plate : SITE+"/og-cards.png", extra: CARD_CSS + toolsHead + `<script type="application/ld+json">${JSON.stringify(ld)}</script>` }) + rails;
  s += `<div class="wrap">\n${headerFor(`/cards/${c.type}/${c.ikey}/`)}\n<main class="post">\n`;
  s += `<nav class="crumb" aria-label="위치"><a href="/cards/">카드 모음</a> › <a href="/cards/${c.type}/">${tn}</a> › <a href="/cards/${c.type}/${c.ikey}/">${esc(i.name)}</a></nav>\n`;
  s += `<h1>${esc(c.title)}</h1>\n<p class="post-meta"><a href="/about.html#editorial">숨차 · 작성 기준</a> · ${fmtDate(c.date)} 작성${c.updated && c.updated !== c.date ? ` · ${fmtDate(c.updated)} 수정` : ""} · <a href="#references">자료 기준 ${fmtDate(c.checked || c.updated || c.date)} · 출처 ${src.length}건</a></p>\n`;
  s += `<p class="annual-fee">${annualFee(c)}</p>\n`;
  s += `<div class="chero">${cardVis(c, true)}</div>\n${c.plate ? `<p class="ccredit">카드 이미지: ${esc(i.name)} 공식 홈페이지 · 실제 발급 디자인은 선택에 따라 다를 수 있어요</p>\n` : ""}`;

  const m = c.mileage, direct = m?.kind === 'direct';
  const caps = CARD_FACETS[c.slug];
  if (cases[c.slug]) {
    const tierRows=c.tiers.rows.filter(([label])=>!["월 지출","연회비 기준"].includes(label));
    const extra = direct ? c.benefits.filter(r=>r[0]==="연간 보너스" || !r[1].includes("마일")) : [];
    s += `<article class="post-body"><div id="c1"><b>${esc(c.name)}</b> · ${esc(c.min)} · ${esc(c.hook)}</div>
    ${spendingCase(c)}
    <h2 id="c2">${direct?"사용처별 적립과 부가서비스":esc(c.name)+" 할인·적립 조건"}</h2>
    ${direct ? tbl2(["사용처",(m.unit||"1,000원")+"당","100만원 결제 시"],m.scenarios) + (extra.length?tbl2(["부가서비스","내용","조건"],extra):"") : tbl2(["구분","혜택","한도"],c.benefits)}
    <h2 id="c3">전월실적과 한도</h2>${tbl2(c.tiers.head,tierRows)}
${direct || tierRows.some(r=>r[0]==="월 한도") ? "" : "<p>"+esc(caps.monthly)+"</p>"}
    <h2 id="c4">${direct?(cases[c.slug].limitCase?"한도와 연회비를 반영한 계산":"마일리지 계산 기준"):won2(p.spend)+" 결제 내역"}</h2>
    ${direct ? "<p>"+esc(cases[c.slug].limitCase || m.note)+"</p>" : tbl2(["사용처","쓴 돈","혜택","계산"],pointRows(c))+"<p>"+esc(reward(c))+" · "+(unit(c)==="원"?"피킹률":"적립 비율")+" "+esc(String(p.rate))+"% (연회비 차감 전)</p>"}
    <h2 id="c5">선택 전 확인할 점</h2>
    <p><b>추천 대상</b> · ${esc(c.fit.join(" "))}</p>
    ${direct && cases[c.slug].limitCase && c.slug.startsWith("hyundai-") ? "" : "<p>"+esc(c.pros.join(" "))+"</p>"}<p>${esc(c.cons.join(" "))}</p>
`;
  } else {
  if (m) {
    s += `<section class="post-body"><h2>대한항공 마일리지 · ${direct ? '직접 적립' : '포인트 전환'}</h2>
    ${tbl2(['구분','예상 마일·한도'], [['국내 일반 100만원',m.estimate],['월 한도',m.monthly || caps.monthly],['연간 한도',m.annual]])}
    <p>${esc(m.note)}</p></section>`;
  }
  if (caps?.lounge || caps?.feeFree) {
    s += `<section class="post-body"><h2>공항·해외 이용 혜택</h2>${tbl2(['혜택','이용 조건'], [['공항 라운지 무료',caps.lounge],['해외 결제 수수료 면제',caps.feeFree]].filter(r => r[1]))}</section>`;
  }
  if (caps && !direct) {
    const limits = new Map([[caps.monthly, c.hook || "대표 혜택"]]);
    for (const [, , note, limit] of caps.offers) {
      if (!limits.has(limit)) limits.set(limit, note);
      else if (limit !== caps.monthly && !limits.get(limit).includes(note)) limits.set(limit, limits.get(limit) + " / " + note);
    }
    s += `<section class="post-body"><h2>한 달에 얼마나 받을 수 있나요?</h2>
    ${tbl2(["혜택", "월 한도·적용 조건"], Array.from(limits, ([limit, label]) => [label, limit]))}
    <p class="post-note">실적과 한도가 여러 개면 앞에서부터 짝을 이뤄요. 이용액은 혜택이 적용되는 결제 금액이에요. 통합 한도는 여러 혜택이 함께 써요.</p></section>\n`;
  }
  if (c.lead) s += `<p class="post-lead">${esc(c.lead)}</p>\n`;
  const toc = [["c1", "기본 정보"], ["c2", "주요 혜택"], ["c3", "전월실적·혜택 한도"], ["c4", direct ? "100만원 예상 마일" : unit(c)==='원'?'절감액 계산':'적립액 계산'], ["c5", "장점과 단점"]];
  s += `<nav class="post-toc" aria-label="목차"><b>목차</b><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join("")}</ol></nav>\n`;
  s += `<!-- [글 광고 자리] 애드센스 승인 후 광고 코드를 아래 칸 안에 넣어요 -->\n<div class="ad-slot" id="adPost"></div>\n<article class="post-body">\n`;
  s += `<h2 id="c1">1. ${esc(c.name)} 기본 정보</h2>\n${tbl2(["항목", "내용"], c.info || [])}\n`;
  s += `<h2 id="c2">2. ${esc(c.name)} 주요 혜택</h2>\n${tbl2(["구분", "혜택", "조건·한도"], c.benefits || [])}\n`;
  if (c.tiers) s += `<h2 id="c3">3. 전월실적과 혜택 한도</h2>\n${tbl2(c.tiers.head, c.tiers.rows)}\n`;
  if (direct) {
    s += `<h2 id="c4">4. 사용처별 100만원 예상 마일</h2><p>${esc(m.caption || '전월 50만원 이상 · 적립 한도 내')}. 각 행은 대상 금액 100만원을 따로 결제한 예시예요. 연간 보너스와 한시 행사는 제외했어요.</p>
    ${tbl2(['사용처',(m.unit || '1,000원')+'당','100만원 결제 시'],m.scenarios)}`;
  } else if (p.rows) {
    s += `<h2 id="c4">4. ${unit(c)==="원"?"할인·절감액":"적립액"} 계산 · 월 ${won2(p.spend)} 예시</h2>\n<p>${unit(c)==="원"?"아래 결제 조합에서 줄어든 비용을 총지출로 나눠 비율을 계산합니다.":"지출 대비 적립 비율은 적립 수량 기준입니다. 실제 원화 가치는 사용처와 전환 방식에 따라 달라집니다."}</p>\n`;
    s += tbl2(["사용처", "쓴 돈", "받는 혜택", "계산"], pointRows(c).concat([["합계", won2(p.spend), reward(c), `${unit(c)==="원"?"피킹률":"적립 비율"} ${p.rate}%`]]));
    if (unit(c)!=="원") s += `<p>이 예시의 적립량은 <b>${reward(c)}</b>입니다. 아래 계산에서 단위당 가치와 실제 이용 개월 수를 바꿔 보세요.</p>`;
    else if (p.result) s += `<p>${esc(p.result)}</p>\n`;
    else s += `<p>한 달 ${won2(p.spend)}을 쓰면 <b>${won2(p.benefit)}</b>을 돌려받아 피킹률은 <b>${p.rate}%</b>예요.${p.fee_m ? ` 연회비를 12개월로 나눈 ${won2(p.fee_m)}을 빼면 예상 순혜택은 ${won2(p.net)}, ${p.net_rate}%예요.` : ""}</p>\n`;
    if (c.picknote) s += `<p>${esc(c.picknote)}</p>\n`;
  }
  s += `<h2 id="c5">5. ${esc(c.name)} 장점과 단점</h2>\n<div class="pc-grid"><div><h3>장점</h3><ul>${(c.pros || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div><div><h3>단점</h3><ul>${(c.cons || []).map(x => `<li>${esc(x)}</li>`).join("")}</ul></div></div>\n`;
  if ((c.fit || []).length) s += `<h3>이런 분께 맞아요</h3><ul>${c.fit.map(x => `<li>${esc(x)}</li>`).join("")}</ul>\n`;
  }
  s += `</article>\n${annualTool(c, lowestFee(c))}\n${cardComparison(c, rel)}\n<a class="post-cta" href="/cards.html"><span>카드 혜택 계산기에 등록된 10종 비교하기</span><b>→</b></a>\n`;
  if (faq.length) s += `<section class="post-faq"><h2>자주 묻는 질문</h2>${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("")}</section>\n`;
  if (src.length) s += references(src, c.checked || c.updated || c.date);
  if (rel.length) s += `<section class="post-rel"><h2>함께 보면 좋은 카드</h2><ul class="cgrid">${rel.map(cardLi).join("")}</ul></section>\n`;
  s += `<p class="post-note">${c.plate ? "카드 이미지는 카드사 공식 홈페이지의 이미지를 불러온 것이고" : "카드 이미지는 실제 카드 디자인이 아니라 이해를 돕기 위한 그림이고"}, 카드 발급(제휴) 링크는 넣지 않았어요. 부가서비스는 카드사 사정으로 바뀔 수 있으니 신청 전 상품설명서와 약관을 꼭 확인하세요.</p>\n`;
  s += `</main>\n${bottom}\n</div>\n${coupangScript}${tail}`;
  return s;
}
if (CARD_LIST.length) {
  await mkdir("site/cards", { recursive: true });
  await writeFile("site/cards/index.html", pageCardList("", ""));
  for (const [t] of TYPES) {
    await mkdir(`site/cards/${t}`, { recursive: true });
    await writeFile(`site/cards/${t}/index.html`, pageCardList(t, ""));
    for (const k of [...new Set(CARD_LIST.filter(c => c.type === t).map(c => c.ikey))]) { await mkdir(`site/cards/${t}/${k}`, { recursive: true }); await writeFile(`site/cards/${t}/${k}/index.html`, pageCardList(t, k)); }
  }
  for (const c of CARD_LIST) await writeFile(`site/cards/${c.slug}.html`, pageCard(c));
  console.log(`카드 ${CARD_LIST.length}종 페이지 생성`);
}

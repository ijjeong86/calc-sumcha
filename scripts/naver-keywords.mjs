// 네이버 검색광고 키워드도구에서 월 검색량·경쟁 정도·연관 키워드를 받아 keywords/에 저장해요.
// 키는 GitHub Secrets에만 있어요: NAVER_AD_CUSTOMER_ID, NAVER_AD_ACCESS_KEY, NAVER_AD_SECRET_KEY
// 결과: SEEDS로 조회하면 keywords/query.*, 아니면 keywords/latest.*
// 조회할 말: SEEDS 환경변수(쉼표로 구분)가 있으면 그것, 없으면 keywords/seeds.txt
import crypto from "node:crypto";
import fs from "node:fs";

const { NAVER_AD_CUSTOMER_ID: CID, NAVER_AD_ACCESS_KEY: KEY, NAVER_AD_SECRET_KEY: SECRET } = process.env;
if (!CID || !KEY || !SECRET) { console.log("네이버 검색광고 키가 없어서 건너뛰어요"); process.exit(0); }

const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const fromEnv = (process.env.SEEDS || "").split(",");
const fromFile = fs.existsSync("keywords/seeds.txt")
  ? fs.readFileSync("keywords/seeds.txt", "utf8").split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"))
  : [];
// SEEDS에 "|"를 넣으면 묶음별로 따로 조회해요(묶음마다 5개까지). 글 하나의 후보 키워드끼리 묶을 때 써요.
const clean = (s) => s.replace(/\s+/g, "").trim();
const raw = process.env.SEEDS || "";
const groups = raw.includes("|")
  ? raw.split("|").map((g) => [...new Set(g.split(",").map(clean).filter(Boolean))].slice(0, 5)).filter((g) => g.length)
  : null;
const seeds = groups ? [...new Set(groups.flat())] : [...new Set((fromEnv.some((s) => s.trim()) ? fromEnv : fromFile).map(clean).filter(Boolean))];
if (!seeds.length) { console.log("조회할 키워드가 없어요"); process.exit(0); }

const num = (v) => (typeof v === "number" ? v : /</.test(String(v)) ? 5 : Number(v) || 0);
async function call(hints) {
  const path = "/keywordstool", ts = String(Date.now());
  const sig = crypto.createHmac("sha256", SECRET).update(`${ts}.GET.${path}`).digest("base64");
  const url = `https://api.searchad.naver.com${path}?showDetail=1&hintKeywords=${encodeURIComponent(hints.join(","))}`;
  const r = await fetch(url, { headers: { "X-Timestamp": ts, "X-API-KEY": KEY, "X-Customer": CID, "X-Signature": sig } });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return (await r.json()).keywordList || [];
}

const rows = new Map();
const seedRows = [];
const seen = new Set();
const groupOut = [];
const batches = groups || Array.from({ length: Math.ceil(seeds.length / 5) }, (_, i) => seeds.slice(i * 5, i * 5 + 5));
for (const group of batches) {
  let list = [];
  try { list = await call(group); } catch (e) { console.log("실패:", group.join(","), e.message); continue; }
  for (const k of list) {
    const row = { kw: k.relKeyword, pc: num(k.monthlyPcQcCnt), mo: num(k.monthlyMobileQcCnt), comp: k.compIdx || "" };
    row.total = row.pc + row.mo;
    if (group.includes(k.relKeyword)) { if (!seen.has(row.kw)) { seen.add(row.kw); seedRows.push({ ...row, seed: true }); } }
    else if (!rows.has(row.kw)) rows.set(row.kw, { ...row, from: group.join(",") });
  }
  if (groups) groupOut.push({ hints: group, related: list.filter((k) => !group.includes(k.relKeyword)).map((k) => ({ kw: k.relKeyword, total: num(k.monthlyPcQcCnt) + num(k.monthlyMobileQcCnt), comp: k.compIdx || "" })).sort((a, b) => b.total - a.total).slice(0, 15) });
  await new Promise((r) => setTimeout(r, 400));
}
const related = [...rows.values()].sort((a, b) => b.total - a.total).slice(0, 300);
seedRows.sort((a, b) => b.total - a.total);

const name = fromEnv.some((s) => s.trim()) ? "query" : "latest"; // 글쓰기 전 직접 조회는 query, 아침 기본 조회는 latest
const out = { date: today, seeds, seedRows, related, ...(groups ? { groups: groupOut } : {}) };
fs.mkdirSync("keywords", { recursive: true });
fs.writeFileSync(`keywords/${name}.json`, JSON.stringify(out, null, 1));
const fmt = (n) => n.toLocaleString("ko-KR");
const table = (list) => ["| 키워드 | 월 검색량 | 모바일 | 경쟁 |", "|---|---|---|---|", ...list.map((r) => `| ${r.kw} | ${fmt(r.total)} | ${fmt(r.mo)} | ${r.comp} |`)].join("\n");
fs.writeFileSync(`keywords/${name}.md`, `# 네이버 키워드 조회 (${today})\n\n조회한 말: ${seeds.join(", ")}\n\n## 조회한 키워드\n\n${table(seedRows)}\n\n## 연관 키워드 (검색량 순 상위 100)\n\n${table(related.slice(0, 100))}\n`);
console.log(`키워드 ${seedRows.length}개, 연관 키워드 ${related.length}개 저장`);

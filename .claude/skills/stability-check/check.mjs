// 안정성 검사 중 기계로 판정되는 것 — 화면 스모크와 데이터 무결성. 읽기만 하고 아무것도 고치지 않는다
//
//   node .claude/skills/stability-check/check.mjs smoke http://localhost:3210
//   node .claude/skills/stability-check/check.mjs data <비교할 커밋>
//
// 저장소 루트에서 실행한다. 실패가 하나라도 있으면 exit 1이다.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [mode, arg] = process.argv.slice(2);
const failures = [];
const fail = (message) => failures.push(message);

const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));

async function loadRedirects() {
  const file = pathToFileURL(path.resolve("next.config.ts")).href;
  const { default: config } = await import(file);
  return config.redirects();
}

async function smoke(base) {
  // 자동으로 따라가지 않아야 뜻하지 않은 리다이렉트도 200이 아닌 것으로 드러난다
  const get = (pathname) =>
    fetch(new URL(pathname, base), {
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });

  const xml = await (await get("/sitemap.xml")).text();
  const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );

  // 사이트맵이 비면 아래 검사가 0건으로 통과한다. 상세 수를 데이터와 맞춰 본다
  const churches = readJson("data/churches.json").length;
  const details = paths.filter((p) => p.startsWith("/churches/")).length;
  if (details !== churches) {
    fail(`사이트맵의 교회 상세 ${details}건 ≠ 데이터 ${churches}건 (빌드가 낡았을 수 있다)`);
  }

  const queue = [...paths];
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (queue.length) {
        const pathname = queue.shift();
        try {
          const response = await get(pathname);
          await response.arrayBuffer();
          if (response.status !== 200) {
            fail(`${response.status} ${decodeURI(pathname)}`);
          }
        } catch (error) {
          fail(`응답 없음 ${decodeURI(pathname)} (${error.message})`);
        }
      }
    }),
  );
  console.log(`사이트맵 경로 ${paths.length}건 요청 (교회 상세 ${details}건)`);

  const missing = await get("/churches/no-such-church");
  if (missing.status !== 404) fail(`없는 교회 id가 404가 아니라 ${missing.status}`);
  console.log(`없는 교회 id → ${missing.status}`);

  const redirects = await loadRedirects();
  for (const { source, destination } of redirects) {
    const from = await get(source);
    const location = from.headers.get("location");
    const target = location && new URL(location, base).pathname;
    if (from.status !== 308 || target !== destination) {
      fail(`옛 URL이 넘어가지 않는다: ${from.status} ${decodeURI(source)}`);
      continue;
    }
    const to = await get(destination);
    if (to.status !== 200) {
      fail(`옛 URL의 도착지가 ${to.status}: ${decodeURI(destination)}`);
    }
  }
  console.log(`옛 URL 리다이렉트 ${redirects.length}건 확인`);
}

async function data(ref) {
  const before = JSON.parse(
    execFileSync("git", ["show", `${ref}:data/churches.json`], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }),
  ).map((church) => church.id);
  const after = readJson("data/churches.json").map((church) => church.id);
  const excluded = new Set(
    readJson("data/excluded.json").churches.map((church) => church.id),
  );
  const redirected = new Set(
    (await loadRedirects()).map(({ source }) => decodeURI(source)),
  );

  const now = new Set(after);
  const old = new Set(before);
  console.log(`교회 ${before.length} → ${after.length}건 (기준 ${ref})`);
  for (const id of after) if (!old.has(id)) console.log(`  새 id: ${id}`);

  for (const id of before) {
    if (now.has(id)) continue;
    if (excluded.has(id)) console.log(`  사라짐(excluded.json): ${id}`);
    else if (redirected.has(`/churches/${id}`)) console.log(`  사라짐(리다이렉트 있음): ${id}`);
    else fail(`사라진 id에 제외 기록도 리다이렉트도 없다: ${id}`);
  }
  if (now.size !== after.length) fail("churches.json에 중복 id가 있다");
  for (const id of excluded) if (now.has(id)) fail(`제외한 교회가 되살아났다: ${id}`);
}

if (mode === "smoke" && arg) await smoke(arg);
else if (mode === "data" && arg) await data(arg);
else {
  console.error("사용법: check.mjs smoke <서버 주소> | data <비교할 커밋>");
  process.exit(2);
}

for (const message of failures) console.error(`실패: ${message}`);
console.log(failures.length ? `실패 ${failures.length}건` : "통과");
process.exitCode = failures.length ? 1 : 0;

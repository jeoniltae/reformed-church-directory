// 원본 CSV를 data/churches.json으로 변환한다 — 오프라인 배치, 앱 런타임과 분리

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  isSuspectPhone,
  normalizePhone,
  normalizeUrl,
} from "../src/lib/church-utils.ts";
import type { Church } from "../src/types/church.ts";
import {
  buildDenominationIndex,
  type DenominationTable,
  normalizeDenomination,
  syncChurchLists,
} from "./lib/denominations.mts";
import { validateLocationNote } from "./lib/church-edit.mts";
import { todayInSeoul } from "./lib/date.mts";
import { readSource } from "./lib/source.mts";
import { stampUpdatedDates } from "./lib/updated-dates.mts";

const OUTPUT = "data/churches.json";
const DEAD_LINKS = "data/dead-links.json";
const GEOCODE = "data/geocode.json";
const DENOMINATIONS = "data/denominations.json";
const EXCLUDED = "data/excluded.json";
const NOTICES = "data/notices.json";
const SOURCE = "자체 수집";
const ADDITIONS = "data/additions.json";
const UPDATED_DATES = "data/updated-dates.json";

// 경고가 있어도 기본 동작은 exit 0이다(손으로 돌려 보고 판단하는 도구라서).
// --strict를 주면 경고 하나에도 실패로 끝난다 — 자동화가 게이트로 쓰는 길이다.
const STRICT = process.argv.includes("--strict");

// 생존 확인에서 죽은 것으로 판정된 URL. 원본 CSV를 고치지 않으므로
// 이 목록이 없으면 다음 변환에서 되살아난다.
const deadLinks = new Set<string>(
  (JSON.parse(readFileSync(DEAD_LINKS, "utf8")) as { links: { url: string }[] }).links.map(
    (l) => l.url,
  ),
);

// 삭제 요청받은 교회. churches.json에서 지우기만 하면 원본 CSV에서
// 다음 변환 때 되살아나므로, 입구인 여기서 항상 걸러낸다.
const excluded = new Set<string>(
  (
    JSON.parse(readFileSync(EXCLUDED, "utf8")) as {
      churches: { id: string }[];
    }
  ).churches.map((c) => c.id),
);

// 도로명주소 API 조회 결과. status가 'ok'인 건만 주소를 교체한다.
// 다중 후보·검색 실패는 1순위가 맞다는 보장이 없어 원본을 유지한다.
type Geo = {
  id: string;
  status: string;
  reason?: string;
  original: { address: string };
  // coord는 geocode:coords가 채운다. 주소와 같은 조회에서 나온 값이라 낡음 판정도 같이 받는다
  matched?: { roadAddr: string; coord?: { lat: number; lng: number } };
};
const geocode = new Map<string, Geo>(
  (JSON.parse(readFileSync(GEOCODE, "utf8")) as { entries: Geo[] }).entries.map((g) => [
    g.id,
    g,
  ]),
);

// 교회별 '알려진 한계' 안내. 사람이 쓴 문구를 그대로 얹는다 — 여기서 문구를
// 만들어내지 않는다. 화면에 나가는 말이므로 원본은 사람이 손대는 파일에 둔다.
type NoticeRow = {
  id: string;
  message: string;
  contact?: { label: string; phone: string };
};
const notices = new Map<string, NoticeRow>(
  (JSON.parse(readFileSync(NOTICES, "utf8")) as { notices: NoticeRow[] }).notices.map(
    (n) => [n.id, n],
  ),
);

// 교단 표기 판정표. 매핑표는 여기서만 읽고 앱 번들에는 들어가지 않는다.
const denominationTable = JSON.parse(readFileSync(DENOMINATIONS, "utf8")) as DenominationTable;
const denominations = buildDenominationIndex(denominationTable);

const { rows, droppedColumns, addedCount } = readSource();

const warnings: string[] = [];
const churches: Church[] = [];
const fixedCount = {
  address: 0,
  phone: 0,
  pastor: 0,
  homepage: 0,
  name: 0,
  subRegion: 0,
  region: 0,
  denomination: 0,
  locationNote: 0,
};
let droppedLinks = 0;
let normalizedAddresses = 0;
let withCoords = 0;
let grouped = 0;
let renamedDenoms = 0;
let excludedCount = 0;
let noticed = 0;
const unmappedDenoms: string[] = [];

for (const row of rows) {
  if (excluded.has(row.id)) {
    excludedCount++;
    continue;
  }

  if (row.fixed.address) fixedCount.address++;
  if (row.fixed.phone) fixedCount.phone++;
  if (row.fixed.pastor) fixedCount.pastor++;
  if (row.fixed.homepage) fixedCount.homepage++;
  if (row.fixed.name) fixedCount.name++;
  if (row.fixed.subRegion) fixedCount.subRegion++;
  if (row.fixed.region) fixedCount.region++;
  if (row.fixed.denomination) fixedCount.denomination++;
  if (row.fixed.locationNote) fixedCount.locationNote++;

  // 조회는 rawAddress로 했다. 그 사이 주소가 바뀌었으면 낡은 결과로 덮어쓰지 않는다.
  let address = row.rawAddress;
  let coord: { lat: number; lng: number } | undefined;
  const geo = geocode.get(row.id);
  if (geo?.status === "ok" && geo.matched) {
    if (geo.original.address === row.rawAddress) {
      address = geo.matched.roadAddr;
      normalizedAddresses++;
      // 좌표는 이 주소에 대해 조회한 것이므로 주소가 낡지 않았을 때만 함께 반영한다
      coord = geo.matched.coord;
    } else {
      warnings.push(
        `geocode 결과가 낡음 → ${row.name}: 재조회 필요 (npm run normalize:addresses)`,
      );
    }
  }
  // **조회 실패가 조용히 지나가지 않게 한다 (2026-11-09).** 승인키가 만료됐을 때 조회는
  // 오류를 기록만 하고 exit 0으로 끝나, 좌표 없는 교회가 경고 없이 구워졌다.
  // 다중 후보·검색 실패는 사람이 볼 일이라 경고하지 않는다 — 여기서 잡는 것은 재조회로 풀리는 실패뿐이다
  if (geo?.status === "apiError") {
    warnings.push(
      `주소 조회 실패(API 오류) → ${row.name}: ${geo.reason ?? "사유 없음"} — 승인키 확인 후 npm run normalize:addresses -- --only=${row.name}`,
    );
  } else if (geo?.status === "ok" && geo.original.address === row.rawAddress && !coord) {
    warnings.push(`좌표 없음 → ${row.name}: npm run geocode:coords 필요 (좌표 승인키 확인)`);
  }

  const church: Church = {
    id: row.id,
    name: row.name,
    region: row.region,
    address,
    pastor: row.pastor,
    source: SOURCE,
  };
  if (coord) {
    church.lat = coord.lat;
    church.lng = coord.lng;
    withCoords++;
  }
  if (row.subRegion) church.subRegion = row.subRegion;
  if (row.denomination) {
    const normalized = normalizeDenomination(
      row.denomination,
      row.id,
      denominations,
    );
    if (normalized) {
      church.denomination = normalized.denomination;
      if (normalized.denominationGroup) {
        church.denominationGroup = normalized.denominationGroup;
        grouped++;
      }
      if (normalized.denomination !== row.denomination) renamedDenoms++;
    } else {
      // 표에 없는 표기다. 원본을 그대로 두고 사람이 판정표에 추가하게 한다 —
      // 조용히 비우면 확장 때 교단이 사라진 것을 알아챌 수 없다.
      church.denomination = row.denomination;
      unmappedDenoms.push(`${row.name}: ${row.denomination}`);
    }
  }
  if (row.phone) {
    church.phone = normalizePhone(row.phone);
    if (isSuspectPhone(row.phone)) {
      warnings.push(`전화번호 형식 확인 필요 → ${row.name}: ${row.phone}`);
    }
  }
  if (row.homepage) {
    const url = normalizeUrl(row.homepage);
    if (deadLinks.has(url)) droppedLinks++;
    else church.homepage = url;
  }
  // 이전한 주소는 죽은 링크 판정 뒤에 얹는다. 원본 URL은 여전히 죽은 것이므로
  // dead-links 매칭 집계를 건드리지 않아야 "매칭되지 않았다" 경고가 헛울리지 않는다.
  if (row.homepageCorrected) {
    church.homepage = normalizeUrl(row.homepageCorrected);
  }
  // 빈 값이면 키를 넣지 않는다 — 상세 화면이 빈 줄을 그리지 않고, 최종 수정 비교도 흔들리지 않는다.
  // CLI와 같은 검사를 여기서 다시 한다 — 파일을 손으로 고치면 CLI를 건너뛴다. 걸리면 **싣지 않는다**:
  // 세대 주소는 한 번 배포되면 git 이력에서 지울 수 없다 (2026-12-13 리뷰)
  if (row.locationNote) {
    const locationError = validateLocationNote(row.locationNote);
    if (locationError) warnings.push(`장소 안내를 싣지 않았다 → ${row.name}: ${locationError}`);
    else church.locationNote = row.locationNote;
  }
  // 안내는 맨 뒤에 얹는다 — 위에서 채운 값들을 두고 "이건 확인 못 했다"고 말하는 층이다
  const notice = notices.get(row.id);
  if (notice) {
    church.notice = { message: notice.message };
    if (notice.contact) {
      church.notice.contact = {
        label: notice.contact.label,
        // 교회 전화와 같은 표기로 통일한다. 화면에서 나란히 보이는 값이다
        phone: normalizePhone(notice.contact.phone),
      };
    }
    noticed++;
  }

  churches.push(church);
}

// 교회별 `최종 수정` 날짜. 덮어쓰기 직전의 churches.json과 비교해 사실이 바뀐 교회만 찍는다.
// **원장이 없으면 여기서 실패하게 둔다** — 빈 원장으로 대신하면 전 교회가 오늘 날짜로 조용히 덮인다.
// **원장을 먼저 쓴다.** 그 뒤 churches.json 쓰기가 실패해도 다음 실행이 변경을 다시 찾는다.
// 순서가 반대면 새 값만 저장되고 변경 흔적이 사라져 옛 날짜가 그대로 굳는다
const ledger = JSON.parse(readFileSync(UPDATED_DATES, "utf8")) as {
  note: string;
  dates: Record<string, string>;
};
const previous = existsSync(OUTPUT)
  ? (JSON.parse(readFileSync(OUTPUT, "utf8")) as Church[])
  : null;
const updatedDates = stampUpdatedDates(previous, churches, ledger.dates, todayInSeoul());
for (const church of churches) church.updatedAt = updatedDates[church.id];
const movedDates = churches.filter((c) => c.updatedAt !== ledger.dates[c.id]).length;

writeFileSync(
  UPDATED_DATES,
  JSON.stringify({ note: ledger.note, dates: updatedDates }, null, 2) + "\n",
  "utf8",
);
writeFileSync(OUTPUT, JSON.stringify(churches, null, 2) + "\n", "utf8");

// 판정표의 count·churches는 데이터에서 세는 값이라 여기서 맞춘다(손으로 두면 낡는다 — 2026-11-02).
// 판정·hint·perChurch는 건드리지 않고, 바뀐 행이 있을 때만 파일을 쓴다
const synced = syncChurchLists(
  denominationTable,
  rows.filter((r) => !excluded.has(r.id)).map((r) => ({ name: r.name, denomination: r.denomination })),
);
if (synced.changed.length) {
  writeFileSync(DENOMINATIONS, JSON.stringify(synced.table, null, 2) + "\n", "utf8");
}

console.log(`${churches.length}건 → ${OUTPUT}`);
console.log(`원본 CSV 이후 신규 등록: ${addedCount}건 (${ADDITIONS})`);
console.log(`삭제 요청으로 제외: ${excludedCount}건 / ${excluded.size}건 등록 (${EXCLUDED})`);
console.log(`버린 열: ${droppedColumns.length ? droppedColumns.join(", ") : "없음"}`);
console.log(
  `죽은 링크로 비운 homepage: ${droppedLinks}건 (등록 ${deadLinks.size}건, ${DEAD_LINKS})`,
);
console.log(
  `사람이 교정한 값: 주소 ${fixedCount.address} · 전화 ${fixedCount.phone} · 담임목사 ${fixedCount.pastor} · 홈페이지 ${fixedCount.homepage} · 교회명 ${fixedCount.name} · 시도 ${fixedCount.region} · 시군구 ${fixedCount.subRegion} · 교단 ${fixedCount.denomination} · 장소 안내 ${fixedCount.locationNote}`,
);
console.log(
  `도로명주소로 정규화: ${normalizedAddresses}건 / ${geocode.size}건 조회  (${GEOCODE})`,
);
console.log(`좌표 반영: ${withCoords}건 / ${churches.length}건`);
console.log(`알려진 한계 안내: ${noticed}건 / ${notices.size}건 등록 (${NOTICES})`);
console.log(`최종 수정 날짜 갱신: ${movedDates}건 (${UPDATED_DATES})`);
console.log(
  `교단 정규화: 묶음 ${grouped}건 · 표기 교체 ${renamedDenoms}건 · 미등록 ${unmappedDenoms.length}건  (${DENOMINATIONS})` +
    (synced.changed.length ? `\n판정표 교회 목록 갱신: ${synced.changed.join(", ")}` : ""),
);
for (const u of unmappedDenoms) {
  warnings.push(`교단 표기 미등록 → ${u} (${DENOMINATIONS}에 행을 추가할 것)`);
}
if (droppedLinks !== deadLinks.size) {
  warnings.push(
    `dead-links.json의 URL ${deadLinks.size - droppedLinks}건이 원본과 매칭되지 않았다 — 오타 또는 원본 변경`,
  );
}
if (excludedCount !== excluded.size) {
  warnings.push(
    `excluded.json의 id ${excluded.size - excludedCount}건이 원본과 매칭되지 않았다 — id 오타 또는 이미 원본에서 빠짐`,
  );
}
// **교회가 개명·이전하면 id가 바뀌어 안내가 조용히 사라진다.** 그 교회 데이터가
// 여전히 불완전한데 안내만 없어지는 것이 가장 나쁜 결과라 경고로 잡는다.
if (noticed !== notices.size) {
  warnings.push(
    `notices.json의 id ${notices.size - noticed}건이 매칭되지 않았다 — id 오타이거나 교회가 개명·이전해 id가 바뀌었다`,
  );
}
if (warnings.length) {
  console.log(`\n확인 필요 ${warnings.length}건`);
  for (const w of warnings) console.log(`  · ${w}`);
  if (STRICT) process.exit(1);
}

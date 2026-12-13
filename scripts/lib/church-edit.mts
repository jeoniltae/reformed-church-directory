// 교회 데이터 편집의 순수 로직. 파일을 읽지도 쓰지도 않는다 —
// "현재 문서 + 인자 → 새 문서"만 계산하므로 단위 테스트로 전부 고정된다.
//
// **churches.json을 직접 만들지 않는다.** 여기서 고치는 것은 사람이 손대는
// 오버레이 파일들이고, 결과물은 import:source가 다시 굽는다.

import type { AdditionRow, Fix, SourceRow } from "./source.mts";

/**
 * 최상위의 note·fields·주의 같은 설명 키를 잃지 않도록 나머지를 그대로 들고 다닌다.
 * 이 설명들이 파일의 사용법이라 지우면 다음 사람이 형식을 알 수 없다.
 */
type Doc<K extends string, T> = Record<string, unknown> & { [P in K]: T[] };

export type FixEntry = Fix & {
  church?: string;
  original?: string;
  phoneHint?: string;
  pastorHint?: string;
  homepageHint?: string;
  note?: string;
};
export type FixPatch = Partial<Omit<FixEntry, "id">>;
export type AddressFixesDoc = Doc<"fixes", FixEntry>;

export type AdditionEntry = AdditionRow & {
  addedAt?: string;
  sourceNote?: string;
};
export type AdditionsDoc = Doc<"churches", AdditionEntry>;

export type ExcludedEntry = { id: string; reason?: string; requestedAt?: string };
export type ExcludedDoc = Doc<"churches", ExcludedEntry>;

export type NoticeEntry = {
  id: string;
  message: string;
  contact?: { label: string; phone: string };
  reason?: string;
};
export type NoticesDoc = Doc<"notices", NoticeEntry>;

/** 기존 데이터 파일과 같은 모양 — 들여쓰기 2, 끝에 개행. diff를 조용히 유지한다 */
export function serialize(doc: unknown): string {
  return JSON.stringify(doc, null, 2) + "\n";
}

// ── 장소 안내 ────────────────────────────────────────────────────────────

/** 장소 안내(`locationNote`)의 최대 글자 수. "단지 내 커뮤니티센터 2층, 방문 전 연락 바랍니다"가 27자다 */
export const LOCATION_NOTE_MAX = 40;

/**
 * `103동 1502호`·`A동 302호`·`가동 101호` — 아파트 세대 주소 형식.
 * 동이 없는 `상가 205호`는 점포일 수 있어 걸지 않는다. `신림2동 3호선`처럼 지하철 노선이
 * "2동 3호"로 읽히는 오탐은 `(?!선)`으로 뺀다(2026-12-13 리뷰).
 */
const HOUSEHOLD_UNIT = /(?:\d+|[A-Za-z가-힣])\s*동\s*\d+\s*호(?!선)/;

/** 국내 전화번호 형식(02·010·0507 등). 교회 연락처는 따로 있고, 문장에 섞인 번호는 비고 열을 버린 이유다 */
const PHONE = /0\d{1,3}[-.\s]?\d{3,4}[-.\s]?\d{4}/;

/**
 * 장소 안내 입력 검사. 통과하면 `null`, 막히면 이유 한 문장.
 *
 * **장소에 관한 사실 한 문장만 받는다** — 자유 메모가 아니다. 원본 CSV의 `비고`를
 * 버린 이유(사람 이름·직함·전화번호가 섞여 들어왔다)가 그대로 돌아오지 않게 짧게 묶는다.
 * 빈 값은 "지움"이라 통과한다.
 *
 * ⚠️ `103-1502`처럼 동·호 글자가 없는 세대 주소는 못 잡는다. 운영 규칙(church-data 스킬)의 몫이다.
 */
export function validateLocationNote(value: string): string | null {
  const text = value.trim();
  const length = [...text].length;
  if (length > LOCATION_NOTE_MAX) {
    return `장소 안내는 ${LOCATION_NOTE_MAX}자까지다(지금 ${length}자). 장소에 관한 사실 한 문장만 적는다.`;
  }
  if (HOUSEHOLD_UNIT.test(text)) {
    return "장소 안내에 동·호수를 적지 않는다 — 가정의 세대 주소가 공개된다. 가정이면 '가정에서 모입니다. 방문 전 연락 바랍니다'처럼 쓴다.";
  }
  if (PHONE.test(text)) {
    return "장소 안내에 전화번호를 적지 않는다 — 교회 연락처는 전화 칸(--phone=)에 있다.";
  }
  return null;
}

// ── 대상 찾기 ────────────────────────────────────────────────────────────

export type ResolveResult =
  | { status: "ok"; row: SourceRow }
  | { status: "ambiguous"; matches: SourceRow[] }
  | { status: "notFound" };

/**
 * 교회명·출력 id·조회용 id 어느 쪽으로 찾아도 되게 한다.
 *
 * **정확히 일치하는 것을 먼저 본다.** 부분 일치를 먼저 보면 `사랑교회`가
 * `사랑의교회`까지 끌고 와서 후보가 둘이 되고, 정작 이름이 정확한 교회를 못 고른다.
 */
export function resolveTarget(
  rows: readonly SourceRow[],
  query: string,
): ResolveResult {
  const q = query.trim();
  if (!q) return { status: "notFound" };

  const pick = (matches: SourceRow[]): ResolveResult | undefined => {
    if (matches.length === 1) return { status: "ok", row: matches[0] };
    if (matches.length > 1) return { status: "ambiguous", matches };
    return undefined;
  };

  return (
    pick(rows.filter((r) => r.id === q || r.lookupId === q)) ??
    pick(rows.filter((r) => r.name === q)) ??
    pick(
      rows.filter(
        (r) => r.name.includes(q) || r.id.includes(q) || r.lookupId.includes(q),
      ),
    ) ?? { status: "notFound" }
  );
}

// ── 오버레이 갱신 ────────────────────────────────────────────────────────

/** 새 행을 만들 때의 키 순서. address-fixes.json의 fields 설명과 같은 차례다 */
const FIX_KEY_ORDER: readonly (keyof FixEntry)[] = [
  "id",
  "church",
  "original",
  "corrected",
  "phoneHint",
  "phoneCorrected",
  "phoneRemoved",
  "pastorHint",
  "pastorCorrected",
  "homepageHint",
  "homepageCorrected",
  "nameCorrected",
  "subRegionCorrected",
  "regionCorrected",
  "denominationCorrected",
  "locationNoteCorrected",
  "note",
];

function defined<T extends object>(patch: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

// ── 메모 이력 ────────────────────────────────────────────────────────────
//
// **메모는 덮어쓰지 않고 쌓는다 (2026-10-18).** `note`는 한 번의 수정이 아니라 행 전체의
// 교정 근거다. 덮어쓰면 남아 있는 다른 교정의 근거가 사라진다 — 합정동교회 행에서
// 담임목사 교정의 근거가 홈페이지 제보 메모로 덮여 사라졌다(2026-10-17 실측).
//
//   <기존 메모> · [YYYY-MM-DD] <바뀐 값> — <이번 메모>
//
// - 날짜가 기준점이다. 날짜 없는 옛 메모는 그대로 첫 기록으로 둔다
// - 바뀐 값을 함께 적는다 — 기존 행에는 고치기 전 값(…Hint)이 새로 남지 않아서다
// - 줄바꿈은 쓰지 않는다 — 파일의 메모가 전부 한 줄 문장이다
// - 정말 지워야 할 메모는 파일을 직접 고친다. 지우는 옵션을 두면 실수로 쓰게 된다

const HISTORY_SEP = " · ";

/** 이번 수정 한 토막. 쓸 것이 없으면 빈 문자열 */
export function historyEntry(date: string, changes: readonly string[], memo: string): string {
  const what = changes.join(", ");
  const note = memo.trim();
  const body = what && note ? `${what} — ${note}` : what || note;
  if (!body) return "";
  return date ? `[${date}] ${body}` : body;
}

export function appendHistory(existing: string | undefined, entry: string): string {
  const before = existing?.trim() ?? "";
  if (!entry) return before;
  return before ? `${before}${HISTORY_SEP}${entry}` : entry;
}

/** 교정 칸 → 사람이 읽는 이름과 SourceRow에서 현재 값을 꺼내는 법 */
const FIX_LABELS: readonly [keyof FixEntry, string, (r: SourceRow) => string][] = [
  ["nameCorrected", "교회명", (r) => r.name],
  ["regionCorrected", "시도", (r) => r.region],
  ["subRegionCorrected", "시군구", (r) => r.subRegion],
  ["corrected", "주소", (r) => r.rawAddress],
  ["phoneCorrected", "전화", (r) => r.phone],
  ["pastorCorrected", "담임목사", (r) => r.pastor],
  ["homepageCorrected", "홈페이지", (r) => r.homepageCorrected || r.homepage],
  ["denominationCorrected", "교단", (r) => r.denomination],
  ["locationNoteCorrected", "장소 안내", (r) => r.locationNote],
];

/**
 * 이번 교정으로 무엇이 바뀌는지 `이름: 전 → 후`로 적는다. 값이 같은 칸은 건너뛴다.
 * 빈 문자열은 교정 해제라 **무엇으로 돌아가는지**를 원본(교정을 뺀 행)에서 꺼내 적는다.
 */
export function describeFixChanges(
  patch: FixPatch,
  current: SourceRow,
  original?: SourceRow,
  /** 전화 지움을 해제할 때 돌아갈 번호 — 기존 행의 phoneCorrected, 없으면 원본 */
  phone: { restoredPhone?: string } = {},
): string[] {
  const out: string[] = [];
  // 전화 지움은 문자열 교정 칸이 아니라 따로 적는다. 새 번호와 함께 풀리면 아래 phoneCorrected 줄이 (지움)부터 적는다
  if (patch.phoneRemoved === true) out.push(`전화: ${current.phone || "(없음)"} → (지움)`);
  // 빈 phoneCorrected는 새 번호가 아니라 교정 해제다 — 그 줄은 아래 루프가 (지움)부터 적는다
  if (patch.phoneRemoved === false && patch.phoneCorrected === undefined) {
    out.push(`전화: (지움) → ${phone.restoredPhone || "(없음)"}`);
  }
  for (const [key, label, of] of FIX_LABELS) {
    const next = (patch as Record<string, string | undefined>)[key];
    if (next === undefined) continue;
    const from = key === "phoneCorrected" && patch.phoneRemoved === false ? "(지움)" : of(current) || "(없음)";
    // 장소 안내만 빈 값이 "원본으로"가 아니라 "지움"이다 (source.mts SourceRow.locationNote)
    if (key === "locationNoteCorrected") {
      if (next !== of(current)) out.push(`${label}: ${from} → ${next || "(지움)"}`);
      continue;
    }
    if (next === "") out.push(`${label}: 교정 해제(${from} → 원본 ${(original && of(original)) || "(없음)"})`);
    else if (next !== of(current)) out.push(`${label}: ${from} → ${next}`);
  }
  return out;
}

/**
 * **키는 반드시 조회용 id(lookupId)다.** churches.json의 id를 넣으면 이미
 * 개명·이전한 교회에서 조용히 빗나가 교정이 아예 반영되지 않는다.
 *
 * 기존 행은 키 순서를 그대로 두고 값만 덮는다 — 사람이 쓴 파일이라 재배열하지 않는다.
 * **단 `note`는 덮지 않는다** — `patch.note`는 이번 메모이고, 기존 메모 뒤에
 * `history`(날짜·바뀐 값)와 함께 쌓인다(위 "메모 이력").
 */
export function upsertFix(
  doc: AddressFixesDoc,
  lookupId: string,
  patch: FixPatch,
  history: { date: string; changes?: readonly string[] } = { date: "" },
): AddressFixesDoc {
  const { note: memo, ...rest } = patch;
  const clean: FixPatch = defined(rest);
  // 전화 지움 해제는 값이 아니라 키 삭제다 — false를 파일에 남기지 않는다
  const unremovePhone = clean.phoneRemoved === false;
  if (unremovePhone) delete clean.phoneRemoved;
  const index = doc.fixes.findIndex((f) => f.id === lookupId);

  const entry = historyEntry(history.date, history.changes ?? [], memo ?? "");
  if (entry) clean.note = appendHistory(index === -1 ? undefined : doc.fixes[index].note, entry);

  let fixes: FixEntry[];
  if (index === -1) {
    const created: FixEntry = { id: lookupId };
    for (const key of FIX_KEY_ORDER) {
      if (key === "id") continue;
      const v = (clean as Record<string, unknown>)[key];
      if (v !== undefined) (created as Record<string, unknown>)[key] = v;
    }
    fixes = [...doc.fixes, created];
  } else {
    fixes = doc.fixes.map((f, i) => {
      if (i !== index) return f;
      const merged: FixEntry = { ...f, ...clean };
      if (unremovePhone) delete merged.phoneRemoved;
      return merged;
    });
  }

  return { ...doc, fixes };
}

/** 신규 등록은 CSV 뒤에 쌓인다. 중복 판정은 buildRows가 하므로 여기서는 하지 않는다 */
export function appendAddition(
  doc: AdditionsDoc,
  row: AdditionEntry,
): AdditionsDoc {
  return { ...doc, churches: [...doc.churches, row] };
}

/** 같은 id를 두 번 넣지 않는다 — 두 번 제외해도 결과는 같지만 목록이 지저분해진다 */
export function appendExclusion(
  doc: ExcludedDoc,
  id: string,
  reason: string,
  requestedAt: string,
): ExcludedDoc {
  const entry: ExcludedEntry = { id, reason, requestedAt };
  const index = doc.churches.findIndex((c) => c.id === id);
  const churches =
    index === -1
      ? [...doc.churches, entry]
      : doc.churches.map((c, i) => (i === index ? { ...c, ...entry } : c));
  return { ...doc, churches };
}

export function upsertNotice(doc: NoticesDoc, entry: NoticeEntry): NoticesDoc {
  const index = doc.notices.findIndex((n) => n.id === entry.id);
  const notices =
    index === -1
      ? [...doc.notices, entry]
      : doc.notices.map((n, i) => (i === index ? { ...n, ...entry } : n));
  return { ...doc, notices };
}

// ── id 변경의 연쇄 ───────────────────────────────────────────────────────

/** 사이트 공개일. 이전에만 존재한 id는 색인된 적이 없어 리다이렉트가 필요 없다 */
export const PUBLISHED_AT = "2026-09-06";

/**
 * 교회명·시군구를 고치면 id가 바뀌고 네 곳이 함께 움직인다.
 * 하나라도 빠뜨리면 **빌드는 통과하고 증상만 남는다** — 좌표가 사라지거나 404다.
 */
export function idChangeChecklist(oldId: string, newId: string): string[] {
  const source = encodeURI(`/churches/${oldId}`);
  const destination = encodeURI(`/churches/${newId}`);
  return [
    `상세 URL이 /churches/${oldId} → /churches/${newId}로 바뀐다.`,
    `data/geocode.json — entries[].id가 '${oldId}'로 남아 있으면 주소·좌표가 통째로 반영되지 않는다. npm run normalize:addresses -- --only=<교회명> 뒤에 npm run geocode:coords를 다시 돌린다.`,
    `data/notices.json — '${oldId}' 행이 있으면 '${newId}'로 고친다. 안 고치면 안내가 조용히 사라진다.`,
    `data/excluded.json — '${oldId}' 행이 있으면 '${newId}'로 고친다.`,
    `next.config.ts의 redirects()에 아래를 추가한다. source·destination 모두 인코딩된 문자열 그대로 쓴다 — 한글 원문을 쓰면 빌드는 통과하고 404만 남는다.`,
    `      {`,
    `        // /churches/${oldId} → /churches/${newId}`,
    `        source: "${source}",`,
    `        destination: "${destination}",`,
    `        permanent: true,`,
    `      },`,
    `다만 '${oldId}'가 공개일(${PUBLISHED_AT}) 이전에만 존재했다면 색인된 적이 없으므로 리다이렉트를 넣지 않는다.`,
  ];
}

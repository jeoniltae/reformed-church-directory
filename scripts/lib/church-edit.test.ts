// church-edit.mts 단위 테스트
//
// 여기서 지키려는 것 둘.
//  1) **교정의 키는 lookupId다.** 출력 id를 쓰면 개명·이전한 교회에서 조용히 빗나간다.
//  2) **최상위 설명 키(note·fields·주의)를 잃지 않는다.** 그 설명이 파일의 사용법이다.

import { describe, expect, it } from "vitest";
import {
  type AddressFixesDoc,
  type AdditionsDoc,
  appendAddition,
  appendExclusion,
  appendHistory,
  describeFixChanges,
  type ExcludedDoc,
  historyEntry,
  idChangeChecklist,
  type NoticesDoc,
  resolveTarget,
  serialize,
  upsertFix,
  upsertNotice,
  validateLocationNote,
} from "./church-edit.mts";
import type { SourceRow } from "./source.mts";

const row = (over: Partial<SourceRow> = {}): SourceRow => ({
  id: "언약교회-하남시",
  lookupId: "언약교회-강동구", // 이전해서 둘이 다르다 — 실제 데이터에 있는 상황이다
  name: "언약교회",
  region: "경기",
  subRegion: "하남시",
  rawAddress: "경기 하남시 하남대로 412",
  pastor: "최현진",
  denomination: "합신",
  phone: "02-428-3578",
  homepage: "http://www.cvtchurch.org/",
  homepageCorrected: "",
  locationNote: "",
  fixed: {
    address: false,
    phone: false,
    pastor: false,
    homepage: false,
    name: false,
    subRegion: false,
    region: false,
    denomination: false,
    locationNote: false,
  },
  ...over,
});

const ROWS: SourceRow[] = [
  row(),
  row({ id: "사랑교회-서초구", lookupId: "사랑교회-서초구", name: "사랑교회" }),
  row({ id: "사랑의교회-서초구", lookupId: "사랑의교회-서초구", name: "사랑의교회" }),
];

describe("resolveTarget", () => {
  it("출력 id로 찾는다", () => {
    expect(resolveTarget(ROWS, "언약교회-하남시")).toEqual({ status: "ok", row: ROWS[0] });
  });

  // 이전한 교회를 옛 id로 찾는 경우다. 이게 안 되면 교정 이력을 못 따라간다.
  it("조회용 id로도 찾는다", () => {
    expect(resolveTarget(ROWS, "언약교회-강동구")).toEqual({ status: "ok", row: ROWS[0] });
  });

  // 부분 일치를 먼저 보면 `사랑교회`가 `사랑의교회`까지 끌고 와 후보가 둘이 된다.
  it("이름이 정확히 맞으면 부분 일치 후보에 밀리지 않는다", () => {
    expect(resolveTarget(ROWS, "사랑교회")).toEqual({ status: "ok", row: ROWS[1] });
  });

  it("부분 일치로 하나만 남으면 그것을 고른다", () => {
    expect(resolveTarget(ROWS, "언약")).toEqual({ status: "ok", row: ROWS[0] });
  });

  it("부분 일치 후보가 여럿이면 고르지 않고 목록을 돌려준다", () => {
    expect(resolveTarget(ROWS, "교회")).toEqual({
      status: "ambiguous",
      matches: ROWS,
    });
  });

  it("없으면 notFound다", () => {
    expect(resolveTarget(ROWS, "없는교회")).toEqual({ status: "notFound" });
  });

  it("빈 검색어로 아무거나 고르지 않는다", () => {
    expect(resolveTarget(ROWS, "   ")).toEqual({ status: "notFound" });
  });
});

describe("upsertFix", () => {
  const doc = (): AddressFixesDoc => ({
    note: "사람이 확인해 교정한 값.",
    fields: { corrected: "교정한 주소" },
    fixes: [
      { id: "언약교회-강동구", church: "언약교회", original: "서울시 강동구 강일동 69", corrected: "경기 하남시 하남대로 412" },
    ],
  });

  it("새 행을 만들 때 키 순서를 fields 설명과 맞춘다", () => {
    const out = upsertFix(doc(), "사랑교회-서초구", {
      church: "사랑교회",
      note: "제보 #12",
      phoneCorrected: "02-111-2222",
    });
    expect(Object.keys(out.fixes[1])).toEqual(["id", "church", "phoneCorrected", "note"]);
  });

  it("교단 교정은 시도 교정 뒤, 메모 앞에 놓인다", () => {
    const out = upsertFix(doc(), "사랑교회-서초구", {
      note: "판정 요청서",
      denominationCorrected: "고신",
      regionCorrected: "서울",
    });
    expect(Object.keys(out.fixes[1])).toEqual(["id", "regionCorrected", "denominationCorrected", "note"]);
  });

  it("장소 안내 교정은 교단 교정 뒤, 메모 앞에 놓인다", () => {
    const out = upsertFix(doc(), "사랑교회-서초구", {
      note: "제보",
      locationNoteCorrected: "상가 2층",
      denominationCorrected: "고신",
    });
    expect(Object.keys(out.fixes[1])).toEqual(["id", "denominationCorrected", "locationNoteCorrected", "note"]);
  });

  it("기존 행은 키 순서를 그대로 두고 값만 덮는다", () => {
    const out = upsertFix(doc(), "언약교회-강동구", { corrected: "경기 하남시 하남대로 999" });
    expect(out.fixes).toHaveLength(1);
    expect(Object.keys(out.fixes[0])).toEqual(["id", "church", "original", "corrected"]);
    expect(out.fixes[0].corrected).toBe("경기 하남시 하남대로 999");
  });

  it("최상위 설명 키를 잃지 않는다", () => {
    const out = upsertFix(doc(), "새교회-어딘가", { corrected: "어딘가 1" });
    expect(out.note).toBe("사람이 확인해 교정한 값.");
    expect(out.fields).toEqual({ corrected: "교정한 주소" });
  });

  it("undefined는 쓰지 않고, 빈 문자열은 교정 해제로 그대로 쓴다", () => {
    const out = upsertFix(doc(), "언약교회-강동구", {
      phoneCorrected: undefined,
      corrected: "",
    });
    expect(out.fixes[0]).not.toHaveProperty("phoneCorrected");
    expect(out.fixes[0].corrected).toBe("");
  });

  it("전화 지움은 전화 교정 뒤, 담임목사 앞에 놓인다", () => {
    const out = upsertFix(doc(), "사랑교회-서초구", { pastorCorrected: "김목사", phoneRemoved: true, phoneCorrected: "02-1" });
    expect(Object.keys(out.fixes[1])).toEqual(["id", "phoneCorrected", "phoneRemoved", "pastorCorrected"]);
    expect(out.fixes[1].phoneRemoved).toBe(true);
  });

  // false를 파일에 남기지 않는다 — 기존 행 모양 그대로 키만 빠진다
  it("전화 지움 해제(false)는 기존 행에서 키를 지운다", () => {
    const base = doc();
    base.fixes[0] = { ...base.fixes[0], phoneRemoved: true, note: "메모" };
    const out = upsertFix(base, "언약교회-강동구", { phoneRemoved: false });
    expect(out.fixes[0]).not.toHaveProperty("phoneRemoved");
    expect(Object.keys(out.fixes[0])).toEqual(["id", "church", "original", "corrected", "note"]);
  });

  it("새 행에는 전화 지움 해제(false)를 쓰지 않는다", () => {
    const out = upsertFix(doc(), "사랑교회-서초구", { phoneRemoved: false, phoneCorrected: "02-1" });
    expect(out.fixes[1]).not.toHaveProperty("phoneRemoved");
  });

  it("원본 문서를 건드리지 않는다", () => {
    const original = doc();
    upsertFix(original, "언약교회-강동구", { corrected: "바뀐 주소" });
    expect(original.fixes[0].corrected).toBe("경기 하남시 하남대로 412");
  });

  // ⚠️ 메모는 행 전체의 교정 근거다. 덮어쓰면 남아 있는 다른 교정의 근거가 사라진다 —
  // 합정동교회 행에서 담임목사 교정 근거가 홈페이지 제보 메모로 덮였다(2026-10-17 실측).
  describe("메모는 덮어쓰지 않고 쌓는다", () => {
    const withNote = (): AddressFixesDoc => ({
      fixes: [{ id: "언약교회-강동구", pastorCorrected: "최현진", note: "담임 교체 — 홈페이지로 확인" }],
    });

    it("기존 메모 뒤에 [날짜] 바뀐 값 — 메모를 붙인다", () => {
      const out = upsertFix(
        withNote(),
        "언약교회-강동구",
        { homepageCorrected: "https://new.example/", note: "제보 #33" },
        { date: "2026-10-17", changes: ["홈페이지: http://old.example/ → https://new.example/"] },
      );
      expect(out.fixes[0].note).toBe(
        "담임 교체 — 홈페이지로 확인 · [2026-10-17] 홈페이지: http://old.example/ → https://new.example/ — 제보 #33",
      );
    });

    it("메모를 비워도 바뀐 값은 기록된다", () => {
      const out = upsertFix(withNote(), "언약교회-강동구", { phoneCorrected: "02-1" }, {
        date: "2026-10-17",
        changes: ["전화: 02-0 → 02-1"],
      });
      expect(out.fixes[0].note).toBe("담임 교체 — 홈페이지로 확인 · [2026-10-17] 전화: 02-0 → 02-1");
    });

    it("새 행은 이번 기록이 첫 메모가 된다", () => {
      const out = upsertFix(doc(), "사랑교회-서초구", { phoneCorrected: "02-1", note: "제보 #12" }, {
        date: "2026-10-17",
        changes: ["전화: 02-0 → 02-1"],
      });
      expect(out.fixes[1].note).toBe("[2026-10-17] 전화: 02-0 → 02-1 — 제보 #12");
    });

    it("바뀐 것도 메모도 없으면 기존 메모를 그대로 둔다 — 빈 --note=로 지워지지 않는다", () => {
      const out = upsertFix(withNote(), "언약교회-강동구", { note: "" }, { date: "2026-10-17", changes: [] });
      expect(out.fixes[0].note).toBe("담임 교체 — 홈페이지로 확인");
    });
  });
});

describe("historyEntry · appendHistory", () => {
  it("바뀐 값과 메모를 함께 쓴다", () => {
    expect(historyEntry("2026-10-17", ["전화: A → B", "담임목사: C → D"], "제보 #1")).toBe(
      "[2026-10-17] 전화: A → B, 담임목사: C → D — 제보 #1",
    );
  });

  it("한쪽만 있으면 그것만 쓴다", () => {
    expect(historyEntry("2026-10-17", ["전화: A → B"], "")).toBe("[2026-10-17] 전화: A → B");
    expect(historyEntry("2026-10-17", [], "메모만")).toBe("[2026-10-17] 메모만");
  });

  it("쓸 것이 없으면 빈 문자열이다", () => {
    expect(historyEntry("2026-10-17", [], "  ")).toBe("");
  });

  it("날짜가 없으면 대괄호를 붙이지 않는다", () => {
    expect(historyEntry("", [], "메모")).toBe("메모");
  });

  it("기존이 비었으면 이번 기록만, 이번이 비었으면 기존 그대로", () => {
    expect(appendHistory(undefined, "[d] x")).toBe("[d] x");
    expect(appendHistory("옛 메모", "")).toBe("옛 메모");
    expect(appendHistory("옛 메모", "[d] x")).toBe("옛 메모 · [d] x");
  });
});

describe("describeFixChanges", () => {
  const original = row({ phone: "02-원본", homepage: "http://원본/" });

  it("바뀐 칸만 '이름: 전 → 후'로 적는다", () => {
    const current = row({ phone: "02-지금", pastor: "최현진" });
    expect(describeFixChanges({ phoneCorrected: "02-새값", pastorCorrected: "최현진" }, current, original)).toEqual([
      "전화: 02-지금 → 02-새값",
    ]);
  });

  it("교정 해제는 무엇으로 돌아가는지 원본 값과 함께 적는다", () => {
    const current = row({ homepage: "http://원본/", homepageCorrected: "https://교정/" });
    expect(describeFixChanges({ homepageCorrected: "" }, current, original)).toEqual([
      "홈페이지: 교정 해제(https://교정/ → 원본 http://원본/)",
    ]);
  });

  it("교단 교정은 원본 표기 기준으로 적고, 빈 교단은 (없음)이다", () => {
    expect(describeFixChanges({ denominationCorrected: "고신" }, row(), original)).toEqual(["교단: 합신 → 고신"]);
    expect(describeFixChanges({ denominationCorrected: "합신" }, row({ denomination: "" }), original)).toEqual([
      "교단: (없음) → 합신",
    ]);
  });

  // 장소 안내는 빈 값이 "원본으로"가 아니라 "지움"이다 (source.mts SourceRow.locationNote)
  it("장소 안내는 넣기·바꾸기·지우기를 적고, 원본 복귀로 적지 않는다", () => {
    expect(describeFixChanges({ locationNoteCorrected: "풍림상가 2층" }, row(), original)).toEqual([
      "장소 안내: (없음) → 풍림상가 2층",
    ]);
    expect(describeFixChanges({ locationNoteCorrected: "" }, row({ locationNote: "상가 2층" }), original)).toEqual([
      "장소 안내: 상가 2층 → (지움)",
    ]);
    // 이미 없는데 지우면 바뀐 것이 없다
    expect(describeFixChanges({ locationNoteCorrected: "" }, row(), original)).toEqual([]);
  });

  // 전화는 빈 교정값이 지움이 아니다 — 지움은 phoneRemoved로 따로 온다
  it("전화 지움은 현재 번호에서 (지움)으로 적는다", () => {
    expect(describeFixChanges({ phoneRemoved: true }, row(), original)).toEqual(["전화: 02-428-3578 → (지움)"]);
  });

  it("전화 지움 해제는 (지움)에서 돌아갈 번호로 적는다", () => {
    expect(describeFixChanges({ phoneRemoved: false }, row({ phone: "" }), original, { restoredPhone: "02-돌아옴" })).toEqual([
      "전화: (지움) → 02-돌아옴",
    ]);
  });

  it("지운 전화에 새 번호를 넣으면 (지움)에서 새 번호로 한 줄만 적는다", () => {
    expect(
      describeFixChanges({ phoneRemoved: false, phoneCorrected: "02-새값" }, row({ phone: "" }), original, { restoredPhone: "02-옛값" }),
    ).toEqual(["전화: (지움) → 02-새값"]);
  });

  // 빈 전화 교정값은 "새 번호"가 아니라 교정 해제다 — 돌아갈 번호를 기존 교정값으로 적으면 거짓이 된다 (2026-12-13 리뷰)
  it("지움 해제와 전화 교정 해제가 함께 오면 교정 해제 한 줄만 적는다", () => {
    expect(
      describeFixChanges({ phoneRemoved: false, phoneCorrected: "" }, row({ phone: "" }), original, { restoredPhone: "070-교정" }),
    ).toEqual(["전화: 교정 해제((지움) → 원본 02-원본)"]);
  });

  it("메모·참고 칸은 바뀐 값으로 치지 않는다", () => {
    expect(describeFixChanges({ note: "x", church: "언약교회", phoneHint: "02" }, row(), original)).toEqual([]);
  });
});

describe("appendAddition", () => {
  const doc = (): AdditionsDoc => ({ note: "신규 등록", churches: [] });

  it("뒤에 붙이고 설명 키를 지킨다", () => {
    const out = appendAddition(doc(), {
      region: "부산광역시",
      subRegion: "해운대구",
      name: "새교회",
      pastor: "박목사",
      denomination: "고신",
      phone: "051-000-0000",
      address: "부산광역시 해운대구 좌동순환로 100",
      addedAt: "2026-09-13",
    });
    expect(out.churches).toHaveLength(1);
    expect(out.churches[0].name).toBe("새교회");
    expect(out.note).toBe("신규 등록");
  });

  it("원본 문서를 건드리지 않는다", () => {
    const original = doc();
    appendAddition(original, { region: "서울시", subRegion: "강남구", name: "가", pastor: "", denomination: "", phone: "", address: "" });
    expect(original.churches).toHaveLength(0);
  });
});

describe("appendExclusion", () => {
  const doc = (): ExcludedDoc => ({ note: "삭제 요청받은 교회", churches: [] });

  it("사유와 접수일을 함께 남긴다", () => {
    const out = appendExclusion(doc(), "새교회-해운대구", "본인 요청", "2026-09-13");
    expect(out.churches).toEqual([
      { id: "새교회-해운대구", reason: "본인 요청", requestedAt: "2026-09-13" },
    ]);
  });

  // 두 번 제외해도 결과는 같지만 목록이 지저분해지고 매칭 경고 집계가 어긋난다
  it("같은 id를 두 번 넣지 않고 덮어쓴다", () => {
    const once = appendExclusion(doc(), "가교회-어딘가", "첫 사유", "2026-09-13");
    const twice = appendExclusion(once, "가교회-어딘가", "고친 사유", "2026-09-14");
    expect(twice.churches).toHaveLength(1);
    expect(twice.churches[0].reason).toBe("고친 사유");
  });
});

describe("upsertNotice", () => {
  const doc = (): NoticesDoc => ({ note: "알려진 한계", 주의: "제3자 번호 주의", notices: [] });

  it("새 안내를 더한다", () => {
    const out = upsertNotice(doc(), { id: "가교회-어딘가", message: "주소를 확인하지 못했습니다." });
    expect(out.notices).toHaveLength(1);
    expect(out["주의"]).toBe("제3자 번호 주의");
  });

  it("같은 id면 덮어쓴다", () => {
    const once = upsertNotice(doc(), { id: "가교회-어딘가", message: "첫 문구" });
    const twice = upsertNotice(once, { id: "가교회-어딘가", message: "고친 문구" });
    expect(twice.notices).toHaveLength(1);
    expect(twice.notices[0].message).toBe("고친 문구");
  });
});

describe("idChangeChecklist", () => {
  const lines = idChangeChecklist("언약교회-강동구", "언약교회-하남시").join("\n");

  // 한글 원문을 쓰면 빌드는 통과하고 404만 남는다 — 실제로 그렇게 만들어진 적이 있다
  it("리다이렉트 source를 퍼센트 인코딩해서 내놓는다", () => {
    expect(lines).toContain(
      'source: "/churches/%EC%96%B8%EC%95%BD%EA%B5%90%ED%9A%8C-%EA%B0%95%EB%8F%99%EA%B5%AC"',
    );
  });

  it("destination도 인코딩한다 — 기존 next.config.ts와 같은 형식이다", () => {
    expect(lines).toContain(
      'destination: "/churches/%EC%96%B8%EC%95%BD%EA%B5%90%ED%9A%8C-%ED%95%98%EB%82%A8%EC%8B%9C"',
    );
  });

  it("id가 키인 파일 세 곳을 빠짐없이 짚는다", () => {
    expect(lines).toContain("data/geocode.json");
    expect(lines).toContain("data/notices.json");
    expect(lines).toContain("data/excluded.json");
  });

  it("공개일 이전 id는 리다이렉트가 필요 없다고 알린다", () => {
    expect(lines).toContain("2026-09-06");
  });
});

describe("serialize", () => {
  it("들여쓰기 2에 끝 개행 — 기존 데이터 파일과 같은 모양이다", () => {
    expect(serialize({ a: 1 })).toBe('{\n  "a": 1\n}\n');
  });
});

describe("validateLocationNote", () => {
  it("장소에 관한 짧은 문장은 통과한다", () => {
    expect(validateLocationNote("풍림상가 2층")).toBeNull();
    expect(validateLocationNote("단지 내 커뮤니티센터 2층")).toBeNull();
    // 동이 없는 호수는 상가 점포일 수 있어 받는다
    expect(validateLocationNote("상가 205호")).toBeNull();
  });

  it("빈 값은 지움이라 통과한다", () => {
    expect(validateLocationNote("")).toBeNull();
    expect(validateLocationNote("   ")).toBeNull();
  });

  it("40자까지 받고 41자부터 거절한다 — 앞뒤 공백은 세지 않는다", () => {
    expect(validateLocationNote("가".repeat(40))).toBeNull();
    expect(validateLocationNote(` ${"가".repeat(40)} `)).toBeNull();
    expect(validateLocationNote("가".repeat(41))).toMatch(/41자/);
  });

  it("아파트 세대 주소 형식(N동 N호)은 거절한다", () => {
    expect(validateLocationNote("103동 1502호에서 모입니다")).toMatch(/동·호수/);
    expect(validateLocationNote("103 동 1502 호")).toMatch(/동·호수/);
    expect(validateLocationNote("103동1502호")).toMatch(/동·호수/);
  });

  it("글자 동(A동·가동)도 세대 주소로 본다", () => {
    expect(validateLocationNote("A동 302호")).toMatch(/동·호수/);
    expect(validateLocationNote("B동 1203호 가정")).toMatch(/동·호수/);
    expect(validateLocationNote("가동 101호")).toMatch(/동·호수/);
  });

  // 행정동 이름의 숫자 + 지하철 노선이 "2동 3호"로 읽히던 오탐 (2026-12-13 리뷰)
  it("지하철 노선(N호선)은 세대 주소가 아니다", () => {
    expect(validateLocationNote("신림2동 3호선 역 앞")).toBeNull();
    expect(validateLocationNote("역삼1동 2호선 출구 앞 상가 3층")).toBeNull();
  });

  it("전화번호는 받지 않는다 — 연락처는 따로 있다", () => {
    expect(validateLocationNote("상가 2층, 문의 010-1234-5678")).toMatch(/전화번호/);
    expect(validateLocationNote("0507-1328-0319로 연락")).toMatch(/전화번호/);
    expect(validateLocationNote("02 923 0419")).toMatch(/전화번호/);
    expect(validateLocationNote("풍림상가 2층 201호")).toBeNull();
  });

  // ⚠️ 못 막는 형식이다 — `103-1502`처럼 동·호 글자 없는 세대 주소. 운영 규칙(church-data 스킬)으로 막는다.
  // 막으려 들면 `2-3층`·`B1-2` 같은 정상 문장까지 걸린다.
  it("동·호 글자가 없는 형식은 검사하지 않는다(운영 규칙 몫)", () => {
    expect(validateLocationNote("103-1502")).toBeNull();
    // "호" 없는 `103동 1502`도 못 막는다 — `3동 1500m` 같은 정상 문장까지 걸린다
    expect(validateLocationNote("103동 1502")).toBeNull();
  });
});

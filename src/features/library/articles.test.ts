// 원고 읽기·검사 규칙을 고정한다 — 검수 전 글이 공개되는 것을 여기서 막는다

import { describe, expect, it } from "vitest";
import { getAllChurches } from "@/features/churches/data";
import type { Church } from "@/types/church";
import {
  type Article,
  articleOutline,
  articleProblems,
  articlesForChurches,
  churchesOfSynod,
  getArticles,
  getPublishedArticle,
  getPublishedArticles,
  headingId,
  parseArticle,
  splitIntro,
  tableOfContents,
} from "./articles";

const KNOWN = new Set(
  getAllChurches().flatMap((church) => church.denomination || []),
);

function article(overrides: Partial<Article> = {}): Article {
  return {
    slug: "시험",
    title: "시험 교단",
    shortName: "시험",
    section: "presbyterian",
    official: "시험 총회",
    description: "설명",
    facts: [],
    timeline: [],
    denominations: [],
    sources: [{ title: "근거", url: "https://a.kr", checkedAt: "2027-01-01" }],
    published: true,
    reviewedAt: "2027-01-01",
    publishedAt: "2027-01-01",
    updatedAt: null,
    body: "본문",
    ...overrides,
  };
}

describe("실제 원고", () => {
  it("모든 원고가 검사를 통과한다", () => {
    const problems = getArticles().flatMap((a) =>
      articleProblems(a, KNOWN).map((problem) => `${a.slug}: ${problem}`),
    );
    expect(problems).toEqual([]);
  });

  // 같은 제목·설명이 둘이면 검색엔진이 어느 쪽을 보여 줄지 스스로 고른다
  it("공개 글의 제목과 설명이 서로, 교단 화면과 겹치지 않는다", () => {
    const published = getPublishedArticles();
    const groups = getAllChurches().flatMap((c) => c.denominationGroup || []);
    const titles = [
      "교회 서재",
      "교단으로 찾기",
      ...new Set(groups.map((group) => `${group} 교회`)),
      ...published.map(({ title }) => title),
    ];
    const descriptions = published.map(({ description }) => description);

    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });
});

describe("articleProblems", () => {
  it("갖출 것을 다 갖춘 공개 글은 문제가 없다", () => {
    expect(articleProblems(article(), KNOWN)).toEqual([]);
  });

  it.each([
    ["reviewedAt", { reviewedAt: null }],
    ["publishedAt", { publishedAt: null }],
    ["description", { description: "" }],
    ["sources", { sources: [] }],
    ["본문", { body: "" }],
  ] as const)("공개 글에 %s가 없으면 잡는다", (label, overrides) => {
    expect(
      articleProblems(article(overrides as Partial<Article>), KNOWN).join(),
    ).toContain(label);
  });

  it("집필 중인 글은 검수일과 본문이 없어도 된다", () => {
    const draft = article({
      published: false,
      reviewedAt: null,
      publishedAt: null,
      description: "",
      sources: [],
      body: "",
    });
    expect(articleProblems(draft, KNOWN)).toEqual([]);
  });

  it("교회 데이터에 없는 교단 이름을 잡는다", () => {
    expect(
      articleProblems(article({ denominations: ["없는교단"] }), KNOWN).join(),
    ).toContain("없는교단");
  });

  it("근거 없는 기본 정보를 잡는다", () => {
    const facts = [{ label: "시작", value: "1952년", sourceUrl: "" }];
    expect(articleProblems(article({ facts }), KNOWN).join()).toContain("시작");
  });

  it("상대 교단이 없는 합침·나뉨을 잡는다", () => {
    const timeline = [{ year: "1959", text: "나뉨", kind: "split" as const }];
    expect(articleProblems(article({ timeline }), KNOWN).join()).toContain("1959");
  });

  it("HTML 주석이 남은 원고를 잡는다", () => {
    expect(
      articleProblems(article({ body: "글 <!-- 메모 -->" }), KNOWN).join(),
    ).toContain("주석");
  });
});

describe("소제목 주소", () => {
  it("문장부호를 빼고 빈칸을 잇는다", () => {
    expect(headingId("고신은 어떻게 시작되었나")).toBe("고신은-어떻게-시작되었나");
    expect(headingId("'합동'이라는 이름은 어디서 왔나")).toBe(
      "합동이라는-이름은-어디서-왔나",
    );
    expect(headingId("신학 때문인가, 교권 때문인가")).toBe(
      "신학-때문인가-교권-때문인가",
    );
  });

  it.each([
    ["겹치는", "## 하나\n\n## '하나'"],
    ["고정 제목과 겹치는", "## 연표로 보기"],
    ["비는", "## ?!"],
    ["꾸민", "## **하나**"],
  ])("주소가 %s 소제목을 잡는다", (_, body) => {
    expect(articleProblems(article({ body }), KNOWN).join()).toContain("소제목");
  });
});

describe("articleOutline", () => {
  const church = (denomination: string) => ({ denomination }) as Church;
  const full = article({
    timeline: [{ year: "1952", text: "시작" }],
    facts: [{ label: "시작", value: "1952년", sourceUrl: "https://a.kr" }],
    denominations: ["고신", "고려"],
    body: "머리\n\n## 하나\r\n\n### 작은 제목\n\n## 둘",
  });

  it("화면에 그려지는 순서대로 세운다", () => {
    const churches = [church("고신"), church("고신"), church("고려")];
    expect(articleOutline(full, churches)).toEqual([
      { id: "연표로-보기", label: "연표로 보기" },
      { id: "기본-정보", label: "기본 정보" },
      { id: "하나", label: "하나" },
      { id: "둘", label: "둘" },
      { id: "고신-교회", label: "고신 교회 2곳" },
      { id: "고려-교회", label: "고려 교회 1곳" },
    ]);
  });

  it("연표·기본 정보·수록 교회가 없으면 항목도 없다", () => {
    const bare = { ...full, timeline: [], facts: [] };
    expect(articleOutline(bare, []).map(({ id }) => id)).toEqual(["하나", "둘"]);
  });
});

describe("parseArticle", () => {
  it("머리 정보와 본문을 나누고 빈 값은 null로 둔다", () => {
    const parsed = parseArticle(
      "가",
      "---\r\ntitle: 제목\r\nshortName: 가\r\nsection: others\r\npublished: false\r\nreviewedAt:\r\n---\r\n\r\n첫 문단\r\n",
    );
    expect(parsed).toMatchObject({
      slug: "가",
      title: "제목",
      reviewedAt: null,
      facts: [],
      body: "첫 문단",
    });
  });

  it("머리 정보가 없으면 던진다", () => {
    expect(() => parseArticle("가", "본문만")).toThrow("가");
  });
});

describe("tableOfContents", () => {
  it("묶음은 정한 순서로, 묶음 안은 짧은 이름 가나다순으로 세운다", () => {
    const toc = tableOfContents([
      article({ shortName: "침례회", section: "others" }),
      article({ shortName: "합신" }),
      article({ shortName: "묶음", section: "together" }),
      article({ shortName: "고신" }),
      article({ shortName: "감리회", section: "others" }),
      article({ shortName: "서문", section: "preface" }),
      article({ shortName: "합동" }),
    ]);
    expect(
      toc.map(({ section, articles }) => [
        section,
        articles.map((a) => a.shortName),
      ]),
    ).toEqual([
      ["preface", ["서문"]],
      ["presbyterian", ["고신", "합동", "합신"]],
      ["others", ["감리회", "침례회"]],
      ["together", ["묶음"]],
    ]);
  });
});

describe("getPublishedArticle", () => {
  it("공개된 글만 돌려준다", () => {
    const list = [
      article({ slug: "공개" }),
      article({ slug: "집필중", published: false }),
    ];
    expect(getPublishedArticle("공개", list)?.slug).toBe("공개");
    expect(getPublishedArticle("집필중", list)).toBeUndefined();
    expect(getPublishedArticle("없음", list)).toBeUndefined();
  });
});

describe("splitIntro", () => {
  it("첫 소제목 앞까지를 머리글로 뗀다", () => {
    expect(splitIntro("머리\n\n## 하나\n\n글\n\n## 둘")).toEqual({
      intro: "머리",
      rest: "## 하나\n\n글\n\n## 둘",
    });
  });

  it("소제목이 없으면 전부 머리글이다", () => {
    expect(splitIntro("머리")).toEqual({ intro: "머리", rest: "" });
  });
});

describe("churchesOfSynod", () => {
  it("교단 이름이 정확히 같은 교회만 고른다", () => {
    const churches = [
      { name: "가", denomination: "고려" },
      { name: "나", denomination: "고려개혁" },
      { name: "다" },
    ] as Church[];
    expect(churchesOfSynod(churches, "고려").map((c) => c.name)).toEqual(["가"]);
    expect(churchesOfSynod(churches, "통합")).toEqual([]);
  });
});

describe("articlesForChurches", () => {
  it("그 교회들의 총회를 다루는 공개 글만 차례 순서로 고른다", () => {
    const churches = [
      { name: "가", denomination: "고신" },
      { name: "나", denomination: "고려" },
    ] as Church[];
    const list = [
      article({ slug: "2", shortName: "나", denominations: ["고려"] }),
      article({ slug: "1", shortName: "가", denominations: ["고신", "고려"] }),
      article({ slug: "집필 중", denominations: ["고신"], published: false }),
      article({ slug: "다른 교단", denominations: ["합신"] }),
      article({ slug: "서문", section: "preface" }),
    ];
    expect(articlesForChurches(churches, list).map((a) => a.slug)).toEqual([
      "1",
      "2",
    ]);
  });
});

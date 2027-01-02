// 교회 서재 원고 조회 — `content/library/`를 읽는 유일한 지점 (서버 전용)
//
// 글 한 편이 파일 하나다. 맨 위 `---` 사이가 머리 정보(YAML)이고 그 아래가 본문(Markdown)이다.
// **집필 중인 글은 머리 정보만 있다** — 차례에는 이름이 나오고 글 화면은 만들지 않는다.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { Church } from "@/types/church";

/** 차례의 묶음. **적힌 순서가 화면 순서다** */
const SECTIONS = ["preface", "presbyterian", "others", "together"] as const;

export type ArticleSection = (typeof SECTIONS)[number];

export interface TimelineItem {
  year: string;
  text: string;
  /** 교단이 합쳐지거나 나뉜 일. 없으면 보통 사건이다 */
  kind?: "join" | "split";
  /** 합치거나 나뉜 상대 교단. `kind`가 있으면 반드시 적는다 — 그림의 가지 이름이다 */
  partner?: string;
}

export interface Article {
  /** 파일 이름. 주소가 된다 */
  slug: string;
  title: string;
  /** 차례에 쓰는 짧은 이름. 가나다순 정렬의 기준이기도 하다 */
  shortName: string;
  section: ArticleSection;
  /** 총회 정식 표기. 서문처럼 총회가 없는 글은 빈 문자열이다 */
  official: string;
  /** 검색 결과에 나가는 요약 */
  description: string;
  facts: { label: string; value: string; sourceUrl: string }[];
  timeline: TimelineItem[];
  /** 글 끝에 교회를 보여 줄 교단. `churches.json`의 `denomination` 값과 같아야 한다 */
  denominations: string[];
  sources: { title: string; url: string; checkedAt: string }[];
  published: boolean;
  /** 사용자가 검수를 통과시킨 날 */
  reviewedAt: string | null;
  publishedAt: string | null;
  /** 공개한 뒤 내용을 실제로 고친 날 */
  updatedAt: string | null;
  body: string;
}

/** 원고의 소제목이 아니라 글 화면이 붙이는 제목. 차례와 화면이 같은 글자를 쓴다 */
export const TIMELINE_TITLE = "연표로 보기";
export const FACTS_TITLE = "기본 정보";

/**
 * 소제목 글자를 `#` 주소로 바꾼다.
 *
 * ⚠️ **공개한 글의 소제목을 고치면 공유된 주소가 글 맨 위로 열린다.** 순번을 쓰지 않는
 * 것은 소제목을 끼워 넣었을 때 말없이 다른 대목을 가리키기 때문이다.
 */
export function headingId(text: string): string {
  return text
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

/** 교회 목록의 주소. **수를 넣지 않는다** — 교회가 늘 때마다 공유된 주소가 깨진다 */
export function synodChurchesId(denomination: string): string {
  return headingId(`${denomination} 교회`);
}

function bodyHeadings(body: string): string[] {
  return [...body.matchAll(/^## (.+)$/gm)].map((match) => match[1].trim());
}

const ARTICLES_DIR = join(process.cwd(), "content/library/denominations");

export function parseArticle(slug: string, source: string): Article {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) throw new Error(`원고에 머리 정보가 없다: ${slug}`);

  const head = parse(match[1]) as Partial<Article> &
    Pick<Article, "title" | "shortName" | "section">;

  return {
    slug,
    title: head.title,
    shortName: head.shortName,
    section: head.section,
    official: head.official ?? "",
    description: head.description ?? "",
    facts: head.facts ?? [],
    timeline: head.timeline ?? [],
    denominations: head.denominations ?? [],
    sources: head.sources ?? [],
    published: head.published ?? false,
    reviewedAt: head.reviewedAt ?? null,
    publishedAt: head.publishedAt ?? null,
    updatedAt: head.updatedAt ?? null,
    body: match[2].trim(),
  };
}

/**
 * 원고의 잘못을 찾는다. 테스트가 모든 원고에 돌린다.
 *
 * **검수하지 않은 글이 공개되는 것을 막는 장치다.** `published`만 켜고 `reviewedAt`을
 * 비워 두면 테스트가 실패한다. `reviewedAt`은 사용자가 통과시킨 날에만 적는다.
 */
export function articleProblems(
  article: Article,
  knownDenominations: ReadonlySet<string>,
): string[] {
  const problems: string[] = [];

  if (!article.title || !article.shortName) problems.push("제목이나 짧은 이름이 없다");
  if (!SECTIONS.includes(article.section)) {
    problems.push(`모르는 묶음: ${article.section}`);
  }
  for (const { label, sourceUrl } of article.facts) {
    if (!sourceUrl) problems.push(`근거 없는 기본 정보: ${label}`);
  }
  for (const { year, kind, partner } of article.timeline) {
    if (kind && !partner) problems.push(`연표에 상대 교단이 없다: ${year}`);
  }
  for (const name of article.denominations) {
    if (!knownDenominations.has(name)) problems.push(`교회 데이터에 없는 교단: ${name}`);
  }
  // 편집 메모가 공개 저장소와 화면에 그대로 나간다
  if (article.body.includes("<!--")) problems.push("본문에 HTML 주석이 남았다");

  const headings = bodyHeadings(article.body);
  for (const heading of headings) {
    // 차례는 원고의 글자를 그대로 보여 준다
    if (/[*_`[\]]/.test(heading)) problems.push(`소제목에 꾸밈이 있다: ${heading}`);
  }
  const ids = [
    ...[TIMELINE_TITLE, FACTS_TITLE, ...headings].map(headingId),
    ...article.denominations.map(synodChurchesId),
  ];
  if (ids.includes("") || new Set(ids).size < ids.length) {
    problems.push("소제목의 주소가 겹치거나 비었다");
  }

  if (article.published) {
    if (!article.reviewedAt) problems.push("공개 글에 reviewedAt이 없다");
    if (!article.publishedAt) problems.push("공개 글에 publishedAt이 없다");
    if (!article.description) problems.push("공개 글에 description이 없다");
    if (!article.sources.length) problems.push("공개 글에 sources가 없다");
    if (!article.body) problems.push("공개 글에 본문이 없다");
  }
  return problems;
}

const articles: Article[] = readdirSync(ARTICLES_DIR)
  .filter((file) => file.endsWith(".md"))
  .map((file) =>
    parseArticle(
      // macOS에서 만든 한글 파일 이름은 자모가 풀려 있어 주소와 어긋난다
      file.slice(0, -".md".length).normalize("NFC"),
      readFileSync(join(ARTICLES_DIR, file), "utf8"),
    ),
  );

/** 집필 중인 글까지 전부 */
export function getArticles(): Article[] {
  return articles;
}

export function getPublishedArticles(list: Article[] = articles): Article[] {
  return list.filter((article) => article.published);
}

export function getPublishedArticle(
  slug: string,
  list: Article[] = articles,
): Article | undefined {
  return getPublishedArticles(list).find((article) => article.slug === slug);
}

/**
 * 차례. 묶음 순서는 `SECTIONS`, 묶음 안은 짧은 이름 가나다순이다.
 *
 * **창립 연도순으로 세우지 않는다** — 합동과 통합이 같은 1912년 총회를 자기 역사로
 * 보기 때문에 어느 쪽을 앞에 둬도 한쪽 주장을 드는 셈이 된다.
 */
export function tableOfContents(
  list: Article[] = articles,
): { section: ArticleSection; articles: Article[] }[] {
  return SECTIONS.map((section) => ({
    section,
    articles: list
      .filter((article) => article.section === section)
      .sort((a, b) => a.shortName.localeCompare(b.shortName, "ko")),
  })).filter((group) => group.articles.length > 0);
}

/** 글의 주소. 화면·sitemap·llms.txt가 함께 쓴다 */
export function articlePath(slug: string): string {
  return `/library/denominations/${slug}`;
}

/** 이 교회들이 속한 총회를 다루는 공개 글. 차례와 같은 순서다 */
export function articlesForChurches(
  churches: Church[],
  list: Article[] = articles,
): Article[] {
  return tableOfContents(getPublishedArticles(list))
    .flatMap((group) => group.articles)
    .filter((article) =>
      article.denominations.some(
        (denomination) => churchesOfSynod(churches, denomination).length > 0,
      ),
    );
}

/** 첫 소제목 앞의 머리글을 뗀다. 글 화면이 그 사이에 연표를 넣는다 */
export function splitIntro(body: string): { intro: string; rest: string } {
  const index = body.search(/^## /m);
  if (index < 0) return { intro: body, rest: "" };
  return { intro: body.slice(0, index).trim(), rest: body.slice(index) };
}

/** 그 총회의 교회. **정확히 같은 이름만 고른다** — `고려`와 `고려개혁`은 다른 총회다 */
export function churchesOfSynod(
  churches: Church[],
  denomination: string,
): Church[] {
  return churches.filter((church) => church.denomination === denomination);
}

export interface OutlineItem {
  id: string;
  label: string;
}

/**
 * 이 글의 차례 — 글 화면에 그려지는 절을 순서대로. 서재 첫 화면의 `tableOfContents`와 다르다.
 *
 * 그려지지 않는 절은 항목도 없다. 수록 교회가 없다는 말도 하지 않는다.
 */
export function articleOutline(
  article: Article,
  churches: Church[],
): OutlineItem[] {
  const titles = [
    ...(article.timeline.length ? [TIMELINE_TITLE] : []),
    ...(article.facts.length ? [FACTS_TITLE] : []),
    ...bodyHeadings(article.body),
  ];
  return [
    ...titles.map((label) => ({ id: headingId(label), label })),
    ...article.denominations.flatMap((denomination) => {
      const count = churchesOfSynod(churches, denomination).length;
      return count
        ? {
            id: synodChurchesId(denomination),
            label: `${denomination} 교회 ${count}곳`,
          }
        : [];
    }),
  ];
}

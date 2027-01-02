// 첫 권의 차례
//
// **번호를 붙이지 않는다** — `1장`·`2장`은 교단의 순위로 읽힌다.
// 공개한 글만 링크다. 집필 중인 글은 화면이 없으므로 글자로만 둔다.

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { NAV_FORWARD } from "@/components/shared/PageTransition";
import {
  type Article,
  type ArticleSection,
  articlePath,
  tableOfContents,
} from "@/features/library/articles";

/** 서문은 한 편뿐이라 묶음 제목이 없다 */
const SECTION_TITLE: Record<ArticleSection, string | null> = {
  preface: null,
  presbyterian: "장로교",
  others: "그 외 교단",
  together: "함께 읽기",
};

const ROW = "flex min-h-16 items-center gap-3 px-1 py-3";

function Row({ article }: { article: Article }) {
  // 총회가 하나인 글은 짧은 이름과 정식 표기, 서문과 묶음 글은 제목을 앞세운다
  const name = article.official ? article.shortName : article.title;
  const detail =
    article.official ||
    article.denominations.join(" · ") ||
    "처음 읽는 분께";

  const text = (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-t5 font-semibold break-keep text-foreground">
        {name}
      </span>
      <span className="text-t4 break-keep text-muted-foreground">{detail}</span>
    </span>
  );

  if (!article.published) {
    return (
      <div className={ROW}>
        {text}
        <span className="shrink-0 text-t4 text-muted-foreground">집필 중</span>
      </div>
    );
  }
  return (
    <Link
      href={articlePath(article.slug)}
      transitionTypes={NAV_FORWARD}
      className={`${ROW} rounded-lg outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted`}
    >
      {text}
      <span className="inline-flex shrink-0 items-center gap-0.5 text-t4 font-semibold text-primary">
        읽기
        <ChevronRight className="size-4" aria-hidden />
      </span>
    </Link>
  );
}

export function TableOfContents() {
  return (
    <div className="mt-2 flex flex-col gap-6">
      {tableOfContents().map(({ section, articles }) => (
        <section key={section}>
          {SECTION_TITLE[section] && (
            <h3 className="px-1 text-t4 font-semibold text-muted-foreground">
              {SECTION_TITLE[section]}
            </h3>
          )}
          <ul className="divide-y divide-border border-b border-border">
            {articles.map((article) => (
              <li key={article.slug}>
                <Row article={article} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

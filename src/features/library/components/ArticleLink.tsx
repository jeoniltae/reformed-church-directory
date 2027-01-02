// 서재 글로 가는 링크 카드 — 교단 랜딩과 사이트 소개가 함께 쓴다

import { BookOpen, ChevronRight } from "lucide-react";
import Link from "next/link";
import { NAV_FORWARD } from "@/components/shared/PageTransition";
import { type Article, articlePath } from "../articles";

export function ArticleLink({ article }: { article: Article }) {
  return (
    <Link
      href={articlePath(article.slug)}
      transitionTypes={NAV_FORWARD}
      className="flex min-h-11 items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2.5 text-t4 font-semibold text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <BookOpen aria-hidden className="size-4 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 break-keep">{article.title}</span>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-muted-foreground"
      />
    </Link>
  );
}

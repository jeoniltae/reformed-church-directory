// 교회 서재의 글 한 편 — 첫 권 「한국 교회의 교단」
//
// 원고는 `content/library/denominations/`에 있다. 공개한 글만 굽고 나머지 주소는 404다.

import { CalendarCheck, CalendarDays, ChevronLeft, MessageSquare, PenLine } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataNotice } from "@/components/shared/DataNotice";
import { JsonLd } from "@/components/shared/JsonLd";
import {
  NAV_BACK,
  NAV_FORWARD,
  PageTransition,
} from "@/components/shared/PageTransition";
import { ScrollToTop } from "@/components/shared/ScrollToTop";
import { SiteMark } from "@/components/shared/SiteMark";
import { getAllChurches } from "@/features/churches/data";
import {
  articleOutline,
  churchesOfSynod,
  FACTS_TITLE,
  getPublishedArticle,
  getPublishedArticles,
  headingId,
  splitIntro,
  TIMELINE_TITLE,
} from "@/features/library/articles";
import { ArticleBody } from "@/features/library/components/ArticleBody";
import { ArticleContents } from "@/features/library/components/ArticleContents";
import { ArticleTimeline } from "@/features/library/components/ArticleTimeline";
import { ShareButton } from "@/features/library/components/ShareButton";
import { SynodChurches } from "@/features/library/components/SynodChurches";
import { libraryFont } from "@/features/library/font";
import { decodeRouteParam } from "@/lib/church-utils";
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/json-ld";
import { pageMetadata, siteUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

// 집필 중인 글과 없는 글을 요청 시점에 그리지 않는다
export const dynamicParams = false;

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getPublishedArticles().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = getPublishedArticle(decodeRouteParam((await params).slug));
  if (!article) return {};
  return pageMetadata({
    title: article.title,
    description: article.description,
    path: articlePath(article.slug),
  });
}

const articlePath = (slug: string) => `/library/denominations/${slug}`;

/** canonical·sitemap과 같은 `new URL()`로 만든다 — 한글 경로의 인코딩이 갈라지지 않게 */
const articleUrl = (slug: string) =>
  new URL(articlePath(slug), siteUrl()).toString();

/** 차례를 띄우는 가장 적은 항목 수 */
const OUTLINE_MIN = 3;
const ARTICLE_END_ID = "article-end";

const H2 =
  "scroll-mt-16 font-serif text-t7 font-extrabold break-keep text-foreground outline-none";

export default async function ArticlePage({ params }: Props) {
  const article = getPublishedArticle(decodeRouteParam((await params).slug));
  if (!article) notFound();

  const { intro, rest } = splitIntro(article.body);
  const churches = getAllChurches();
  const outline = articleOutline(article, churches);

  const dates = [
    { label: "공개한 날", value: article.publishedAt, Icon: CalendarDays },
    { label: "고친 날", value: article.updatedAt, Icon: PenLine },
    { label: "확인한 날", value: article.reviewedAt, Icon: CalendarCheck },
  ].flatMap(({ value, ...rest }) => (value ? [{ ...rest, value }] : []));

  return (
    <PageTransition>
      <main
        className={cn(
          libraryFont.variable,
          "mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-8",
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/library"
            transitionTypes={NAV_BACK}
            className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-t4 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ChevronLeft aria-hidden className="size-4" />
            교회 서재
          </Link>
          <SiteMark />
        </div>

        {/* 제목이 두 줄이 되어도 버튼은 첫 줄에 맞춘다 */}
        <div className="mt-3 flex items-start justify-between gap-2">
          <h1 className="min-w-0 font-serif text-t8 font-extrabold break-keep text-foreground">
            {article.title}
          </h1>
          <ShareButton title={article.title} url={articleUrl(article.slug)} />
        </div>
        {article.official && (
          <p className="mt-1 text-t4 text-muted-foreground">{article.official}</p>
        )}

        <ArticleBody markdown={intro} />

        {article.timeline.length > 0 && (
          <section className="mt-8">
            <h2 id={headingId(TIMELINE_TITLE)} className={H2}>
              {TIMELINE_TITLE}
            </h2>
            <ArticleTimeline
              items={article.timeline}
              name={article.shortName}
            />
          </section>
        )}

        {article.facts.length > 0 && (
          <section className="mt-10">
            <h2 id={headingId(FACTS_TITLE)} className={H2}>
              {FACTS_TITLE}
            </h2>
            <dl className="mt-3 rounded-lg border border-border bg-card px-4">
              {article.facts.map(({ label, value }) => (
                <div
                  key={label}
                  className="border-b border-border py-3 last:border-b-0"
                >
                  <dt className="text-t4 text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 text-t5 break-keep text-foreground">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <ArticleBody markdown={rest} />

        {article.denominations.map((denomination) => (
          <SynodChurches
            key={denomination}
            denomination={denomination}
            churches={churchesOfSynod(churches, denomination)}
          />
        ))}

        {/* 서재 첫 화면의 `제안하기`와 같은 모양이다 */}
        <div
          id={ARTICLE_END_ID}
          className="mt-10 flex items-center justify-between gap-3 rounded-lg bg-muted px-4 py-2"
        >
          <p className="text-t4 break-keep text-foreground">
            더 궁금하거나 고칠 점이 있나요?
          </p>
          <Link
            href={`/report?kind=${encodeURIComponent("기타")}&article=${encodeURIComponent(article.slug)}`}
            transitionTypes={NAV_FORWARD}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-t4 font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MessageSquare className="size-4" aria-hidden />
            의견 보내기
          </Link>
        </div>

        <dl className="mt-10 flex divide-x divide-border rounded-lg border border-border bg-card py-4">
          {dates.map(({ label, value, Icon }) => (
            <div key={label} className="flex-1 px-2 text-center">
              <dt className="flex items-center justify-center gap-1 text-t2 text-muted-foreground">
                <Icon className="size-3.5 text-brand-accent" aria-hidden />
                {label}
              </dt>
              <dd className="mt-1 text-t5 font-semibold text-foreground tabular-nums">
                <time dateTime={value}>{value.replaceAll("-", ".")}</time>
              </dd>
            </div>
          ))}
        </dl>

        <section className="mt-10">
          <h2 className="text-t6 font-semibold text-foreground">근거 자료</h2>
          <ul className="mt-2">
            {article.sources.map(({ title, url }) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center rounded-lg py-1.5 text-t4 text-muted-foreground underline decoration-muted-foreground/40 underline-offset-4 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </section>

        {outline.length >= OUTLINE_MIN && (
          <ArticleContents items={outline} endId={ARTICLE_END_ID} />
        )}
        <ScrollToTop />
        <DataNotice />
        <JsonLd
          data={articleJsonLd({ ...article, path: articlePath(article.slug) })}
        />
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "교회 서재", path: "/library" },
            { name: article.title, path: articlePath(article.slug) },
          ])}
        />
      </main>
    </PageTransition>
  );
}

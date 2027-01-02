// 교회 서재 — `더보기` 탭이 여는 화면
//
// 지금은 책이 한 권이라 표지와 차례를 바로 펼쳐 둔다. 책이 늘면 그때 목록을 둔다.

import { MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DataNotice } from "@/components/shared/DataNotice";
import { JsonLd } from "@/components/shared/JsonLd";
import {
  NAV_FORWARD,
  PageTransition,
} from "@/components/shared/PageTransition";
import { SiteMark } from "@/components/shared/SiteMark";
import { buttonVariants } from "@/components/ui/button";
import { getPublishedArticles } from "@/features/library/articles";
import { BookCover } from "@/features/library/components/BookCover";
import { TableOfContents } from "@/features/library/components/TableOfContents";
import { libraryFont } from "@/features/library/font";
import { LIBRARY_TARGET } from "@/features/reports/report";
import { breadcrumbJsonLd } from "@/lib/json-ld";
import { pageMetadata } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "교회 서재",
  description:
    "한국 교회의 교단이 언제 시작했고 무엇을 고백하는지, 어떻게 나뉘고 합쳤는지를 공식 자료를 바탕으로 한 편씩 소개합니다.",
  path: "/library",
});

const BOOK_TITLE = "한국 교회의 교단";

export default function LibraryPage() {
  // 서문을 공개하기 전에는 누를 곳이 없으므로 버튼을 그리지 않는다
  const preface = getPublishedArticles().find(
    ({ section }) => section === "preface",
  );

  return (
    <PageTransition>
      <main
        className={cn(
          libraryFont.variable,
          "mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-8",
        )}
      >
        <SiteMark />
        <h1 className="mt-3 font-serif text-t9 font-extrabold text-foreground">
          교회 서재
        </h1>
        <p className="mt-1 text-t5 text-muted-foreground">
          한 권씩 채워 가는 서재입니다
        </p>

        <section className="mt-6 flex gap-5 rounded-lg border border-border bg-card p-5">
          <BookCover volume={1} title={BOOK_TITLE} />
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="text-t4 font-semibold text-muted-foreground">
              첫 번째 책
            </p>
            <h2 className="mt-1 font-serif text-t7 font-extrabold break-keep text-foreground">
              {BOOK_TITLE}
            </h2>
            <p className="mt-2 text-t4 break-keep text-muted-foreground">
              언제 시작했고 무엇을 고백하는지, 교단마다 한 편씩 소개합니다.
            </p>
            {preface && (
              <Link
                href={`/library/denominations/${preface.slug}`}
                transitionTypes={NAV_FORWARD}
                className={cn(buttonVariants(), "mt-auto h-11 w-full")}
              >
                서문 읽기
              </Link>
            )}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="border-b border-foreground px-1 pb-2 font-serif text-t7 font-extrabold text-foreground">
            차례
          </h2>
          <TableOfContents />
        </section>

        <div className="mt-8 flex items-center justify-between gap-3 rounded-lg bg-muted px-4 py-2">
          <p className="text-t4 break-keep text-foreground">
            더 알고 싶은 교단이 있나요?
          </p>
          <Link
            href={`/report?kind=${encodeURIComponent("기타")}&article=${encodeURIComponent(LIBRARY_TARGET)}`}
            transitionTypes={NAV_FORWARD}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-t4 font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MessageSquare className="size-4" aria-hidden />
            제안하기
          </Link>
        </div>

        <DataNotice />
        <JsonLd
          data={breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: "교회 서재", path: "/library" },
          ])}
        />
      </main>
    </PageTransition>
  );
}

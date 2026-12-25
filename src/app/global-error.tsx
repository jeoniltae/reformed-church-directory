"use client";
// 루트 레이아웃 자체가 실패했을 때의 마지막 화면 — layout.tsx를 통째로 대체한다

import { Button, buttonVariants } from "@/components/ui/button";
import { SITE_NAME } from "@/lib/site";
import { cn } from "@/lib/utils";
import "./globals.css";

/**
 * **탭바·웹폰트를 넣지 않는다.** 그것들이 실패의 원인일 수 있어 의존을 줄인다.
 * 폰트 변수는 레이아웃이 심던 것이라 여기서는 비어 있다. 비워 두면 `--font-sans`
 * 선언 전체가 무효가 되어 명조로 떨어지므로 시스템 글꼴을 채운다.
 */
export default function GlobalError({
  unstable_retry: retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <html
      lang="ko"
      className="h-full antialiased [--font-geist-sans:system-ui] [--font-pretendard:system-ui]"
    >
      <body className="flex min-h-full flex-col">
        <title>{`오류 · ${SITE_NAME}`}</title>
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
          <h1 className="text-t6 font-semibold text-foreground">
            화면을 불러오지 못했습니다
          </h1>
          <p className="text-t4 text-muted-foreground">
            잠시 후 다시 시도해 주세요.
          </p>
          <div className="flex gap-2">
            <Button className="h-11 px-4" onClick={() => retry()}>
              다시 시도
            </Button>
            {/* <Link>가 아니라 문서를 새로 받는다 — 망가진 레이아웃을 이어 쓰지 않는다 */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/churches"
              className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
            >
              교회 목록으로
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}

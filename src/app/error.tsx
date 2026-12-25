"use client";
// 화면을 그리다 예외가 났을 때 — 레이아웃 안쪽이라 탭바는 그대로 남는다. 404는 not-found.tsx

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_BACK, PageTransition } from "@/components/shared/PageTransition";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ErrorPage({
  unstable_retry: retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  // 오류 상태는 주소가 바뀌어야 풀린다. 목록에서 난 오류에 목록 링크를 주면 눌러도 그대로다
  const inDirectory = usePathname() === "/churches";

  return (
    <PageTransition>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <CircleAlert aria-hidden className="size-8 text-muted-foreground" />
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
          <Link
            href={inDirectory ? "/" : "/churches"}
            transitionTypes={NAV_BACK}
            className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
          >
            {inDirectory ? "홈으로" : "교회 목록으로"}
          </Link>
        </div>
      </main>
    </PageTransition>
  );
}

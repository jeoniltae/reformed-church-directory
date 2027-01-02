"use client";
// 글 공유 버튼 — 휴대폰은 기기의 공유 창, PC는 링크 복사

import { Check, Share } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { showNotice } from "@/components/shared/notice";

/** `링크 복사됨`을 보여 주는 시간 */
const COPIED_MS = 2000;

interface Props {
  title: string;
  /** 글의 정식 주소. 주소창 값을 쓰지 않는다 — `#소제목`이나 추적 값이 딸려 나간다 */
  url: string;
}

export function ShareButton({ title, url }: Props) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function share() {
    // 윈도우 브라우저에도 공유 창이 있지만 PC에서는 링크 복사가 더 빠르다.
    // `navigator.share`는 HTTPS에서만 있다 — LAN IP로 연 개발 서버에는 없다
    if (
      "share" in navigator &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        // 공유 창을 그냥 닫은 것이다. 그 밖의 실패는 아래 링크 복사로 넘어간다
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      showNotice({
        title: "링크를 복사하지 못했습니다",
        description: "주소창의 주소를 복사해 보내 주세요.",
        icon: Share,
      });
    }
  }

  const Icon = copied ? Check : Share;

  return (
    <>
      <button
        type="button"
        onClick={share}
        // 44px 터치 영역이 제목 줄의 높이를 늘리지 않게 위아래를 당긴다
        className="-my-2 -mr-3 inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-2 text-t4 sm:-mr-2 font-semibold text-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <Icon aria-hidden className="size-5 sm:size-4" />
        {/* 좁은 화면에서는 글자까지 두면 제목이 두 줄로 밀린다 */}
        <span className="sr-only sm:not-sr-only">
          {copied ? "링크 복사됨" : "공유"}
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? "링크를 복사했습니다" : ""}
      </span>
    </>
  );
}

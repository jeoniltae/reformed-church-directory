"use client";
// 이 글의 차례 — 읽는 동안 화면 위에 붙어 지금 읽는 소제목을 보여 준다 (시안 8c)
//
// 지금 위치는 화면 안에서만 계산한다. 저장하거나 보내지 않는다.

import { ChevronDown, List, X } from "lucide-react";
import { type MouseEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { OutlineItem } from "../articles";

/**
 * 소제목이 이 높이를 지나면 그 절을 읽는 중으로 본다.
 * 붙은 줄(54px)보다 크고, 소제목의 `scroll-mt-16`(64px)보다 조금 아래여야
 * 항목을 눌러 옮겨 갔을 때 그 항목이 읽는 중이 된다.
 */
const READING_LINE = 72;

/** 붙은 줄과 펼친 차례의 머리줄이 같은 자리에 겹친다 */
const ROW =
  "flex h-13 w-full items-center gap-2.5 px-4 text-left text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset";

interface Props {
  items: OutlineItem[];
  /** 이 요소에 이르면 줄이 사라진다 */
  endId: string;
}

/** 첫 항목 위이거나 마지막 절을 지났다. 같은 값을 돌려줘야 그동안 다시 그리지 않는다 */
const HIDDEN = { current: -1, progress: 0 };

/** 스크롤을 그대로 따라간다. 따로 애니메이션을 걸면 손가락보다 늦는다 */
function Progress({ value }: { value: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      className="block h-0.5 w-full shrink-0 bg-border"
    >
      <rect width={value} height={1} className="fill-primary" />
    </svg>
  );
}

export function ArticleContents({ items, endId }: Props) {
  const [{ current, progress }, setReading] = useState(HIDDEN);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    /** 읽는 선을 지나간 거리. 아직 아래에 있으면 음수다 */
    const passed = (id: string) => {
      const el = document.getElementById(id);
      return el ? READING_LINE - el.getBoundingClientRect().top : -Infinity;
    };
    const update = () => {
      const start = passed(items[0].id);
      const end = passed(endId);
      if (start < 0 || end >= 0) return setReading(HIDDEN);
      setReading({
        current: items.findLastIndex(({ id }) => passed(id) >= 0),
        // 첫 항목에서 0, 글 끝에서 1이다
        progress: start / (start - end),
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items, endId]);

  // 연 채로 화면을 떠나도 스크롤 잠금이 남지 않게 한다
  useEffect(() => () => document.body.classList.remove("notice-locked"), []);

  function open() {
    dialog.current?.showModal();
    document.body.classList.add("notice-locked");
    // 작은 화면에서는 목록이 넘친다
    dialog.current
      ?.querySelector("[aria-current]")
      ?.scrollIntoView({ block: "nearest" });
  }

  function goTo(event: MouseEvent, id: string) {
    // 새 탭으로 여는 것은 브라우저에 맡긴다
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    const heading = document.getElementById(id);
    if (!heading) return;

    dialog.current?.close();
    document.body.classList.remove("notice-locked");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
    // 방문 기록을 쌓지 않는다 — 여러 대목을 본 뒤에도 뒤로가기 한 번에 서재로 간다
    window.history.replaceState(null, "", `#${id}`);
  }

  const position = `${current + 1} / ${items.length}`;

  return (
    <>
      {current >= 0 && (
        <nav
          aria-label="이 글의 차례"
          className="fixed inset-x-0 top-0 z-10 bg-background"
        >
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={open}
            className={cn(ROW, "mx-auto max-w-2xl")}
          >
            <List aria-hidden className="size-4.5 shrink-0 text-primary" />
            <span className="sr-only">이 글의 차례 열기, 지금 읽는 곳</span>
            <span className="min-w-0 flex-1 truncate text-t4 font-semibold">
              {items[current].label}
            </span>
            <span className="shrink-0 text-t2 text-muted-foreground">
              {position}
            </span>
            <ChevronDown
              aria-hidden
              className="size-4.5 shrink-0 text-muted-foreground"
            />
          </button>
          <Progress value={progress} />
        </nav>
      )}

      {/* 화면에 고정이라 네이티브 `<dialog>`다(CLAUDE.md). UA 기본 여백과 크기를 전부 덮는다 */}
      <dialog
        ref={dialog}
        aria-label="이 글의 차례"
        onClose={() => document.body.classList.remove("notice-locked")}
        // 안쪽은 내용이 덮고 있어 `dialog` 자신이 눌렸다면 바깥 영역이다
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
        className="fixed inset-x-0 top-0 bottom-auto m-0 mx-auto max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden border-0 bg-background p-0 backdrop:bg-foreground/30 open:flex motion-safe:open:animate-in motion-safe:open:fade-in-0 motion-safe:open:slide-in-from-top-4 motion-safe:open:duration-200"
      >
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className={cn(ROW, "shrink-0")}
        >
          <List aria-hidden className="size-4.5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-t4 font-semibold">
            이 글의 차례
          </span>
          <span className="shrink-0 text-t2 text-muted-foreground">
            {position}
          </span>
          <span className="sr-only">닫기</span>
          <X
            aria-hidden
            className="size-4.5 shrink-0 text-muted-foreground"
          />
        </button>
        <Progress value={progress} />
        <ol className="min-h-0 overflow-y-auto overscroll-contain py-2">
          {items.map(({ id, label }, index) => {
            const reading = index === current;
            return (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={reading ? "location" : undefined}
                  onClick={(event) => goTo(event, id)}
                  className={cn(
                    "flex min-h-11 items-center gap-2.5 px-4 py-2 text-t4 break-keep text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                    reading && "bg-muted font-bold text-primary",
                  )}
                >
                  <span className="min-w-0 flex-1">{label}</span>
                  {reading && (
                    <span className="shrink-0 text-t2 font-semibold">
                      읽는 중
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ol>
      </dialog>
    </>
  );
}

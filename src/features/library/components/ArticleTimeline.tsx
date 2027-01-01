// 교단 연표 — 그 글의 교단을 가운데 줄로 두고, 나뉘고 합친 교단을 옆 가지로 그린다
//
// 이미지가 아니라 글자로 둔다. 검색엔진과 화면 낭독기가 그대로 읽는다.
// **합침·나뉨은 화살표 방향과 글자로 구분한다.** 색만으로 가르지 않는다.
// 가운데 줄은 글의 주인공일 뿐 정통이라는 뜻이 아니다 — 통합 글에서는 통합이 가운데다.

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TimelineItem } from "../articles";

const NAME = "rounded-lg border px-2.5 py-0.5 text-t5 font-semibold";

function Branch({ kind, name }: { kind: "join" | "split"; name: string }) {
  const line = <span className="h-0.5 w-7 bg-brand-accent/50" />;
  return (
    <span className="-ml-2.5 flex items-center">
      <span aria-hidden className="flex items-center text-brand-accent">
        {kind === "join" ? (
          <>
            <ChevronLeft className="-mr-2.5 size-4" />
            {line}
          </>
        ) : (
          <>
            {line}
            <ChevronRight className="-ml-2.5 size-4" />
          </>
        )}
      </span>
      <span className={`${NAME} ml-1 border-border bg-card text-foreground`}>
        {name}
      </span>
      <span className="ml-2 text-t4 text-muted-foreground">
        {kind === "join" ? "합침" : "나뉨"}
      </span>
    </span>
  );
}

export function ArticleTimeline({
  items,
  name,
}: {
  items: TimelineItem[];
  /** 가운데 줄의 교단 */
  name: string;
}) {
  return (
    <div className="mt-4">
      <ol>
        {items.map(({ year, text, kind, partner }) => (
          <li key={`${year}-${text}`} className="flex gap-3">
            <span className="w-11 shrink-0 text-t5 font-semibold tabular-nums text-brand-accent">
              {year}
            </span>
            <span aria-hidden className="relative w-2.5 shrink-0">
              <span className="absolute inset-y-0 left-1 w-0.5 bg-brand-accent/50" />
              <span className="absolute top-2 left-0 size-2.5 rounded-full border-2 border-brand-accent bg-background" />
            </span>
            <div className="min-w-0 pb-5">
              {kind && partner && <Branch kind={kind} name={partner} />}
              <p className="mt-1 text-t5 break-keep text-foreground first:mt-0">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {/* 가운데 줄의 끝. 어느 교단의 줄인지 이름으로 닫는다 */}
      <p className="flex pl-11">
        <span
          className={`${NAME} border-brand-accent bg-background text-foreground`}
        >
          지금의 {name}
        </span>
      </p>
    </div>
  );
}

// 글 끝의 교회 목록 — 그 총회의 교회만 보여 준다
//
// **교회가 없으면 아무것도 그리지 않는다.** 수록하지 않는 교단이라는 말을 화면에 적지
// 않기로 했다(CLAUDE.md "수집 범위").

import { ChevronDown } from "lucide-react";
import { ChurchRow } from "@/features/churches/components/ChurchRow";
import type { Church } from "@/types/church";
import { synodChurchesId } from "../articles";

const VISIBLE = 5;

function Rows({ churches }: { churches: Church[] }) {
  return (
    <ul className="divide-y divide-border">
      {churches.map((church) => (
        <li key={church.id}>
          <ChurchRow church={church} />
        </li>
      ))}
    </ul>
  );
}

export function SynodChurches({
  denomination,
  churches,
}: {
  denomination: string;
  churches: Church[];
}) {
  if (!churches.length) return null;
  const rest = churches.slice(VISIBLE);

  return (
    <section className="mt-10 border-t border-border pt-5">
      <h2
        id={synodChurchesId(denomination)}
        className="scroll-mt-16 text-t6 font-semibold break-keep text-foreground outline-none"
      >
        이 디렉토리에 실린 {denomination} 교회 {churches.length}곳
      </h2>
      <div className="mt-2">
        <Rows churches={churches.slice(0, VISIBLE)} />
      </div>
      {rest.length > 0 && (
        // 접혀 있어도 정적 HTML에는 전부 들어간다
        <details className="group border-t border-border">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1 rounded-lg text-t4 font-semibold text-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">나머지 {rest.length}곳 모두 보기</span>
            <span className="hidden group-open:inline">접기</span>
            <ChevronDown
              aria-hidden
              className="size-4 transition-transform group-open:rotate-180"
            />
          </summary>
          <Rows churches={rest} />
        </details>
      )}
    </section>
  );
}

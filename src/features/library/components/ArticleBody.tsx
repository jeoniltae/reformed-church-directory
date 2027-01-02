// 서재 글의 본문 — Markdown을 화면 요소로 바꾸는 한 곳
//
// 서버에서만 그린다. 방문자는 변환 도구를 내려받지 않는다.
// `react-markdown`은 원시 HTML을 태그로 만들지 않으므로 원고에 태그를 적어도 글자로만 나온다.

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import { NAV_FORWARD } from "@/components/shared/PageTransition";
import { headingId } from "../articles";
import { DenominationMap } from "./DenominationMap";

const LINK_CLASS =
  "rounded-sm underline decoration-muted-foreground/50 underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

/** 마지막 글자와 아이콘을 묶는다. 따로 두면 줄 끝에서 아이콘만 다음 줄로 떨어진다 */
function WithNewTabIcon({ children }: { children?: ReactNode }) {
  const text = typeof children === "string" ? children : "";
  return (
    <>
      {text ? text.slice(0, -1) : children}
      <span className="whitespace-nowrap">
        {text.slice(-1)}
        <ExternalLink
          aria-hidden
          className="mx-0.5 inline size-3.5 align-[-0.125em] text-muted-foreground"
        />
      </span>
      <span className="sr-only"> (새 창)</span>
    </>
  );
}

const COMPONENTS: Components = {
  h2: ({ children }) => (
    // 소제목은 꾸밈 없는 글자다 — `articleProblems`가 막는다
    <h2
      id={headingId(String(children))}
      className="mt-10 scroll-mt-16 font-serif text-t7 font-extrabold break-keep text-foreground outline-none"
    >
      {children}
    </h2>
  ),
  // 그림만 있는 문단은 `<p>`를 벗긴다 — 관계도는 문단 안에 둘 수 없는 요소다
  p: ({ node, children }) => {
    const only = node?.children.length === 1 ? node.children[0] : undefined;
    if (only?.type === "element" && only.tagName === "img") return children;
    return (
      <p className="mt-3 text-t5 leading-7 text-foreground">{children}</p>
    );
  },
  // 원고에 넣을 수 있는 그림은 관계도 하나다. 다른 그림을 적으면 빌드가 멈춘다
  img: ({ src }) => {
    if (src !== "denomination-map") throw new Error(`모르는 그림: ${src}`);
    return <DenominationMap />;
  },
  ul: ({ children }) => (
    <ul className="mt-3 list-disc space-y-1 pl-5 text-t5 leading-7 text-foreground">
      {children}
    </ul>
  ),
  // `/`로 시작하면 서재의 다른 글이고, 나머지는 바깥 근거 자료라 새 탭에서 연다
  a: ({ href, children }) =>
    href?.startsWith("/") ? (
      <Link href={href} transitionTypes={NAV_FORWARD} className={LINK_CLASS}>
        {children}
      </Link>
    ) : (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK_CLASS}
      >
        <WithNewTabIcon>{children}</WithNewTabIcon>
      </a>
    ),
};

export function ArticleBody({ markdown }: { markdown: string }) {
  return <Markdown components={COMPONENTS}>{markdown}</Markdown>;
}

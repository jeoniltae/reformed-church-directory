// 서문의 장로교단 관계도 — 원고의 `![…](denomination-map)` 자리에 들어간다
//
// 이미지가 아니라 글자로 둔다. 휴대폰 너비로 줄여도 글자가 작아지지 않고
// 검색엔진과 화면 낭독기가 그대로 읽는다.
// **연도와 문구는 서문 본문과 같아야 한다.** 한쪽을 고치면 다른 쪽도 고친다.

import { ChevronRight } from "lucide-react";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

interface Entry {
  year: string;
  name: string;
  text: string;
}

const STEPS = ["하나의 총회", "세 번 나뉨", "갈래가 생김"];

const FIRST: Entry[] = [
  { year: "1912", name: "하나의 총회", text: "한국 장로교회의 첫 총회" },
];

const FIFTIES: Entry[] = [
  {
    year: "1952",
    name: "고신",
    text: "신사참배 이후의 갈등과 신학교 문제",
  },
  { year: "1953", name: "기장", text: "성경관과 신학교 문제" },
  {
    year: "1959",
    name: "통합 · 합동",
    text: "총회가 둘로 — 교회 연합, 신학교, 대표 문제",
  },
];

const BRANCHES: { from: string; entries: Entry[] }[] = [
  {
    from: "고신에서",
    entries: [
      {
        year: "1976",
        name: "고려",
        text: "고신에서 나뉨 → 2015년 다시 합침 (일부는 남음)",
      },
    ],
  },
  {
    from: "합동에서",
    entries: [
      {
        year: "1961",
        name: "대신",
        text: "합동에서 분리 또는 독자적으로 시작 (설명이 갈림)",
      },
      {
        year: "1979",
        name: "개혁 계열",
        text: "합동에서 나뉨 → 2005년 일부가 다시 합침",
      },
      {
        year: "1981",
        name: "합신",
        text: "합동에서 나뉨 — 처음 이름은 개혁",
      },
    ],
  },
  {
    from: "따로 시작",
    entries: [
      { year: "1978", name: "백석", text: "신학교를 바탕으로 따로 시작" },
    ],
  },
];

function Stage({ number, title }: { number: number; title: string }) {
  return (
    <h3 className="mt-7 flex items-center gap-3 font-serif text-t6 font-extrabold break-keep text-foreground">
      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-full font-sans text-t4 font-bold text-primary-foreground",
          number === 1 ? "bg-primary" : "bg-brand-accent",
        )}
      >
        {number}
      </span>
      {title}
    </h3>
  );
}

function Entries({ entries, navy }: { entries: Entry[]; navy?: boolean }) {
  return (
    <ul className="mt-3 space-y-2">
      {entries.map(({ year, name, text }) => (
        <li
          key={year}
          className={cn(
            "flex items-start gap-3 rounded-r-lg border-l-4 bg-muted px-3 py-3",
            navy ? "border-primary" : "border-brand-accent",
          )}
        >
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-t4 font-semibold text-primary-foreground tabular-nums",
              navy ? "bg-primary" : "bg-brand-accent",
            )}
          >
            {year}
          </span>
          <span className="min-w-0">
            <span className="block font-serif text-t6 font-extrabold text-foreground">
              {name}
            </span>
            <span className="mt-0.5 block text-t4 break-keep text-muted-foreground">
              {text}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DenominationMap() {
  return (
    <figure className="mt-5 mb-6 rounded-xl border border-border bg-card p-4">
      <figcaption>
        <span className="block font-serif text-t7 font-extrabold text-foreground">
          한눈에 보는 교단 관계
        </span>
        <span className="mt-1 block text-t4 break-keep text-muted-foreground">
          하나였던 총회가 어떻게 나뉘었는지, 단계별로 봅니다
        </span>
      </figcaption>

      {/* 아래 단계 제목과 같은 내용이라 낭독기에는 한 번만 읽힌다 */}
      <div aria-hidden className="mt-4 flex items-center gap-1">
        {STEPS.map((step, index) => (
          <Fragment key={step}>
            {index > 0 && (
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            )}
            <span className="flex-1 rounded-full bg-muted py-2 text-center text-t4 font-semibold whitespace-nowrap text-foreground">
              {step}
            </span>
          </Fragment>
        ))}
      </div>

      <Stage number={1} title="처음에는 하나였습니다" />
      <Entries entries={FIRST} navy />

      <Stage number={2} title="1950년대에 세 번 나뉘었습니다" />
      <Entries entries={FIFTIES} />

      <Stage number={3} title="나뉜 뒤에 갈래가 생겼습니다" />
      {BRANCHES.map(({ from, entries }) => (
        <div key={from} className="mt-4 pl-4">
          <h4 className="text-t5 font-semibold text-foreground">{from}</h4>
          <Entries entries={entries} />
        </div>
      ))}

      <div className="mt-6 rounded-lg bg-primary p-4 text-primary-foreground">
        <p className="text-t5 font-semibold">다시 합친 일도 있었습니다</p>
        <p className="mt-1 text-t4 break-keep">
          고신과 합동은 1960년에 합쳤다가 1963년에 다시 나뉘었습니다
        </p>
      </div>
    </figure>
  );
}

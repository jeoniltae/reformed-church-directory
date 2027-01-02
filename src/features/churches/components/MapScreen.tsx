"use client";
// 지도 탭의 화면 구성 — 지도·제목·검색·내 위치·시트가 "고른 교회" 하나를 나눠 쓴다
//
// **왜 래퍼가 필요한가** (2026-09-21). 마커를 누르면 시트가 그 교회를 띄우려면 두
// 컴포넌트가 같은 상태를 봐야 하는데, `/map`은 서버 컴포넌트라 상태를 들 수 없다.
// 그래서 둘을 감싸는 클라이언트 컴포넌트를 하나 둔다. **검색이 붙으면서 제목 카드까지
// 이리로 들어왔다** (2026-09-22) — 검색어가 곧 화면 상태라 서버가 들 수 없다.
//
// **색인에는 영향이 없다** — 클라이언트 컴포넌트도 서버에서 한 번 그려지므로 h1과 교회
// 92곳의 링크가 정적 HTML에 그대로 들어간다(`docs/지도-작업.md`의 "지도 디자인 고도화").
//
// ⚠️ **Zustand를 쓰지 않았다.** 이 상태는 화면 하나 안에서만 쓰이고 다른 화면이 알 필요가
// 없다 — 전역 저장소는 모달·토스트처럼 **화면을 가로지르는 것**에만 쓴다(`CLAUDE.md`).

import { Loader2, LocateFixed } from "lucide-react";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import type { Church } from "@/types/church";
import {
  type LocateError,
  LOCATE_MESSAGE,
  LOCATE_OPTIONS,
  locateErrorKind,
} from "../map/locate";
import { matchChurches, searchChurches, SEARCH_LEVEL } from "../map/map-search";
import { FLOATING_PANEL } from "../map/panel";
import { ChurchListSheet, SHEET_PEEK } from "./ChurchListSheet";
import { ChurchMap } from "./ChurchMap";
import { ChurchSearchBar } from "./ChurchSearchBar";

export function MapScreen({ churches }: { churches: Church[] }) {
  /** 지도에서 고른 교회. 시트가 이걸 받아 한 곳만 보여준다 */
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /**
   * 고를 때 함께 맞출 확대 단계. **검색으로 고를 때만 값이 들어간다** — 마커를 눌러
   * 고를 때 지도가 제멋대로 당기면 주변을 훑던 맥락이 날아간다(`ChurchMap` 주석).
   */
  const [selectionLevel, setSelectionLevel] = useState<number | null>(null);
  /** 손잡이로 펼친 상태. 고른 교회가 있으면 시트 쪽에서 그쪽을 우선한다 */
  const [open, setOpen] = useState(false);
  /**
   * 검색어.
   *
   * ⚠️ **URL에 넣지 않는다.** `searchParams`를 받으면 `/map`이 Dynamic이 되고
   * `useSearchParams()`는 Suspense 경계를 요구해 **교회 목록이 정적 HTML에서 빠진다**
   * (`CLAUDE.md` "상태 관리" · `/churches?region=`을 초기값 전용으로 둔 결정과 같다).
   */
  const [query, setQuery] = useState("");

  /** 브라우저가 알려준 내 위치. `at`은 같은 자리에서 버튼을 다시 눌러도 반응하게 한다 */
  const [myLocation, setMyLocation] = useState<{
    lat: number;
    lng: number;
    at: number;
  } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<LocateError | null>(null);

  /** 지도가 데려다 줄 수 있는 후보(상한 8). 고르라고 주는 목록이다 */
  const candidates = useMemo(
    () => searchChurches(churches, query),
    [churches, query],
  );

  /**
   * 검색에 걸린 교회 전부. **시트가 목록을 좁히는 데 쓴다.**
   *
   * 후보와 달리 **좌표 없는 교회도 들어간다** — 지도에 못 찍는 것과 검색에 안 걸리는
   * 것은 다른 일이다(`map-search.ts`).
   */
  const matchedIds = useMemo(() => {
    if (!query.trim()) return null;
    return new Set(matchChurches(churches, query).map((church) => church.id));
  }, [churches, query]);

  /**
   * 후보는 **고르고 나면 닫는다** — 고른 교회는 시트가 보여주므로 둘 다 뜰 이유가 없다.
   *
   * ⚠️ **시트를 펼친 동안에도 닫는다.** `!selectedId`만 보던 때, 후보를 골라 시트에
   * 교회가 뜬 상태에서 **손잡이를 누르면 후보 목록이 되살아났다** — 손잡이가 고른 것을
   * 풀면서(`onToggle`) `selectedId`가 `null`이 되는데 **검색어는 그대로 남기 때문이다.**
   * 시트는 같은 순간 화면의 60%로 커지므로, 위의 후보 목록과 합쳐 **화면이 거의 다
   * 덮였다.** `다른 교회 N곳 보기`(`onShowAll`)도 같은 두 줄이라 증상이 같았다.
   *
   * **감추기만 하면 잃는 것이 없다** — 시트는 이미 `matchedIds`로 같은 검색 결과를
   * 목록으로 보여주고 있고, 후보의 일("지도를 그 자리로 데려간다")은 **지도가 60%
   * 가려진 동안에는 할 일이 아니다.** 시트를 접으면 후보가 다시 열린다.
   */
  const showCandidates = candidates.length > 0 && !selectedId && !open;

  /** 마커를 눌러 고른 경우. **배율은 건드리지 않는다** */
  const selectOnMap = (id: string | null) => {
    setSelectionLevel(null);
    setSelectedId(id);
  };

  /** 후보를 골라 고른 경우. **묶임이 풀리는 배율까지 데려간다** */
  const selectFromSearch = (id: string) => {
    setSelectionLevel(SEARCH_LEVEL);
    setSelectedId(id);
  };

  /*
    내 위치를 묻는다. **좌표는 지도 중심을 옮기는 데만 쓰고 우리 쪽으로 보내지 않는다**
    (`/privacy`에 명시). 다만 옮겨 간 곳의 지도 그림을 카카오에 요청하게 된다.

    ⚠️ **`navigator.geolocation`이 있는지부터 보지 않는다.** 보안 컨텍스트가 아니면
    객체는 있는데 호출이 거절되고, 그 이유가 `PERMISSION_DENIED`로 와서 **권한 문제로
    오인된다.** 판정은 `locateErrorKind`가 한다(`locate.ts` 주석).
  */
  const locate = () => {
    setLocateError(null);

    const secure = window.isSecureContext;
    if (!secure || !navigator.geolocation) {
      setLocateError(locateErrorKind(secure));
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        setMyLocation({
          lat: coords.latitude,
          lng: coords.longitude,
          at: Date.now(),
        });
      },
      (error) => {
        setLocating(false);
        setLocateError(locateErrorKind(secure, error.code));
      },
      LOCATE_OPTIONS,
    );
  };

  return (
    <>
      {/*
        ⚠️ **`inset-0`이 아니라 `bottom-14`다 — 접힌 시트 높이만큼 비운다.**
        카카오는 로고와 축척을 **컨테이너 아래 20px쯤**에 그리는데, 지도를 바닥까지
        늘리면 시트가 그 위에 올라앉는다. **약관이 로고·저작권 표기를 가리는 것을
        금지한다.** 시트를 펼치거나 교회를 고르는 동안 가려지는 것은 **사용자가 부른
        판**이라 다른 문제다(2026-09-21 판단).
      */}
      <ChurchMap
        churches={churches}
        interactive
        onSelect={selectOnMap}
        selectedId={selectedId}
        selectionLevel={selectionLevel}
        myLocation={myLocation}
        selectionInset={SHEET_PEEK}
        className="absolute inset-x-0 top-0 bottom-14 rounded-none"
      />

      {/*
        검색 — **지도 위에 띄우는 것은 이것 하나다** (2026-09-22).

        ⚠️ **사이트마크와 제목을 걷어냈다.** 세로 150px짜리 카드가 모바일에서 지도의
        18%를 덮고 있었다. **h1은 사라진 것이 아니라 `page.tsx`로 옮겨 `sr-only`로 남았다**
        — 문서 구조와 보조기기에는 그대로 있고 화면에서만 빠진다. 사이트명은 시트를 열면
        푸터(`DataNotice`) 닫는 줄에 나온다.

        ⚠️ **바깥 상자는 `pointer-events-none`이다.** 안 그러면 카드 옆 빈 자리를 끌어도
        지도가 따라오지 않는다 — **조작을 먹는 띠가 생긴다.**

        **넓은 화면에서는 가운데로 보낸다** — 모바일은 카드가 폭을 꽉 채워 정렬이 아무
        차이를 내지 않지만, 데스크톱에서는 왼쪽 구석에 카드 하나만 남아 쏠려 보인다.
      */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex sm:justify-center">
        <div
          className={cn(
            FLOATING_PANEL,
            // 폭은 **하단 탭바·시트와 같은 `max-w-2xl`**이다 — 화면에 떠 있는 것들이
            // 저마다 다른 폭이면 **같은 화면인데 자로 잰 기준이 여럿인 것처럼 읽힌다**
            "pointer-events-auto w-full max-w-2xl p-2",
          )}
        >
          <div>
            <ChurchSearchBar
              value={query}
              onChange={(value) => {
                setQuery(value);
                // 검색어를 고치면 고른 것을 푼다 — 그래야 후보가 다시 열린다
                setSelectedId(null);
              }}
            />
          </div>

          {showCandidates && (
            /*
              후보 목록 — **링크가 아니라 버튼이다.** 여기서 하는 일은 화면 이동이 아니라
              **지도를 그 자리로 데려가는 것**이다. 상세로 가는 길은 시트의 교회 행이 맡는다.
            */
            <ul
              aria-label="검색 결과"
              className="mt-2 max-h-56 divide-y divide-border overflow-y-auto border-t border-border"
            >
              {candidates.map((church) => (
                <li key={church.id}>
                  <button
                    type="button"
                    onClick={() => selectFromSearch(church.id)}
                    className="w-full px-1 py-2 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:bg-muted"
                  >
                    <span className="block truncate text-t4 font-semibold text-foreground">
                      {church.name}
                    </span>
                    <span className="mt-0.5 block truncate text-t2 text-muted-foreground">
                      {church.subRegion
                        ? `${church.region} ${church.subRegion}`
                        : church.region}
                      {" · "}
                      {church.pastor} 목사
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/*
        내 위치 버튼 — **오른쪽 아래, 접힌 시트 바로 위다.**

        ⚠️ **왼쪽 아래를 쓰지 않는다** — 카카오 로고와 축척이 그 자리에 있고, **약관이
        가리는 것을 금지한다.**

        **시트가 올라오면 감춘다.** 그 위로 겹치면 반쯤 가려진 버튼이 되고, 지도를 거의
        못 보는 상태에서 위치를 옮길 이유도 없다.
      */}
      {!open && !selectedId && (
        <div className="pointer-events-none absolute right-3 bottom-20 flex flex-col items-end gap-2">
          {locateError && (
            /* 안내지 경고가 아니다 — 붉은색을 쓰지 않는다(`ChurchNotice`와 같은 판단) */
            <p
              role="status"
              className={cn(
                FLOATING_PANEL,
                "pointer-events-auto max-w-56 px-3 py-2 text-t2 text-muted-foreground",
              )}
            >
              {LOCATE_MESSAGE[locateError]}
            </p>
          )}

          <button
            type="button"
            onClick={locate}
            aria-label="내 위치로 이동"
            aria-busy={locating}
            className={cn(
              FLOATING_PANEL,
              "pointer-events-auto grid size-11 place-items-center text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 active:translate-y-px active:bg-muted",
              // 지도 위의 원형 버튼이라 모서리를 완전히 둥글린다
              "rounded-full",
            )}
          >
            {locating ? (
              <Loader2 aria-hidden className="size-5 animate-spin" />
            ) : (
              <LocateFixed aria-hidden className="size-5" />
            )}
          </button>
        </div>
      )}

      <ChurchListSheet
        churches={churches}
        selectedId={selectedId}
        open={open}
        matchedIds={matchedIds}
        /*
          손잡이를 누르면 — 고른 교회가 있을 때는 그것을 풀고 목록을 편다.
          **한 번의 탭으로 "고름 → 목록"이 끝나야** 아래 `다른 교회 N곳 보기`와
          같은 뜻이 된다.
        */
        onToggle={() => {
          if (selectedId) {
            setSelectedId(null);
            setOpen(true);
            return;
          }
          setOpen(!open);
        }}
        onShowAll={() => {
          setSelectedId(null);
          setOpen(true);
        }}
      />
    </>
  );
}

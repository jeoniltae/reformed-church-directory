// 교회별 '알려진 한계' 안내 — 상세 화면 `교회 정보` 카드의 `비고` 줄로 그린다.
//
// **2026-12-13에 자리를 옮겼다.** 2026-09-07부터 주소 바로 밑의 테두리 상자(`Info` 아이콘)
// 였는데, 교회 정보 카드 안의 한 줄이 됐다. 안내가 말하는 대상(번호가 안 걸린다 등)이
// 카드 안의 정보와 같은 종류이고, 관리하는 쪽에서도 "교회 정보의 비고"로 다루기
// 때문이다. **대가** — 카드는 길찾기·전화 버튼 아래라 버튼을 누르기 전에 읽히지 않을
// 수 있다. 번호가 결번이면 안내만 달지 말고 데이터 쪽에서 번호를 정리한다.
// 데이터 원본(`data/notices.json`)과 입력 경로는 그대로다.
//
// **경고가 아니라 안내다.** `destructive`(붉은색)를 쓰지 않는다. 확인하지 못한 것은
// 우리 데이터의 한계이지 그 교회의 결함이 아닌데, 붉게 칠하면 그 교회가
// 문제인 것처럼 읽힌다. 소형·개척교회 중심 디렉토리에서 이 오독은 실제 해가 된다
// (CLAUDE.md가 교인 수를 넣지 않기로 한 것과 같은 이유다).
//
// **다른 줄처럼 좌우로 벌리지 않고 위아래로 쌓는다.** 값이 단어가 아니라 문장이라,
// 오른쪽 정렬하면 여러 줄로 꺾인 문장의 왼쪽 끝이 들쭉날쭉해져 읽기 어렵다.
//
// **반드시 `<dl>`의 자식으로 쓴다** — `<dt>`·`<dd>` 한 쌍을 감싼 행이다.

import type { Church } from "@/types/church";

export function ChurchNotice({
  notice,
}: {
  notice: NonNullable<Church["notice"]>;
}) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-t4 text-muted-foreground">비고</dt>
      <dd className="text-t4 text-foreground">
        <p>{notice.message}</p>
        {notice.contact && (
          <p className="mt-1.5 text-muted-foreground">
            {notice.contact.label}{" "}
            {/* 모바일 우선 — 여기도 탭 한 번으로 걸린다 */}
            <a
              href={`tel:${notice.contact.phone}`}
              className="rounded-lg whitespace-nowrap text-foreground underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {notice.contact.phone}
            </a>
          </p>
        )}
      </dd>
    </div>
  );
}

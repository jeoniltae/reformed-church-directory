// 책 표지 — 미색 바탕에 겹친 아치 셋과 작은 십자가. 그림 파일 없이 SVG로 그린다
//
// 제목은 바로 옆에 글자로 또 나오므로 표지 전체를 화면 낭독기에서 뺀다.
// 책이 늘면 아치·십자가의 모양과 자리는 그대로 두고 **색만** 권마다 바꾼다.
// 표지는 인쇄물이라 다크 모드에서도 색이 같다 — 그래서 테마 토큰을 쓰지 않는다.

export function BookCover({ volume, title }: { volume: number; title: string }) {
  return (
    <div
      aria-hidden
      className="relative h-44 w-31 shrink-0 overflow-hidden rounded-l-xs rounded-r-md font-serif font-extrabold text-[#a8493f] shadow-lg"
    >
      {/* 진한 아치와 상단 띠는 `1권` 글자와 같은 색(currentColor)이다 */}
      <svg viewBox="0 0 124 176" className="absolute inset-0 size-full">
        <rect width="124" height="176" fill="#f4f0e7" />
        <path d="M85 176V132a21 21 0 0 1 42 0V176Z" fill="#e5d0c4" />
        <path
          d="M66 176V139a19 19 0 0 1 38 0V176Z"
          fill="#d9b9aa"
          opacity="0.88"
        />
        <path
          d="M49 176V146a17 17 0 0 1 34 0V176Z"
          fill="currentColor"
          opacity="0.93"
        />
        <path d="M65 154h2v5h6v2h-6v10h-2v-10h-6v-2h6Z" fill="#f4f0e7" />
        <rect width="124" height="8" fill="currentColor" />
        {/* 표지가 접히는 선 */}
        <path d="M4.5 8V176" stroke="#1f2b3a" opacity="0.16" />
      </svg>
      {/* `w-min` + `break-keep` — 낱말마다 줄을 바꾼다 */}
      <span className="absolute top-5 left-[11px] w-min text-t7 leading-[1.4375rem] break-keep text-[#1f2b3a]">
        {title}
      </span>
      <span className="absolute right-1.5 bottom-1 text-t4">{volume}권</span>
    </div>
  );
}

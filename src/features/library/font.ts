// 교회 서재의 제목 글꼴 — 서재 화면의 page.tsx에서만 불러온다
//
// **`layout.tsx`에 넣지 않는다.** 넣으면 서재에 오지 않는 방문자도 모든 화면에서
// 글꼴 파일을 내려받는다. 한글 글꼴은 수십 조각이라 미리 받기(`preload`)도 끈다.

import { Nanum_Myeongjo } from "next/font/google";

export const libraryFont = Nanum_Myeongjo({
  weight: "800",
  variable: "--font-nanum-myeongjo",
  preload: false,
  display: "swap",
});

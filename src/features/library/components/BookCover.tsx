// 책 표지 — 그림 파일 없이 네이비 면과 글자로 그린다
//
// 제목은 바로 옆에 글자로 또 나오므로 표지 전체를 화면 낭독기에서 뺀다.
// ⚠️ **네이비 면 위에 청록(`brand-accent`)을 쓰지 않는다** — 대비가 무너진다.

export function BookCover({ volume, title }: { volume: string; title: string }) {
  return (
    <div
      aria-hidden
      className="flex h-44 w-31 shrink-0 rounded-l-xs rounded-r-md bg-primary text-primary-foreground shadow-lg"
    >
      {/* 책등 */}
      <div className="w-2 border-r border-primary-foreground/20" />
      <div className="m-2 flex flex-1 flex-col items-center justify-between border border-primary-foreground/40 px-1.5 pt-4 pb-3 text-center font-serif font-extrabold">
        <span className="text-t9">{volume}</span>
        <span className="text-t5 break-keep">{title}</span>
      </div>
    </div>
  );
}

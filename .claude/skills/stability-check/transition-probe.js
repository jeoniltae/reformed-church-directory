// 화면 이동에 방향 슬라이드가 실제로 걸리는지 잰다 — 홈(`/`)을 연 브라우저에서 eval로 실행한다
//
//   agent-browser eval "$(cat .claude/skills/stability-check/transition-probe.js)"
//
// 애니메이션은 죽어도 에러가 없어서, 이동하는 동안 실행 중인 것을 직접 센다.
(async () => {
  const MOVES = [
    ["홈 → 검색", 'nav a[href="/churches"]', 1],
    ["검색 → 교회 상세", 'main a[href^="/churches/"]', 1],
    ["교회 상세 → 홈", 'nav a[href="/"]', -1],
  ];

  const move = ([name, selector, direction]) =>
    new Promise((resolve) => {
      const link = document.querySelector(selector);
      if (!link) return resolve({ name, ok: false, why: `링크 없음 ${selector}` });

      const from = location.pathname;
      const start = performance.now();
      let slide = null;
      link.click();

      (function watch() {
        for (const animation of document.getAnimations()) {
          const pseudo = animation.effect?.pseudoElement;
          if (animation.animationName !== "slide" || !pseudo || slide) continue;
          const { translate } = getComputedStyle(document.documentElement, pseudo);
          slide = {
            ms: animation.effect.getTiming().duration,
            // 오른쪽에서 들어오면 양수(forward), 왼쪽이면 음수(back)
            offset: Number.parseFloat(translate) || 0,
          };
        }
        if (performance.now() - start < 1500) return requestAnimationFrame(watch);
        const moved = location.pathname !== from;
        const ok =
          moved && !!slide && slide.ms > 0 && Math.sign(slide.offset) === direction;
        resolve({ name, ok, moved, slide });
      })();
    });

  // 모션 줄이기가 켜진 환경에서는 0초가 정상이라 판정할 수 없다
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return "확인 불가: 모션 줄이기가 켜져 있다";
  if (!document.startViewTransition) return "확인 불가: View Transition 미지원 브라우저";

  const results = [];
  for (const step of MOVES) results.push(await move(step));
  return { 통과: results.every((result) => result.ok), results };
})()

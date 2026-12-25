---
plans_dir: docs/plans
design: existing   # 디자인 토큰·타이포 스케일은 docs/ui-checklist.md "원칙"을 따른다
test: auto         # npm test(Vitest) · npm run lint · npm run build
base_branch: main  # 작업은 dev, main push가 곧 Vercel 배포다
---

# feature-workflow 프로젝트 설정

<!-- 비밀값·실제 개인정보를 적지 않는다. 상세 규칙은 CLAUDE.md와 원문 문서를 가리킨다. -->

## DEFINE
- `docs/plans/`는 `.gitignore`의 `/docs/*`에 걸려 로컬 문서다 — spec·plan은 커밋되지 않는다
- 데이터를 건드리는 기능이면 "영향 범위"에 바뀌는 `data/` 파일과 `npm run church` 명령을 적는다
- 로컬 전용 파일(`.git/info/exclude` 대상 — 목록은 그 파일에 있다)을 건드리면 "영향 범위"에 **로컬 전용**이라고 표시한다
- 이미 내린 결정은 묻기 전에 `docs/context-notes.md`(상단 목차)와 CLAUDE.md에서 먼저 찾는다. "다시 조사하지 않는다"고 적힌 질문은 다시 열지 않는다

## PLAN
- 문서 갱신(CLAUDE.md 명령어·라우트 표, `.claude/skills/church-data/SKILL.md`, `docs/context-notes.md`)이 필요하면 별도 작업으로 넣는다
- `src/components/ui/`(shadcn 관리 영역)를 고치는 작업을 넣지 않는다
- 아래는 **고위험 변경**으로 보고 자기 검토의 사전 부검을 한다
  - 라우트 경로나 교회 id가 바뀌는 변경 — 색인된 URL이 깨진다. 리다이렉트 작업(`source` 퍼센트 인코딩)과 `next start` + curl 확인을 작업으로 넣는다(CLAUDE.md "리다이렉트")
  - `data/excluded.json`·삭제 경로를 건드리는 변경 — 지운 교회가 다음 생성에서 되살아나지 않는지 확인하는 작업을 넣는다

## BUILD
- 코딩 규칙: `docs/coding-guidelines.md`, CLAUDE.md "코드 컨벤션"
- **데이터 파일을 손으로 고치지 않는다** — `npm run church` 절차(`.claude/skills/church-data/SKILL.md`). 민감정보 훅에 막히면 우회하지 않는다
- 테스트는 유틸 함수 단위만(Vitest). 컴포넌트·E2E 테스트는 만들지 않는다(의도적 결정)
- 크롤링 의존성은 devDependency로만

## VERIFY
- `npm test` · `npm run lint`
- `data/`를 바꿨으면 `node scripts/import-source.mts --strict`
- 화면·정적 HTML·리다이렉트를 바꿨으면 `npm run build` → `npx next start`로 확인한다(`npm run dev`로는 프리페치·정적 HTML이 안 보인다)
- 로컬 전용 도구를 바꿨으면 그 도구를 직접 띄워 시나리오대로 조작한다. 시험으로 쓴 `data/` 변경은 확인 후 되돌린다
- 화면 확인 폭: **375px · 1280px** (`docs/ui-checklist.md` "원칙"의 기준이 375px이다)
- 헤드리스 브라우저로는 잡히지 않는 것이 있다(UA 스타일시트 — `::-webkit-search-cancel-button` 등, CLAUDE.md "화면 확인"). 입력창처럼 브라우저 기본 스타일이 끼는 UI를 바꿨으면 `npm run dev` + LAN IP로 **실기기 확인을 사용자에게 요청**하고 종료 보고에 "사람이 할 확인"으로 남긴다
- 마지막에 `stability-check` 스킬을 호출한다 — 다른 화면의 회귀와 실패 상황을 본다. 이번 변경이 만든 실패가 있으면 `검증 완료`로 바꾸지 않는다

## REVIEW
- 리뷰에서 코드를 고쳤으면 검증 명령에 더해 `stability-check`도 다시 돌린다(고친 파일에 해당하는 검사와 스모크)
- ⚠️ `.git/info/exclude` 대상 파일은 **git diff에 나오지 않는다** — 이번 변경이 그 파일들을 건드렸으면 리뷰 대상에 명시적으로 넣는다
- public 저장소다 — diff에 실제 연락처·민감정보·`.env.local` 값이 없는지 본다

### UI
- 주 사용 환경은 모바일이고 핵심 동선은 "교회를 찾아 탭 한 번으로 전화 걸기"다
- 일관성: `docs/ui-checklist.md`의 "원칙"과 "3단계 — 안티패턴 grep"을 diff에 대조한다(OG 이미지 파일은 hex·인라인 style 예외)
- 색: CLAUDE.md "코드 컨벤션 › 스타일링"을 대조한다 — `--brand-accent` 쓰임새(라벨까지만, 네이비 면 위 금지), `--group-*`는 채움만·클래스 조립 금지, 함께 움직이는 토큰 두 벌
- 대비는 흰 배경을 가정하지 않는다(바탕이 순백이 아니다). `--muted`·`--muted-foreground` 조합을 건드렸으면 4.5:1부터 다시 잰다
- 새 화면·탭바 밖 `<Link>`를 추가했으면: `NAV_FORWARD`/`NAV_BACK` 상수 사용, `tab-nav.ts`의 탭 소속(`owns`), h1과 `metadata.title` 일치(CLAUDE.md "라우트 구조", "화면 전환")
- 모달·시트를 새로 만들었으면 Base UI가 아니라 네이티브 `<dialog>`인지 본다(CLAUDE.md "언제 Base UI를 쓰고 언제 네이티브로 가나")

## SHIP
- 작업 브랜치는 `dev`. `main` push는 곧 배포이므로 별도로 확인받는다
- CLAUDE.md(명령어·라우트 표), `.claude/skills/church-data/SKILL.md` 갱신 여부를 점검한다
- 판단 근거를 `docs/context-notes.md`에 날짜 항목으로 남긴다(로컬 문서)
- `docs/checklist.md`·`docs/ui-checklist.md`의 해당 체크박스를 갱신한다

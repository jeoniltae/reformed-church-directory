# 개혁주의 교회 디렉토리

국내 개혁주의 교회를 교회명·지역·교단으로 찾아보는 사이트다. 모바일에서 교회를 찾아 **탭 한 번으로 전화를 거는 것**을 핵심 동선으로 삼는다.

**→ [www.refchurch.kr](https://www.refchurch.kr)**

- 교회 검색 · 지역별 · 교단별 목록 · 전국 지도
- 교회 상세 — 주소 · 담임목사 · 전화 · 홈페이지 · 교단, 길찾기와 가까운 교회
- 교회 서재 — 한국 교회의 교단을 근거 자료와 함께 소개하는 글
- 정보 수정 · 등록 · 삭제 요청은 사이트의 [제보 화면](https://www.refchurch.kr/report)으로 받는다

비영리로 운영하며 광고가 없다. 교회를 평가하거나 순위를 매기지 않는다.

## 무엇을 담고 무엇을 담지 않나

교회 데이터는 [`data/churches.json`](data/churches.json) 하나에 들어 있다. 운영자가 손수 모은 목록에서 시작했고, 교단 명부를 통째로 긁어 오지 않았다.

| 담는다 | 담지 않는다 |
|---|---|
| 교회명 · 주소(도로명주소로 정규화) · 좌표 | 이메일 — 스팸 수집의 표적이 된다 |
| 담임목사 · 전화 · 홈페이지 | 교회 소개문 · 사진 · 로고 — 저작권이 걸린다 |
| 교단(배지)과 교단 묶음(필터) | 교인 수 — 소형 교회 중심 목록에서 서열로 읽힌다 |
| 장소 안내 — 상가·단지 안처럼 주소만으로 찾기 어려울 때 한 줄 | 예배시간 · 설립연도 — 아직 데이터가 없다(제보로 받는다) |

**여기 없는 교회가 없다는 뜻은 아니다.** 수록 범위는 좁은 개혁주의(예장 고신·합신·합동·백석·대신, 독립개혁교회, 해외 개혁교단 소속 등)이고, 그 안에서도 전부를 모으지 못했다.

## 기술 스택

- **Next.js 16** (App Router) · TypeScript · Tailwind CSS · shadcn/ui(Base UI)
- **DB가 없다.** 앱은 `data/churches.json`을 직접 읽고, 교회 상세 페이지는 빌드 때 전량 정적 생성한다
- 제보는 Server Action이 **GitHub Issues**로 등록한다 — 관리자 화면 대신 이슈가 검토 창구다
- 배포는 Vercel(`main` push 시 자동)
- 테스트는 Vitest로 유틸·스크립트 함수만 다룬다

## 로컬에서 실행

Node.js 24가 필요하다(스크립트가 `.ts`/`.mts`를 네이티브로 실행한다).

```bash
npm install
cp .env.example .env.local   # 값은 아래 표를 보고 채운다
npm run dev                  # http://localhost:3000
```

| 환경변수 | 쓰는 곳 | 없으면 |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | canonical · sitemap · OG 이미지 | 로컬은 `http://localhost:3000` |
| `GITHUB_TOKEN` · `GITHUB_REPO` | 제보 → GitHub Issues | 제보 제출만 실패한다 |
| `NEXT_PUBLIC_KAKAO_MAP_KEY` | 지도 | 지도가 안 뜬다. **키에 등록된 도메인에서만 동작**하므로 로컬 주소도 카카오 콘솔에 등록해야 한다 |
| `JUSO_SEARCH_KEY` · `JUSO_COORD_KEY` | 주소 정규화·좌표 스크립트 | 앱은 영향 없다. 교회를 새로 등록할 때만 필요하다 |

각 값의 자세한 설명은 [`.env.example`](.env.example)에 있다.

```bash
npm test         # Vitest
npm run lint     # ESLint
npm run build    # 프로덕션 빌드
npx next start   # 빌드 결과 확인 — 정적 HTML·프리페치는 여기서만 보인다
```

## 데이터 갱신

**`data/churches.json`은 산출물이라 손으로 고치지 않는다.** 사람이 손대는 입력 파일 몇 개를 스크립트가 합쳐서 다시 굽는다.

```bash
npm run church -- find <교회명>          # 대상 확인
npm run church -- add  --name= ...       # 등록 → data/additions.json
npm run church -- edit <교회명> ...      # 수정 → data/address-fixes.json
npm run church -- remove <교회명> --reason=  # 삭제 요청 → data/excluded.json
npm run import:source                    # 위 입력을 합쳐 data/churches.json 생성
```

각 명령은 끝에 다음에 돌릴 절차를 출력한다. `--dry-run`을 붙이면 파일을 쓰지 않는다. 주소가 바뀌면 `normalize:addresses` → `geocode:coords` → `import:source` 순서로 돌린다. 절차 전체는 [`.claude/skills/church-data/SKILL.md`](.claude/skills/church-data/SKILL.md)에 있다.

- 주민번호·이메일·카드번호 형식은 `npm run church`가 파일을 쓰기 직전에 막는다(`scripts/lib/sensitive.mts`). Claude Code로 작업하면 `data/` 쓰기도 같은 검사를 거친다(`.claude/settings.json` 훅)
- **삭제 요청은 `data/excluded.json`에 남긴다.** 지우기만 하면 다음 생성에서 되살아난다

## 디렉토리

```
src/app/        라우트 — 홈 · /churches · /churches/[id] · /region · /denomination · /map · /library · /report
src/features/   기능별 묶음 — churches(조회·검색·지도) · reports(제보) · library(교회 서재)
src/lib/        공용 유틸 · SEO(JSON-LD · sitemap · llms.txt)
scripts/        데이터 정비 배치 — 앱 런타임과 분리돼 있다
data/           앱이 읽는 교회 데이터와 그 입력 파일
content/        교회 서재의 원고 — 쓰고 공개하는 방법은 content/README.md
```

개발 결정의 배경과 지켜야 할 규칙은 [`CLAUDE.md`](CLAUDE.md)에 모아 두었다.

---

## 라이선스 — 코드와 데이터와 글이 다르다

| 대상 | 조건 |
|---|---|
| **소스 코드** | [MIT](LICENSE) |
| **`data/` 교회 데이터** | [CC BY-NC 4.0 + 추가 조건](data/LICENSE.md) — **MIT가 아니다** |
| **`content/` 교회 서재의 글** | [CC BY-NC 4.0](content/LICENSE.md), 인용한 원문은 제외 — **MIT가 아니다** |

**데이터를 코드와 같이 취급하지 않는 이유**는 그 안에 실재하는 교회와 목회자의
연락처가 들어 있기 때문이다. 개척교회·소형교회는 대표번호가 담임목사 개인
휴대폰인 경우가 흔하다.

데이터를 재배포한다면 **`data/LICENSE.md`의 5항(삭제 요청 승계)을 반드시 읽을 것.**
우리가 지운 교회는 사본에서도 지워져야 하며, 이는 라이선스 조건이기 이전에
개인정보보호법이 재배포자에게 독립적으로 요구하는 의무다.

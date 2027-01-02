// 개인정보 처리방침 — 로그인·DB가 없는 정적 사이트 기준. 공개에 따르는 의무의 일부

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NAV_BACK, PageTransition } from "@/components/shared/PageTransition";
import { SiteMark } from "@/components/shared/SiteMark";
import {
  ARTICLE_LICENSE_URL,
  CC_DEED_URL,
  CONTACT_EMAIL,
  DATA_LICENSE_URL,
  pageMetadata,
} from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "개인정보 처리방침",
  description:
    "이 사이트가 다루는 정보의 성격과 출처, 방문자로부터 수집하지 않는 것, 정보 수정·삭제를 요청하는 방법을 안내합니다.",
  path: "/privacy",
});

const SECTIONS = [
  {
    title: "1. 이 사이트가 다루는 정보",
    body: (
      <>
        <p>
          교회명·주소·교단·담임목사 성함·전화번호·홈페이지 등 교회 소개에
          해당하는 정보를 싣고 있습니다. 연락처는 대부분 교회의 대표번호이지만,
          개척교회·소형교회는 대표번호가 담임목사 개인 휴대폰인 경우가 있습니다.
        </p>
        <p className="mt-2">
          방문자가 아니라 <strong className="font-medium text-foreground">
            교회(정보주체)
          </strong>{" "}
          쪽 정보를 다룬다는 점에서 일반적인 회원제 서비스와 다릅니다.
        </p>
      </>
    ),
  },
  {
    title: "2. 수집 경위",
    body: (
      <p>
        직접 모은 교회 목록에서 시작해, 공개된 자료로 확인한 내용과 제보받은
        내용을 더해 정리했습니다. 교단 명부를 통째로 옮겨 오지 않았습니다. 주소는
        행정안전부 도로명주소 API로 표기를 표준화했고, 지도 표시를 위한
        좌표도 같은 경로로 얻었습니다. 교회 상세 페이지마다 수집 출처를
        밝힙니다.
      </p>
    ),
  },
  {
    title: "3. 방문자로부터는 수집하지 않는 것",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>로그인 기능이 없어 계정·비밀번호를 만들지 않습니다.</li>
        <li>
          <strong className="font-medium text-foreground">
            쿠키를 사용하지 않습니다.
          </strong>{" "}
          브라우저에 무엇을 저장하거나 방문자를 식별해 추적하지 않습니다.
        </li>
        <li>
          지도 화면의{" "}
          <strong className="font-medium text-foreground">
            내 위치 기능은 좌표를 저장하거나 저희에게 전송하지 않습니다.
          </strong>{" "}
          브라우저가 알려준 위치는 지도의 중심을 옮기는 데에만 쓰이고, 화면을
          벗어나면 사라집니다. 위치를 묻는 것은 그 버튼을 눌렀을 때뿐입니다.
          다만 지도가 옮겨 간 곳의 그림을 카카오에서 받아 오므로, 카카오는 어느
          지역의 지도를 보는지 알 수 있습니다.
        </li>
        <li>
          지도는{" "}
          <strong className="font-medium text-foreground">카카오맵</strong>을
          씁니다. 지도 화면이나 교회 상세 화면에서 지도가 열리면 브라우저가
          카카오 서버에 직접 접속하며, 이때 IP 주소 같은 접속 정보가 카카오에
          전달됩니다. 저희는 그 정보를 받지 않습니다.
        </li>
        <li>
          다만 어떤 화면이 얼마나 열렸는지, 그리고 화면이 얼마나 빨리 열렸는지
          알기 위해{" "}
          <strong className="font-medium text-foreground">
            방문 수·페이지뷰와 화면 로딩 속도를 익명으로 집계
          </strong>
          합니다(Vercel Web Analytics, Speed Insights). 둘 다 쿠키 없이 동작하며
          개인을 식별하는 정보는 저장하지 않습니다.
        </li>
        <li>
          <Link
            href="/report"
            transitionTypes={NAV_BACK}
            className="text-foreground underline underline-offset-2"
          >
            제보 폼
          </Link>
          도 이름·연락처·이메일을 받는 항목이 없습니다. 보내주신 내용은 그대로
          공개 저장소의 이슈가 되므로, 폼 자체가 개인적인 내용을 적지 말아
          달라고 안내합니다.
        </li>
      </ul>
    ),
  },
  {
    title: "4. 정보 수정·삭제를 요청하는 방법",
    body: (
      <>
        <p>
          본인 또는 소속 교회에 관한 정보가 사실과 다르거나 삭제를 원하시면{" "}
          <Link
            href="/report"
            transitionTypes={NAV_BACK}
            className="text-foreground underline underline-offset-2"
          >
            제보 폼
          </Link>
          의 &ldquo;삭제 요청&rdquo; 유형으로 알려주세요. 로그인이나 별도 인증
          없이 보낼 수 있습니다. 삭제가 확인되면 목록에서 제외하고, 이후
          자료를 다시 정리하더라도 같은 교회가 되살아나지 않도록 교회 이름과
          지역을 제외 목록에 등록해 관리합니다.
        </p>
        <p className="mt-2">
          <strong className="font-medium text-foreground">
            삭제해도 공개 저장소의 과거 변경 기록에는 남습니다.
          </strong>{" "}
          사이트와 현재 자료에서는 사라지지만, 이미 공개된 기록과 다른 사람이
          가져간 사본까지 저희가 모두 지울 수는 없습니다.
        </p>
      </>
    ),
  },
  {
    title: "5. 보유 및 처리 방식",
    body: (
      <p>
        접수함으로 GitHub Issues를 쓰고 있어, 제보 처리 이력은 공개 저장소에
        남습니다. 누구나 볼 수 있으니 개인정보는 적지 말아 주세요. 적힌 것을
        발견하면 지웁니다. 반영은 자료를 관리하는 커밋으로 이루어지며 별도의 보유
        기간을 두지 않고 확인 즉시 처리합니다.
      </p>
    ),
  },
  {
    title: "6. 이 사이트의 정보를 인용·재사용하려면",
    body: (
      <>
        <p>
          교회 데이터와 교회 서재의 글은 공개 저장소에 있고 이용 조건이 정해져
          있습니다. 출처를 밝히고 비영리 목적으로 쓰는 경우에 한해 자유롭게
          이용할 수 있습니다.
        </p>
        <p className="mt-2">
          <strong className="font-medium text-foreground">
            다만 교회 데이터의 삭제 요청은 복제본에도 따라가야 합니다.
          </strong>{" "}
          저희가 지운 교회는 가져가신 사본에서도 지워야 합니다. 이는 이용 조건이기
          이전에 개인정보보호법이 재배포자에게 직접 요구하는 의무이며, 저희가
          허락했다는 사실이 면책 사유가 되지 않습니다.
        </p>
        {/*
          **배지를 여기 둔다 (2026-09-19).** 푸터가 아니라 이 자리인 이유는
          **범위를 문장으로 함께 말할 수 있어서**다 — 배지만 두면 "이 사이트 전부"로
          읽히는데, 실제로는 `source`가 `자체 수집`인 데이터와 교회 서재의 글에만
          적용되고 코드는 MIT다. 전 화면 푸터에는 글자로만 적는다(`DataNotice` 주석 참고).

          ⚠️ **CC 공식 버튼을 `public/`에 두고 로컬 경로로 쓴다.**
          `licensebuttons.net`에서 불러오면 **모든 방문자의 IP가 제3자에게 남는다** —
          바로 이 문서가 "방문자로부터 아무것도 수집하지 않는다"고 말하는 사이트에서
          스스로 만드는 예외가 된다. 마크는 상표라 직접 그리지 않고 원본을 쓴다.

          **`unoptimized`다.** Next의 이미지 최적화는 SVG를 그대로 통과시키지 않고
          (`dangerouslyAllowSVG` 설정이 필요하다), 이 파일은 15KB짜리 정적 마크라
          최적화할 것도 없다. 설정을 건드리지 않고 원본을 그대로 내보낸다.
        */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <a
            href={CC_DEED_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Image
              src="/cc-by-nc.svg"
              alt="크리에이티브 커먼즈 저작자표시-비영리 4.0"
              width={120}
              height={42}
              unoptimized
            />
          </a>
          {/*
            배지 옆에 반드시 범위를 적는다 — 배지 혼자서는 "무엇에 적용되는지"를
            말하지 못한다. 이 한 줄이 없으면 코드(MIT)까지 덮는 것으로 읽힌다.
          */}
          <p className="min-w-0 flex-1 text-t2">
            교회 데이터와 교회 서재의 글에 적용됩니다. 소스 코드는 MIT이며,
            제3자에게서 받은 자료와 글에 인용한 원문에는 이 조건을 적용할 수
            없습니다.
          </p>
        </div>

        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {/*
            저장소 밖으로 나가는 링크다. 내부 이동이 아니므로 화면 전환을 걸지 않는다.
            ⚠️ `rel="license"`는 **위 배지가 아니라 여기**에 단다 — 이 사이트의 정본은
            추가 조건이 붙은 우리 문서이고, 배지가 가리키는 CC 원문이 아니다.
          */}
          <a
            href={DATA_LICENSE_URL}
            target="_blank"
            rel="license noopener noreferrer"
            className="text-foreground underline underline-offset-2"
          >
            교회 데이터 이용 조건 보기
          </a>
          <a
            href={ARTICLE_LICENSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline underline-offset-2"
          >
            교회 서재 글 이용 조건 보기
          </a>
        </p>
      </>
    ),
  },
  {
    title: "7. 문의",
    body: (
      <>
        <p>
          이 방침이나 실린 정보에 대해 궁금한 점이 있으면{" "}
          <Link
            href="/report"
            transitionTypes={NAV_BACK}
            className="text-foreground underline underline-offset-2"
          >
            제보 폼
          </Link>
          의 &ldquo;기타&rdquo; 유형으로 남겨 주세요.
        </p>
        <p className="mt-2">
          {/*
            제보 폼을 먼저 안내하는 것은 의도다 — 그쪽은 접수 번호가 남고 처리 이력을
            공개적으로 확인할 수 있다. 메일은 공개하기 곤란한 내용을 위한 창구다.
          */}
          공개된 곳에 남기기 어려운 내용이라면{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="text-foreground underline underline-offset-2"
          >
            {CONTACT_EMAIL}
          </a>
          로 보내주셔도 됩니다. 보내신 분의 메일 주소와 내용은 답변하고 요청을
          처리하는 데에만 씁니다.
        </p>
      </>
    ),
  },
] as const;

export default function PrivacyPage() {
  return (
    <PageTransition>
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-8 pb-8">
        {/* 되돌아가기 줄이 없는 화면이라 제목 위에 한 줄로 둔다 */}
        <SiteMark className="mb-3" />
        <h1 className="text-t8 font-bold text-foreground">
          개인정보 처리방침
        </h1>
        <p className="mt-1 text-t4 text-muted-foreground">시행일 2026-09-03 · 최종 수정 2027-01-02</p>

        <div className="mt-6 flex flex-col gap-6">
          {SECTIONS.map(({ title, body }) => (
            <section key={title}>
              <h2 className="text-t6 font-semibold text-foreground">
                {title}
              </h2>
              <div className="mt-2 text-t4 leading-relaxed text-muted-foreground">
                {body}
              </div>
            </section>
          ))}
        </div>

        <Link
          href="/report"
          transitionTypes={NAV_BACK}
          className="mt-8 inline-block rounded-lg text-t4 text-muted-foreground underline underline-offset-2 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          제보 폼으로 이동
        </Link>
      </main>
    </PageTransition>
  );
}

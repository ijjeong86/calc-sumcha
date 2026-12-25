# 숨차의 경제노트 (calc-sumcha.com) 작업 안내

정적 사이트. `site/`만 GitHub Pages로 배포돼요. `main`에 push하면 `.github/workflows/update-rates.yml`이 금리·환율·사진을 받고 `scripts/build-posts.mjs`로 글 페이지를 만들어 배포해요. 매일 06:17(KST)에도 실행돼서 날짜가 된 예약 글이 공개돼요.

사용자 답변·글은 항상 한국어로 써요.

## 새 정보 글 쓰는 법 (posts/YYYY-MM-DD-slug.md)

맨 위 정보 칸 형식은 기존 글을 그대로 따라요.

- `title`: 검색 키워드를 앞에, 뒤쪽은 답을 숨기는 질문·숫자형 훅
- `description`, `category`(세금·연금 / 월급·직장 / 대출·부동산 / 예적금·투자 / 지원금·혜택 / 할인·쿠폰 / 경제 이슈 중 하나), `date`(미래 날짜면 그날 자동 공개), `slug`
- `image: "/img/posts/<slug>.jpg"`, `thumb: "첫 줄|둘째 줄"`, `icon:` (그림 썸네일 대비용)
- `photo:` Higgsfield로 만든 사진 주소 (아래 참고)
- `lead`, `summary`(3줄 요약 3개), `calc`(관련 계산기 url·label), `faq`, `sources`(공식 자료 링크)

글은 계산기형(계산기로 이어지는 글)과 정보형(신청 방법·조건·제도 해설, calc 생략, 관련 글 링크)을 반반 섞어요. 지원금·혜택은 사용자 블로그가 지금 다루지 않아서 이 사이트가 맡아요.

본문은 `##` 소제목 4~6개, 표를 적극 사용. 숫자 예시는 계산해서 검증하고, 확정 안 된 제도는 "정부안·국회 통과 후 확정"이라고 적어요.

## 할인·쿠폰 글 (/posts/deals/)

쇼핑몰·여행·카드 할인 정리 글이에요. 맨 위에 `group:`(오늘의 할인 / 해외직구 / 여행 / 패션·뷰티 / 구독 서비스 / 카드 혜택)을 넣으면 분류 페이지에서 묶음별로 보여요.
- 확인 안 된 할인코드는 쓰지 않아요. 행사 일정·카드사 이벤트처럼 공식 자료로 확인한 것만 적고, 미발표 일정은 "공식 발표 전"이라고 적어요.
- 카드 혜택 계산기(`/cards.html`)의 카드 데이터는 페이지 안 `CARDS` 목록에 있어요(카드마다 계산 함수·표·공식 페이지 주소). 숫자는 카드사 공식 상품 페이지에서 확인한 것만 넣고, 바꾸면 기준일 문구(본문·footer·표의 확인일)와 `scripts/calc-guides.py`의 G['cards'] 예시도 같이 고쳐요. 시즌제 혜택(토스뱅크 스위치 캐시백 시즌6 ~2027.1.20 등)은 끝나면 갱신해요. 삼성·우리·롯데·케이뱅크는 공식 페이지를 읽지 못해 아직 빠져 있어요.
- 구독 서비스 글은 `/subscription.html`(구독료 계산기)로 이어요. 요금이 바뀌면 계산기의 SVC 요금표와 `scripts/calc-guides.py` 표도 같이 고쳐요.
- 해외직구 글은 면세 한도(150달러·미국 특송 200달러)와 `/customs.html` 계산기로 이어요.
- 카드 글은 제휴(발급) 링크 없이 정보만 써요. 제휴 링크(알리·테무 어필리에이트 등)를 넣으면 글 아래에 수수료 안내 문구를 함께 넣어요.
- 행사가 바뀌면 새 글을 쓰지 않고 **같은 파일을 고쳐요** (주소를 지켜야 검색 순위가 쌓여요).

### 할인·쿠폰 글 정기 갱신

- 글 맨 위 `refresh:`가 확인 주기예요: `daily`(매일) / `weekly`(7일) / `biweekly`(14일) / `monthly`(달이 바뀌면) / `quarterly`(90일). 행사가 몰리는 시기엔 주기를 바꿔도 돼요.
- `node scripts/deals-due.mjs`로 확인할 때가 된 글을 봐요.
- 고칠 때: ① 끝난 행사는 `deals:`에서 빼고, 공식 페이지(쇼핑몰·카드사·보도자료)에서 확인한 새 행사만 넣어요 (name·period·url·note, 제휴 링크면 `sponsored: "true"`). ② 본문·요약의 날짜·숫자도 맞춰요. ③ `updated:`를 오늘로 바꾸고 `log:` 맨 위에 "YYYY-MM-DD: 바뀐 내용"을 한 줄 추가해요.
- 제목 앞 `[YYYY년 M월]`(daily 글은 `[M월 D일]`)은 `updated:` 날짜로 자동으로 붙어요. 제목에 연도를 따로 쓰지 않아요.
- `posts/2026-11-24-today-food-cafe-deals.md`(오늘의 먹거리·카페 할인)는 매일 고쳐요: 버거·치킨·피자·카페·편의점·배달앱의 진행 중 행사를 브랜드 공식 공지·보도자료로 확인해 `deals:`를 바꿔요. 기사 연도가 불분명하면 넣지 않아요.

## 카드 모음 (/cards/)

신용카드·체크카드 정리 글은 `cards/<slug>.json` 파일 하나가 카드 한 장이에요. `node scripts/build-posts.mjs`가 이 파일들로 카드 글(`/cards/<slug>.html`), 신용·체크 모음(`/cards/credit/`, `/cards/check/`), 카드사별 목록(`/cards/<종류>/<카드사>/`), 사이트맵, 상단 메뉴의 신용카드·체크카드 드롭다운(`<!--CARDNAV-->`)을 자동으로 만들어요.
- 형식은 기존 파일을 그대로 따라요: slug, name, alias, issuer, ikey(shinhan·kb·samsung·hyundai·lotte·woori·hana·nh·bc·ibk·toss·kakao·kbank·post), type(credit/check), hook(썸네일 한 줄), title(검색 키워드 앞 + 질문·숫자 훅, "혜택·전월실적·피킹률·장단점"), description, lead, summary 3개, fee, min, info, benefits, tiers, picking(rows·spend·benefit·rate·fee_m·net·net_rate), picknote, pros, cons, fit, faq, sources, date, checked.
- 숫자는 카드사 공식 상품 페이지(또는 공식 보도자료)에서 확인한 것만 써요. 비교 사이트(카드고릴라·뱅크샐러드 등)는 후보를 고를 때만 참고해요. 피킹률 예시는 공식 한도를 적용해 node/python으로 계산해 검증해요.
- 카드 이미지: 카드사 공식 상품 페이지의 카드 이미지 주소(신한은 og:image, KB국민은 본문 `img1.kbcard.com/.../<코드>_img.png`, 하나는 `card_img/<번호>.gif`)를 카드 파일 `plate`에 넣으면 그 이미지를 카드사 서버에서 그대로 불러와 보여 주고 "카드 이미지: ○○카드 공식 홈페이지"라고 표시해요(파일로 복사해 올리지 않아요). 이미지를 직접 그리거나 비교 사이트 이미지를 쓰지 않아요. `plate`가 없거나 불러오지 못하면 빌드가 그린 카드 모양 그림이 대신 보여요. 같은 카드사 안에서도 카드마다 색(카드사별 색 묶음 `PAL`)과 무늬(6가지)가 자동으로 달라지고, 바꾸고 싶으면 카드 파일에 `"theme": {"c1":"#..","c2":"#..","ink":"#fff","pattern":0~5}`를 넣어요. 발급(제휴) 링크는 넣지 않아요.
- 혜택이 바뀌면 같은 파일을 고치고 `updated`·`checked`를 오늘로 바꿔요(주소 유지). 카드 혜택 계산기(`/cards.html`)에 들어간 카드라면 `CARDS` 목록도 같이 고쳐요.

## 대표 사진 (필수)

글마다 Higgsfield `gpt_image_2_6`, 정사각(1:1) 사진 1장을 만들어 `photo:`에 결과 주소를 넣어요 (약 0.25크레딧).
프롬프트 형식: "Editorial lifestyle photograph for a Korean personal finance article about <주제>. <주제에 맞는 소품·장면>, soft natural light, <분류 색> tones, clean minimal composition, no readable text, no logos, no faces. Realistic magazine photo."
분류 색: 세금·연금 green, 월급·직장 blue, 대출·부동산 warm orange/beige, 예적금·투자 purple, 지원금·혜택 pink/cream, 할인·쿠폰 warm amber/cream, 경제 이슈 teal.
그림 썸네일도 같이 만들어 둬요: `python3 scripts/thumbs.py` (사진을 못 받을 때 대신 쓰여요).

## 그 밖에

- 키워드·주제 선정: 네이버 검색광고 API(`keywords.yml`)는 약관상 광고 관리용이라 2026-12-22에 멈췄어요(워크플로 비활성화, 결과 파일 삭제). 다시 켜거나 조회 결과를 저장소에 올리지 않아요. 주제는 정부·공공기관 보도자료와 공고(신청·마감 일정), 네이버 데이터랩 검색어 트렌드(datalab.naver.com, 후보끼리 추세 비교), 구글 트렌드, 구글 서치콘솔 실제 유입 검색어(접근 가능할 때)로 정해요. 정확한 월간 검색량 숫자는 쓰지 않아요.

- `site/rss.xml`은 빌드 때 자동으로 만들어져요(최근 50편). 배포가 끝나면 `scripts/indexnow.mjs`가 오늘·어제 공개/수정된 글과 바뀐 페이지를 네이버·IndexNow에 알려요. 키 파일은 `site/84b4abd893cffab331c87a26f8de5b5d.txt`라 지우면 안 돼요.

- 계산기 아래 설명(계산 기준·예시·FAQ·관련 글)은 `scripts/calc-guides.py`에서 고치고 `python3 scripts/calc-guides.py`로 다시 넣어요. 계산기 상수(세율·요율·상한액)를 바꾸면 여기 숫자도 같이 고쳐요.
- 연말정산 계산기 PDF 불러오기(`site/yearend-pdf.js`)는 사이트에 직접 올린 pdf.js(`site/vendor/pdfjs-4.10.38/`)를 쓰고 `isEvalSupported: false`로 열어요(CVE-2024-4367). pdf.js를 바꿀 때는 4.2.67 이상만 쓰고 이 옵션을 지우지 않아요.
- 애드센스 코드(pub-2286127340189249, 애드몹에서 업그레이드한 통합 계정 — 사주노트와 같은 계정)와 `site/ads.txt`가 있어요. 새 페이지를 만들면 `<head>`에 같은 코드를 넣어요. 예전 계정 pub-6702302972903144는 쓰지 않아요(2026-12-25 교체).

- 메뉴는 `site/*.html`의 topnav를 같이 고쳐야 해요 (글 페이지는 `site/car.html`의 메뉴를 복사해 만들어요).
- 돈 달력(`/money-calendar.html`) 일정은 `site/money-calendar.js`의 MC 목록에서 고쳐요. 새 신청·마감 일정을 글로 쓰면 여기에도 넣고, `tbd: 1`(발표 전) 일정은 공식 발표가 나오면 start·end를 넣어요. 해가 바뀌기 전(11월쯤) 다음 해 일정을 추가해요. 파일을 고치면 html의 `money-calendar.js?v=` 값을 올려요.
- 시즌 바로가기는 `scripts/season.mjs`의 SEASONS에서 바꿔요.
- 금리 API 키(`FSS_API_KEY`), 환율 키(`KOREAEXIM_API_KEY`, 선택)는 GitHub Secrets에만 있어요. 파일에 쓰지 않아요.
- 디자인을 바꾸면 `style.css?v=` 값을 올려 캐시를 갱신해요. 글꼴은 SUIT(본문·제목·숫자 모두)예요.
- 방문자 그래프(site/visitors.js)는 사주노트 서버 `https://saju-note.co.kr/api/account?action=visit&site=calc` (Upstash Redis)에서 숫자를 받아요. 안 되면 예전 무료 카운터(abacus)로 넘어가요.

// 돈 달력 데이터 — /money-calendar.html 과 홈 '이번 달 놓치면 안 되는 돈' 칸이 같이 써요.
// 날짜는 법정 기한 기준이에요. 기한이 토·일·공휴일이면 다음 평일로 미뤄 적었어요.
// kind: "start" = 마감이 아니라 열리는 날(예: 간소화 자료 열림). 달력 추가 때 [마감]·3일 전 알림을 붙이지 않아요.
// 날짜가 아직 발표되지 않은 일정은 tbd: 1 (달만 적고 "발표 전"으로 보여 줘요). 공식 발표가 나오면 start·end를 넣고 tbd를 지워요.
// who: all 누구나 · work 직장인 · biz 자영업·프리랜서 · car 차 있음 · home 집 있음 · kid 자녀 있음 · low 장려금(소득 적음) · student 대학생
window.MC_TAGS = [["work", "직장인"], ["biz", "자영업·프리랜서"], ["car", "차 있음"], ["home", "집 있음"], ["kid", "자녀 있음"], ["low", "장려금 대상"], ["student", "대학생"]];
window.MC = [
  { id: "eitc-late-2026", start: "2026-06-01", end: "2026-12-01", title: "근로·자녀장려금 기한 후 신청 마감", who: ["low", "kid"], desc: "2025년 소득분을 놓쳤다면 마지막 기회예요. 산정액의 95%를 받아요.", links: [["신청 방법", "/posts/earned-income-credit-late-application.html"], ["홈택스", "https://www.hometax.go.kr"]] },
  { id: "jongbu-2026", start: "2026-12-01", end: "2026-12-15", title: "종합부동산세 납부", who: ["home"], desc: "넘기면 가산세 3%가 바로 붙어요. 250만원 넘으면 나눠 낼 수 있어요.", links: [["납부·분납 정리", "/posts/comprehensive-property-tax-payment-2026.html"], ["홈택스", "https://www.hometax.go.kr"]] },
  { id: "ye-preview-2026", start: "2026-10-28", end: "2026-12-18", title: "연말정산 미리보기", who: ["work"], desc: "12월 지출 계획을 세울 마지막 기회예요. 카드·연금저축을 얼마나 더 쓸지 정해요.", links: [["사용법", "/posts/year-end-tax-preview-2026.html"], ["연말정산 계산기", "/yearend.html"]] },
  { id: "cartax-2-2026", start: "2026-12-16", end: "2026-12-31", title: "자동차세 2기분 납부", who: ["car"], desc: "1월에 연납했다면 고지서가 안 나와요.", links: [["위택스", "https://www.wetax.go.kr"], ["연납 할인 정리", "/posts/car-tax-annual-payment-2027.html"]] },
  { id: "pension-2026", start: "2026-01-01", end: "2026-12-31", title: "연금저축·IRP 올해 납입 마감", who: ["work", "biz"], desc: "12월 31일까지 넣은 돈만 올해 세액공제(최대 900만원의 13.2~16.5%)에 들어가요.", links: [["세액공제 계산", "/posts/pension-savings-irp-tax-credit.html"]] },
  { id: "marriage-credit-2026", start: "2026-01-01", end: "2026-12-31", title: "혼인세액공제 마지막 혼인신고일", who: ["work", "biz"], desc: "2026년 12월 31일까지 혼인신고한 사람은 2027년 1~2월 연말정산에서 1인당 50만원(생애 1회) 소득세를 줄여요. 2027년 신고분부터는 혼인지원금(1인 50만원)으로 바뀌었어요.", links: [["연말정산에서 받는 법", "/posts/marriage-tax-credit-2026-last-year.html"], ["혼인지원금 신청", "/posts/marriage-grant-1-million-2027.html"]] },
  { id: "checkup-2026", start: "2026-01-01", end: "2026-12-31", title: "직장인 건강검진 마감", who: ["work"], desc: "2026년은 짝수년도 출생자 대상이에요. 안 받으면 과태료가 나올 수 있어요.", links: [["대상·과태료", "/posts/employee-health-checkup-deadline-2026.html"]] },
  { id: "kosaf-2027-1", start: "2026-11-24", end: "2027-01-07", title: "국가장학금 2027년 1학기 1차 신청 마감 (18시)", who: ["student"], desc: "재학생은 1차에 신청해야 해요. 지방 국립대 30개교 신입생은 이 기간에 '추가지원금 약정'에도 동의해야 등록금 전액을 받아요.", links: [["신청·약정 정리", "/posts/national-scholarship-2027-first-application.html"], ["한국장학재단", "https://www.kosaf.go.kr"]] },
  { id: "kosaf-2027-1-docs", start: "2026-11-24", end: "2027-01-14", title: "국가장학금 서류제출·가구원 동의 마감 (18시)", who: ["student"], desc: "부모(기혼이면 배우자)의 정보 제공 동의와 서류제출이 끝나야 소득 구간 심사가 시작돼요. 놓치면 지원을 못 받거나 '마' 구간으로 봐요.", links: [["가구원 동의 방법", "/posts/national-scholarship-2027-first-application.html"], ["한국장학재단", "https://www.kosaf.go.kr"]] },

  { id: "senior-jobs-2027", start: "2026-11-27", end: "2026-12-24", title: "노인일자리 2027년 참여자 집중 모집 마감", who: ["all"], desc: "공익활동(65세 이상 기초연금 수급자)·역량활용·공동체사업단 참여자를 뽑아요. 지자체·수행기관마다 마감이 더 빠를 수 있어요. 결과는 12월 중순~1월 초 개별 통보.", links: [["유형별 자격·활동비", "/posts/senior-jobs-2027-application.html"], ["노인일자리 여기", "https://www.seniorro.or.kr"]] },
  { id: "food-voucher-2027", kind: "start", start: "2026-12-21", end: "2026-12-21", title: "농식품바우처 2027년분 신청 시작", who: ["low", "kid"], desc: "생계급여 수급 가구 중 임산부·영유아·아동·34세 이하 청년이 있으면 신청해요. 1인 월 5만원, 4인 월 12만 5천원이고 신청은 2027년 12월 10일까지 받지만 늦게 신청하면 받는 달 수가 줄어요. 올해 이용 가구는 자격이 유지되면 자동 연장돼요.", links: [["대상·금액 정리", "/posts/food-voucher-application-2027.html"], ["농식품바우처 누리집", "https://www.foodvoucher.go.kr"]] },
  { id: "vat-2026-2", start: "2027-01-01", end: "2027-01-25", title: "부가세 확정신고 (2026년 2기)", who: ["biz"], desc: "일반과세자는 2026년 7~12월분, 간이과세자는 2026년 1년분을 신고해요.", links: [["계산 방법", "/posts/vat-filing-january-2027.html"], ["카드 매출 1.3% 공제", "/posts/card-sales-vat-credit-extension-2027.html"], ["부가세 계산기", "/vat.html"], ["홈택스", "https://www.hometax.go.kr"]] },
  { id: "freelancer-wh-2-2-2027", kind: "start", start: "2027-01-01", end: "2027-01-01", title: "프리랜서 원천징수 2.2% 적용 시작", who: ["biz"], desc: "2027년 1월 1일 이후 지급받는 인적용역 사업소득부터 3.3% 대신 2.2%를 떼요. 일한 날이 아니라 지급일 기준이에요.", links: [["2.2% 계산 정리", "/posts/freelancer-withholding-2-2-percent-2027.html"], ["3.3% 계산기", "/freelance.html"]] },
  { id: "ktb-individual-2027-01", start: "2027-01-11", end: "2027-01-15", title: "개인투자용 국채 1월 청약·중도환매 신청 (16시)", who: ["all"], desc: "3·5·10·20년물 총 2,800억원 청약(10년물 가산금리 1.0%p)과 2024년 6월~2025년 11월 발행분 중도환매(한도 1조 4,666억원, 환매일 1월 20일)를 같은 기간에 받아요. 전용계좌는 미래에셋증권이에요.", links: [["금리·만기 수령액", "/posts/individual-government-bond-december-2026.html"], ["복리 계산기", "/compound.html"]] },
  { id: "ye-simplified-2026", kind: "start", start: "2027-01-15", end: "2027-01-15", title: "연말정산 간소화 자료 열림 (2026년 귀속)", who: ["work"], desc: "해마다 1월 15일 홈택스에 간소화 자료가 열려요. 회사에 내는 마감일은 회사마다 달라서 공통 마감이 없어요. 사내 공지로 꼭 확인하세요.", links: [["환급 늘리는 법", "/posts/year-end-tax-refund-tips-2026.html"], ["암환자 장애인공제", "/posts/cancer-patient-disability-deduction.html"], ["한부모·부녀자 공제", "/posts/single-parent-women-deduction-year-end.html"], ["연말정산 계산기", "/yearend.html"], ["추가납부 분납", "/posts/year-end-tax-additional-payment-installment.html"], ["환급금 언제 들어오나", "/posts/year-end-tax-refund-payment-date.html"]] },
  { id: "ye-bulk-consent-2026", start: "2027-01-19", end: "2027-01-19", title: "연말정산 자료 일괄제공 동의 마감 (회사가 신청한 경우)", who: ["work"], desc: "회사가 일괄제공 서비스를 신청했다면(1월 14일까지 명단 등록) 근로자와 부양가족은 1월 19일까지 홈택스·손택스에서 동의해요. 동의하면 1월 20~22일 회사로 간소화 자료가 바로 넘어가요. 회사가 신청하지 않았다면 해당 없어요.", links: [["국세청 안내", "https://d.nts.go.kr/nts/na/ntt/selectNttInfo.do?mi=2201&nttSn=1356610"], ["연말정산 계산기", "/yearend.html"]] },
  { id: "cartax-annual-1", start: "2027-01-16", end: "2027-02-01", title: "자동차세 연납 신청 (할인 가장 큼)", who: ["car"], desc: "1년치를 1월에 한 번에 내면 가장 많이 깎아 줘요. 1월 31일이 일요일이라 2월 1일까지예요.", links: [["연납 할인 계산", "/posts/car-tax-annual-payment-2027.html"], ["위택스", "https://www.wetax.go.kr"]] },
  { id: "license-tax-2027", start: "2027-01-16", end: "2027-02-01", title: "등록면허세(면허분) 납부", who: ["biz"], desc: "영업 허가·신고 면허를 가진 사업자가 1년에 한 번 내요.", links: [["위택스", "https://www.wetax.go.kr"]] },
  { id: "new-start-fund-2027", start: "2027-01-01", end: "2027-12-31", title: "새출발기금 신청 마감 (2027년분)", who: ["biz"], desc: "2020년 4월~2026년 6월에 사업한 소상공인의 사업 대출을 조정해요. 2027년 1월부터 6개월 이상 영업 요건이 붙고, 3개월 이상 연체한 부실차주는 순부채 60~80%(저소득 최대 90%) 원금 감면을 받을 수 있어요.", links: [["조건·감면 계산", "/posts/new-start-fund-application-2027.html"], ["금융위원회 안내", "https://www.fsc.go.kr/po010101/85314"]] },
  { id: "eitc-half-2026-2", start: "2027-03-02", end: "2027-03-15", title: "근로장려금 반기 신청 (2026년 하반기분)", who: ["low"], desc: "근로소득만 있는 사람은 반기 신청으로 더 빨리 받을 수 있어요.", links: [["소득·재산 조건", "/posts/earned-income-tax-credit-2027.html"], ["홈택스", "https://www.hometax.go.kr"]] },
  { id: "cartax-annual-3", start: "2027-03-16", end: "2027-03-31", title: "자동차세 연납 신청 (3월)", who: ["car"], desc: "1월에 못 했다면 3월에도 남은 기간분을 연납할 수 있어요. 할인은 1월보다 작아요.", links: [["연납 할인 계산", "/posts/car-tax-annual-payment-2027.html"]] },
  { id: "health-settle-2027", start: "2027-04-01", end: "2027-04-30", title: "건강보험료 연말정산", who: ["work"], desc: "작년 월급이 오른 만큼 4월분 보험료에 더 붙어요. 월급이 갑자기 줄어 보이는 이유예요.", links: [["2027 월급 공제", "/posts/2027-payroll-deductions.html"], ["연봉 실수령액 계산기", "/salary.html"]] },
  { id: "income-tax-2027", start: "2027-05-01", end: "2027-05-31", title: "종합소득세 신고 (2026년 소득)", who: ["biz", "work"], desc: "사업·프리랜서 소득이 있거나, 직장인이 부업·임대 소득이 있으면 신고해요.", links: [["홈택스", "https://www.hometax.go.kr"]] },
  { id: "eitc-2027", start: "2027-05-01", end: "2027-05-31", title: "근로·자녀장려금 정기 신청", who: ["low", "kid"], desc: "2026년 소득으로 심사해요. 단독 2,200만원·홑벌이 3,200만원·맞벌이 4,400만원 미만이 대상이에요.", links: [["근로장려금", "/posts/earned-income-tax-credit-2027.html"], ["자녀장려금", "/posts/child-tax-credit-2027.html"]] },
  { id: "rural-basic-income-2027", kind: "start", tbd: 1, month: "2027-01", title: "농어촌 기본소득 신규 19개 군 신청 시작", who: ["all"], desc: "담양·고흥·영광·함평·괴산·봉화 등 새로 뽑힌 19개 군 주민(주민등록 30일 이상)이 신청해요. 1인 월 15만원(군에 따라 16만~20만원) 지역사랑상품권. 정확한 날짜는 군별 공고 전이에요.", links: [["대상 지역·금액", "/posts/rural-basic-income-application-2027.html"]] },
  { id: "youth-livelihood-separate-2027", kind: "start", tbd: 1, month: "2027-01", title: "부모와 따로 사는 수급 청년 생계급여 직접 지급 시작", who: ["low"], desc: "생계급여 수급 가구의 20대 미혼 자녀가 부모와 따로 살면 본인 몫을 직접 받아요(정부 발표). 신청 방법·정확한 날짜는 공식 지침 발표 전이에요.", links: [["금액 계산·준비할 것", "/posts/youth-livelihood-benefit-separate-payment-2027.html"]] },
  { id: "kosaf-2027-2", tbd: 1, month: "2027-05", title: "국가장학금 2027년 2학기 1차 신청", who: ["student"], desc: "보통 5~6월에 열려요. 일정은 한국장학재단 발표 전이에요.", links: [["한국장학재단", "https://www.kosaf.go.kr"]] },
  { id: "jongbu-installment-2027", start: "2027-06-01", end: "2027-06-15", title: "종부세 분납분 납부", who: ["home"], desc: "작년 12월에 종부세를 나눠 내기로 했다면 남은 금액을 내요.", links: [["분납 정리", "/posts/comprehensive-property-tax-payment-2026.html"]] },
  { id: "cartax-1-2027", start: "2027-06-16", end: "2027-06-30", title: "자동차세 1기분 납부", who: ["car"], desc: "연납했다면 고지서가 안 나와요.", links: [["위택스", "https://www.wetax.go.kr"]] },
  { id: "marriage-grant-2027", kind: "start", tbd: 1, month: "2027-07", title: "혼인지원금 신청 시작 (2027년 혼인신고 부부)", who: ["all"], desc: "2027년 1월 1일 이후 혼인신고한 부부에게 1인 50만원(부부 100만원). 하반기 시작(인구전략위원회 7월 예정)으로 정확한 날짜는 발표 전이에요. 정부24·행정복지센터에서 신청.", links: [["대상·신청 방법", "/posts/marriage-grant-1-million-2027.html"]] },
  { id: "vat-2027-1", start: "2027-07-01", end: "2027-07-26", title: "부가세 확정신고 (2027년 1기)", who: ["biz"], desc: "일반과세자의 1~6월분이에요. 7월 25일이 일요일이라 26일까지예요.", links: [["카드 매출 1.3% 공제", "/posts/card-sales-vat-credit-extension-2027.html"], ["부가세 계산기", "/vat.html"], ["홈택스", "https://www.hometax.go.kr"]] },
  { id: "property-1-2027", start: "2027-07-16", end: "2027-08-02", title: "재산세 1기분 (주택 절반·건물)", who: ["home"], desc: "주택분 재산세의 절반과 건물분을 내요. 7월 31일이 토요일이라 8월 2일까지예요.", links: [["위택스", "https://www.wetax.go.kr"]] },
  { id: "resident-tax-2027", start: "2027-08-16", end: "2027-08-31", title: "주민세(개인분) 납부", who: ["all"], desc: "세대주에게 1년에 한 번 나와요. 시·군마다 다르고 1만원 이하예요.", links: [["위택스", "https://www.wetax.go.kr"]] },
  { id: "eitc-half-2027-1", start: "2027-09-01", end: "2027-09-17", title: "근로장려금 반기 신청 (2027년 상반기분)", who: ["low"], desc: "9월 15일이 추석이라 마감이 17일로 미뤄져요. 국세청 안내로 최종 확인하세요.", links: [["소득·재산 조건", "/posts/earned-income-tax-credit-2027.html"]] },
  { id: "property-2-2027", start: "2027-09-16", end: "2027-09-30", title: "재산세 2기분 (주택 절반·토지)", who: ["home"], desc: "주택분 나머지 절반과 토지분을 내요.", links: [["위택스", "https://www.wetax.go.kr"]] },
  { id: "ye-preview-2027", tbd: 1, month: "2027-10", title: "연말정산 미리보기 (2027년 귀속)", who: ["work"], desc: "해마다 10월 말쯤 홈택스에 열려요. 일정은 국세청 발표 전이에요.", links: [["연말정산 계산기", "/yearend.html"]] },
  { id: "jongbu-2027", start: "2027-12-01", end: "2027-12-15", title: "종합부동산세 납부", who: ["home"], desc: "넘기면 가산세 3%가 바로 붙어요.", links: [["홈택스", "https://www.hometax.go.kr"]] },
  { id: "cartax-2-2027", start: "2027-12-16", end: "2027-12-31", title: "자동차세 2기분 납부", who: ["car"], desc: "1월에 연납했다면 고지서가 안 나와요.", links: [["위택스", "https://www.wetax.go.kr"]] },
  { id: "pension-2027", start: "2027-01-01", end: "2027-12-31", title: "연금저축·IRP 올해 납입 마감", who: ["work", "biz"], desc: "12월 31일까지 넣은 돈만 올해 세액공제에 들어가요.", links: [["세액공제 계산", "/posts/pension-savings-irp-tax-credit.html"]] },
  { id: "checkup-2027", start: "2027-01-01", end: "2027-12-31", title: "직장인 건강검진 마감", who: ["work"], desc: "2027년은 홀수년도 출생자 대상이에요.", links: [["건강검진 정리", "/posts/employee-health-checkup-deadline-2026.html"]] },
  { id: "std-house-price-opinion-2027", start: "2026-12-16", end: "2027-01-04", title: "표준단독주택 공시가격 의견제출 마감 (2027년)", who: ["home"], desc: "공시가격은 재산세 기준이에요. 부동산 공시가격 알리미나 시·군·구청에서 조회하고 의견을 내요. 결정·공시는 1월 22일 예정이에요.", links: [["재산세 계산", "/posts/standard-house-price-2027-property-tax.html"], ["공시가격 알리미", "https://www.realtyprice.kr"]] },
  { id: "sanitary-voucher-apply-2026", start: "2026-01-01", end: "2026-12-24", title: "여성청소년 생리용품 바우처(2026년분) 신청 마감", who: ["kid", "low"], desc: "기초생활수급·차상위·한부모 지원 대상 가구의 9~24세 여성청소년이 대상이에요. 지금 신청해도 1년치 16만 8천원 전액을 줘요. 행정복지센터나 복지로에서 신청하세요.", links: [["대상·사용처", "/posts/sanitary-products-voucher-application.html"], ["복지로", "https://www.bokjiro.go.kr"]] },
  { id: "sanitary-voucher-use-2026", start: "2026-01-01", end: "2026-12-31", title: "여성청소년 생리용품 바우처(2026년분) 사용 기한", who: ["kid", "low"], desc: "남은 포인트는 이월되지 않고 사라져요. 잔액은 1566-3232에서 확인하고 편의점·마트·다이소·올리브영 매장 등에서 쓰세요.", links: [["대상·사용처", "/posts/sanitary-products-voucher-application.html"]] },
  { id: "biz-voucher-apply-2026", start: "2026-02-09", end: "2026-12-31", title: "소상공인 경영안정 바우처 신청 마감", who: ["biz"], desc: "2025년 연매출 0원 초과 1억 400만원 미만 소상공인에게 25만원을 줘요. 12월 31일(목) 18시에 마감됐어요(추가 연장 공고 없음). 받은 바우처는 2027년 2월 26일까지 쓰세요.", links: [["대상·사용처", "/posts/small-business-voucher-250k-deadline.html"], ["바우처 신청", "https://voucher.sbiz24.kr"]] },
  { id: "biz-voucher-use-2026", start: "2026-02-09", end: "2027-02-26", title: "소상공인 경영안정 바우처 사용 기한", who: ["biz"], desc: "2월 26일(금)이 지나면 남은 잔액은 쓸 수 없어요. 전기·가스요금, 4대보험료 사업주 부담분, 차량 연료비를 바우처 카드로 결제하세요.", links: [["사용처 정리", "/posts/small-business-voucher-250k-deadline.html"]] },
  { id: "edu-voucher-apply-2026", start: "2026-04-01", end: "2027-02-28", title: "교육급여 바우처(2026년분) 신청 마감", who: ["kid", "low"], desc: "교육급여 수급자인데 이용권을 아직 신청하지 않았다면 교육급여 바우처 누리집에서 신청해요.", links: [["사용처·금액", "/posts/education-benefit-voucher-usage.html"], ["바우처 누리집", "https://e-voucher.kosaf.go.kr"]] },
  { id: "edu-voucher-use-2026", start: "2026-04-01", end: "2027-03-31", title: "교육급여 바우처(2026년분) 사용 기한", who: ["kid", "low"], desc: "3월 31일이 지나면 남은 금액으로 결제할 수 없어요. 새 학기 준비물·참고서에 먼저 쓰세요.", links: [["사용처·금액", "/posts/education-benefit-voucher-usage.html"]] }
];

// 공휴일 (우주항공청 월력요항 기준, 대체공휴일 포함). 임시공휴일이 지정되면 여기에 추가해요.
window.MC_HOLI = {
  "2026-12-25": "성탄절",
  "2027-01-01": "신정", "2027-02-06": "설 연휴", "2027-02-07": "설날", "2027-02-08": "설 연휴", "2027-02-09": "대체공휴일",
  "2027-03-01": "삼일절", "2027-05-01": "노동절", "2027-05-03": "대체공휴일", "2027-05-05": "어린이날", "2027-05-13": "부처님오신날",
  "2027-06-06": "현충일", "2027-07-17": "제헌절", "2027-07-19": "대체공휴일", "2027-08-15": "광복절", "2027-08-16": "대체공휴일",
  "2027-09-14": "추석 연휴", "2027-09-15": "추석", "2027-09-16": "추석 연휴", "2027-10-03": "개천절", "2027-10-04": "대체공휴일",
  "2027-10-09": "한글날", "2027-10-11": "대체공휴일", "2027-12-25": "성탄절", "2027-12-27": "대체공휴일"
};
// 한국 날짜 기준 오늘
window.mcToday = function () { const k = new Date(Date.now() + 9 * 3600e3); return k.toISOString().slice(0, 10); };
window.mcDays = function (a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); };
window.mcFmt = function (s) { const d = new Date(s + "T00:00:00Z"); return (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일(" + "일월화수목금토"[d.getUTCDay()] + ")"; };

// 홈 화면: 지금 열려 있거나 30일 안에 시작하는 일정 4개
(function () {
  const box = document.getElementById("mcHome"); if (!box) return;
  const t = mcToday();
  const list = MC.filter(e => !e.tbd && e.end >= t && mcDays(t, e.start) <= 30)
    .sort((a, b) => a.end.localeCompare(b.end)).slice(0, 4);
  if (!list.length) return;
  box.querySelector("ol").innerHTML = list.map(e => {
    const open = e.start <= t, d = open ? mcDays(t, e.end) : mcDays(t, e.start);
    const badge = e.kind === "start" ? (d === 0 ? "오늘" : "D-" + d) : open ? (d === 0 ? "오늘 마감" : "마감 D-" + d) : "시작 D-" + d;
    return `<li><span class="mc-d${open && d <= 7 ? " hot" : ""}">${badge}</span><a href="/money-calendar.html#${e.id}">${e.title}</a><small>~${mcFmt(e.end)}</small></li>`;
  }).join("");
  box.hidden = false;
})();

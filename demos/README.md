# 견적·예약 페이지 샘플 3종 (소상공인 2 + B2B 인테리어 1)

전화·DM로 받던 견적과 예약을 손님이 직접 끝내는 모바일 페이지입니다.
서버·결제·외부 라이브러리 없이 **HTML 파일 하나**로 동작하고, GitHub Pages 같은 무료 호스팅에 그대로 올릴 수 있습니다.

| 데모 | 주소 | 특징 |
|---|---|---|
| A · 입주청소 자동 견적 | `/demos/quote-calc/` | 평수·형태·옵션 → 실시간 금액, 할인 범위, 카톡 문의 복사 |
| B · 뷰티·공방 메뉴·예약 | `/demos/studio-menu/` | 시술 선택 → 금액·소요시간 합산, 날짜·시간, 예약 양식 복사 |
| C · B2B 인테리어 AI 견적·상담 (시연용) | `/demos/b2b-interior/` | 평수·공간·범위·등급 → 예상 범위·공정 비중·기간, 24시간 AI 상담, 실측 예약 → 카톡·구글시트 알림 미리보기 |
| 허브 | `/demos/` | 샘플 소개 페이지 |

`하루클린`, `무드아뜰리에`, `아르테 스튜디오 마곡`은 예시로 만든 가상 업체입니다. 실제 예약·결제·발송은 이루어지지 않습니다.

## 파일 구조

```
demos/
├── index.html            # 샘플 소개(허브)
├── assets/               # 사진·미리보기 (100KB 이내로 압축)
├── quote-calc/index.html # 데모 A (단일 파일)
├── studio-menu/index.html# 데모 B (단일 파일)
└── b2b-interior/         # 데모 C (B2B 시연용)
    ├── index.html        # 단일 파일 (가견적·AI 상담·예약·리드 알림)
    └── assets/           # hero.jpg, case-1~3.jpg (AI 생성 예시 이미지)
```

## 바꾸는 곳

### 판매 채널 스위치 (`demos/index.html` 하단 스크립트)

```js
var LIVE = false;   // 크몽·재능넷 정식 승인 전
```

- `LIVE = false` — 주 버튼은 **크몽 프로필**(`https://kmong.com/@비주얼랩24`)로 연결하고, 승인 전에는 404인 크몽 서비스(`/gig/903241`)와 재능넷(`jaenung.net/view/129474`) 버튼은 숨깁니다.
- `LIVE = true` — 승인 후. 크몽 서비스 페이지로 연결되고 재능넷 버튼도 다시 나타납니다. **이 한 줄만 바꾸면 됩니다.**
- 문의 양식 문구는 같은 스크립트의 `INQUIRY_FORM`에서 고칩니다.

### 공통
- `<title>`, `<meta name="description">`, `og:` 태그 → 업체명·소개
- 상단 `.ribbon`(샘플 표기) → 실제 납품 시 삭제
- `css`의 `:root` 변수 → 브랜드 컬러 (`--ink`, `--mint` / `--plum`, `--gold`)
- `tel:` 링크, 주소, 영업시간, 사업자 정보 → 실제 정보

### 데모 A (`quote-calc`)
| 항목 | 위치 |
|---|---|
| 평당 단가·기본료 | `compute()` 안 `90000 + 7500 * state.pyeong` |
| 주거 형태별 추가금 | `TYPES` 객체 |
| 청소 종류별 배율 | `SERVICES` 객체 (`mult`) |
| 옵션 이름·가격 | `OPT_META` 객체 |
| 할인 규칙 | `compute()` 안 `items` / `disc` 계산부 (항목별 천원 단위 반올림) |
| 문의 문구 양식 | `message()` 함수 |
| 후기·FAQ | HTML `<!-- REVIEWS -->`, `<!-- FAQ -->` 영역 |

### 데모 B (`studio-menu`)
| 항목 | 위치 |
|---|---|
| 메뉴·가격·소요시간 | `MENUS` 객체 (네일/속눈썹/공방) |
| 2개 이상 할인율 | `totals()` 안 `price * 0.05` |
| 휴무일 | `buildDates()` 안 `d.getDay() === 1` (월요일) |
| 예약 마감 시간 | `renderTimes()` 안 `19 * 60` |
| 예약 양식 | `message()` 함수 |
| 오시는 길·주의사항 | HTML `<!-- VISIT -->`, `.faq` 영역 |

### 데모 C (`b2b-interior`) — B2B 시연용
| 항목 | 위치 |
|---|---|
| 평당 단가 (`perPyeong`)·공간 배율 (`mult`) | `<script>` 안 `GRADES`, `SPACES` |
| 공사 범위 배율·기간 계산·공정 비중 | `SCOPES` 객체 (`mult`, `weeks`, `weights`) |
| AI 상담 시나리오·키워드 응답 | `buildReply()` 함수 |
| FAQ 칩 문구 | `#chatChips` 버튼 (`data-q`) |
| 실측 예약 폼·리드 알림 카드 | `#bookForm`, `#kakaoBubble`, `#sheetRows` |
| 상단 시연 배지 | `.demo-ribbon` |

- 모든 금액·사례·기간·연락처는 예시이며, 예약 폼은 **전송·저장 없이 화면에서만** 시연됩니다(AI 위젯도 외부 API 없이 브라우저 안에서만 응답).

### 사진
`assets/`의 파일을 같은 이름으로 교체하면 됩니다. 권장: 세로 750×1000, 100KB 이내 JPEG.

## 배포

1. GitHub 저장소에 폴더째 업로드
2. Settings → Pages → Branch `main` / `/root` 선택
3. `https://아이디.github.io/저장소/demos/quote-calc/` 로 접속
4. 인스타 프로필 링크에 이 주소를 넣으면 끝

## 확인 사항

- 예약·문의 폼은 **입력값을 전송하지 않습니다**. 문구를 클립보드로 복사해 카톡·DM에 붙여넣는 방식이라 개인정보 수집 동의가 필요 없습니다.
- 금액에는 "예상 금액, 현장 확인 후 확정" 문구를 유지하세요.
- 모바일 390px(iPhone 12~15), 360px(Galaxy), 375px(iPhone SE)에서 확인했습니다.

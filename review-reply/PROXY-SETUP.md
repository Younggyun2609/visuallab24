# 리뷰 답글 AI 프록시 — Cloudflare Worker 무료 배포 가이드

리뷰 답글 SaaS(`https://younggyun2609.github.io/visuallab24/review-reply/`)의 **실제 AI 생성**을
안전하게 붙이는 방법입니다. 이 저장소는 공개되어 있으므로 **여기에 API 키를 절대 쓰지 않습니다.**

- 키 보관 위치: Cloudflare Worker의 **환경변수(Secret)**
- 페이지에 넣는 것: 프록시 **URL 하나**
- Worker 코드: [`worker-proxy.js`](./worker-proxy.js) (무료 티어로 충분)

---

## 0. 준비물 (5분)

1. **Gemini API 키 (무료)** — https://aistudio.google.com/apikey → `API 키 만들기`
   - 무료 티어로 `gemini-2.5-flash` 사용 가능. 카드 등록 없이 시작할 수 있습니다.
2. **Cloudflare 계정 (무료)** — https://dash.cloudflare.com/sign-up
   - `workers.dev` 서브도메인만 쓰면 결제 정보 없이 무료 플랜으로 동작합니다.

> OpenAI를 쓰려면 https://platform.openai.com/api-keys 에서 키를 발급받습니다(유료 크레딧 필요).

---

## 1. Worker 만들기 (대시보드 방식, 가장 쉬움)

1. Cloudflare 대시보드 → **Workers & Pages** → **Create** → **Worker** → 이름 예: `vl24-review-reply-proxy`
2. **Deploy** 후 **Edit code** 를 눌러 기본 코드를 전부 지웁니다.
3. 이 폴더의 `worker-proxy.js` 내용을 **그대로 붙여넣고** 우측 상단 **Deploy**.
4. 주소 확인: `https://vl24-review-reply-proxy.<내 서브도메인>.workers.dev`
   (계정에 workers.dev 서브도메인이 없으면 처음 만들 때 한 번 지정합니다.)

### CLI로 배포하려면 (선택)

```bash
npm create cloudflare@latest vl24-review-reply-proxy -- --type=hello-world
cd vl24-review-reply-proxy
# src/index.js 내용을 worker-proxy.js로 교체
npx wrangler secret put GEMINI_API_KEY     # 키는 여기서 입력 (파일에 저장 안 됨)
npx wrangler deploy
```

---

## 2. 환경변수(Secret) 넣기

Worker → **Settings** → **Variables and Secrets** → **Add**

| 이름 | 값 | 필수 |
|---|---|---|
| `GEMINI_API_KEY` | Google AI Studio에서 발급한 키 | Gemini 쓸 때 |
| `OPENAI_API_KEY` | OpenAI 키 | OpenAI 쓸 때 |

- 반드시 **Secret(암호화)** 타입으로 저장하세요. 일반 텍스트 변수는 대시보드에서 보입니다.
- 키를 바꾸면 **Deploy(재배포)** 없이 다음 요청부터 새 값이 적용됩니다. (wrangler는 `wrangler secret put` 후 재배포 권장)

---

## 3. 페이지에서 연결

1. `https://younggyun2609.github.io/visuallab24/review-reply/` 접속
2. **⚙️ AI 엔진 설정** 펼치기
3. **사용할 엔진** → `커스텀 프록시 (Cloudflare Worker 등)`
4. **프록시 URL** → 위에서 확인한 `https://....workers.dev` 주소
5. **프록시 뒤에서 쓸 AI** → Gemini 또는 OpenAI 선택
6. **AI로 3가지 답글 만들기** 클릭 → 상단에 `실제 AI 생성` 배지가 뜨면 성공

키를 페이지에 직접 넣는 방식(BYOK)도 지원합니다:
`Google Gemini (내 API 키)` 또는 `OpenAI (내 API 키)` 선택 후 키 입력.
이 경우 키는 **그 브라우저의 localStorage에만** 저장되고 비주얼랩24 서버로는 전송되지 않습니다.

---

## 4. 보안·운영 메모

- **CORS 허용 도메인**: `worker-proxy.js`의 `ALLOWED_ORIGINS`에 `https://younggyun2609.github.io` 만 넣어 두었습니다.
  도메인을 추가하려면 그 배열에 정확한 origin(`https://...`, 끝 슬래시 없이)을 넣고 재배포하세요.
  - 로컬 테스트(`file://`, `http://localhost`)는 차단됩니다. 필요하면 테스트용으로만 잠시 추가하세요.
- **요청 제한**: IP당 1분에 12회(메모리 기반). Worker는 여러 인스턴스로 뜨기 때문에 완전한 차단은 아니고,
  악용 시 키 요금이 새는 것을 줄이는 최소 장치입니다. 더 강하게 막으려면 **Cloudflare KV/Durable Object**로
  카운터를 옮기거나 **Cloudflare Rate Limiting** 규칙을 함께 쓰세요.
- **모델 화이트리스트**: `GEMINI_MODELS`, `OPENAI_MODELS`에 있는 이름만 허용합니다.
  다른 모델을 쓰려면 배열에 추가해야 합니다(임의 URL 호출 방지).
- **비용**: Worker 무료 플랜은 하루 10만 요청까지 무료. Gemini 무료 티어는 분당 요청 수 제한이 있어
  짧은 시간에 많이 돌리면 429가 날 수 있습니다. 그때는 페이지가 자동으로 기본 규칙 엔진 결과로 폴백합니다.
- **키 노출 사고 시**: Cloudflare Secret에서 키를 지우고, Google AI Studio / OpenAI에서 해당 키를 폐기한 뒤 새로 발급하세요.

---

## 5. 요청·응답 규격 (확장용)

```
POST https://<worker>.workers.dev/
Content-Type: application/json

{ "provider": "gemini", "model": "gemini-2.5-flash", "prompt": "..." }
```

```
{ "ok": true, "text": "<AI가 만든 JSON 문자열>", "provider": "gemini", "model": "gemini-2.5-flash" }
{ "ok": false, "error": "요청 한도 초과", "status": 429 }
```

브라우저 쪽은 `text`를 `{ replies: [{label, text}, ...3], tips: [...] }` JSON으로 파싱해 A/B/C 카드와 팁에 채웁니다.
크롬 확장 v0.2에서도 같은 Worker 주소를 그대로 재사용할 수 있습니다(확장에서는 `host_permissions`에 Worker 도메인 추가).

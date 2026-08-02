# UNFRAME Open Call & Live Session

Vite/React 기반의 `UNFRAME` 오픈콜 프리뷰 및 현장 라이브 세션 운영 툴입니다.

## 핵심 구성

- Firestore `openCallEvents` 기반
- Firestore `liveSessions` 실시간 구독 기반
- 관리자 Google 로그인 + email allowlist
- ImgBB 이미지 업로드
- QR 입장, 객관식·짧은 답변·Q&A, 진행자 콘솔, 공용 스크린
- Netlify SPA 배포

## 주요 URL

- 오픈콜 공개: `/{slug}`
- 오픈콜 관리자: `/admin`, `/admin/{slug}`
- 라이브 관리자: `/admin/live`, `/admin/live/{code}`
- 참여자 모바일: `/join/{code}`
- 공용 스크린: `/screen/{code}` · 관리자 로그인 필요

## 문서

- [DEPLOY_CHECKLIST.md](./DEPLOY_CHECKLIST.md)
- [FINAL_QA_CHECKLIST.md](./FINAL_QA_CHECKLIST.md)
- [FIRESTORE_RULES_DEPLOY_GUIDE.md](./FIRESTORE_RULES_DEPLOY_GUIDE.md)
- [REAL_ARTWORK_DATA_GUIDE.md](./REAL_ARTWORK_DATA_GUIDE.md)
- [QA_SCENARIOS.md](./QA_SCENARIOS.md)
- [LIVE_SESSION_GUIDE.md](./LIVE_SESSION_GUIDE.md)

## 개발

```bash
npm install
npm run dev
npm run build
```

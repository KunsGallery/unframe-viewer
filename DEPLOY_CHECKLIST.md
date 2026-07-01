# DEPLOY CHECKLIST

배포 전에 아래 항목을 순서대로 확인합니다.

- [ ] Firebase 프로젝트 생성
- [ ] Firestore Database 생성
- [ ] artworks seed 완료
- [ ] Firebase Rules 임시/운영 상태 확인
- [ ] Netlify 환경변수 등록
- [ ] `VITE_FIREBASE_API_KEY` 등록
- [ ] `VITE_FIREBASE_AUTH_DOMAIN` 등록
- [ ] `VITE_FIREBASE_PROJECT_ID` 등록
- [ ] `VITE_FIREBASE_STORAGE_BUCKET` 등록
- [ ] `VITE_FIREBASE_MESSAGING_SENDER_ID` 등록
- [ ] `VITE_FIREBASE_APP_ID` 등록
- [ ] `src/config/adminAccess.js`의 관리자 이메일 입력 확인
- [ ] `firestore.rules.example`의 관리자 이메일 입력 확인
- [ ] `src/config/adminAccess.js`와 `firestore.rules.example`의 관리자 이메일 목록이 동일한지 확인
- [ ] `VITE_ADMIN_PREVIEW_PASSWORD` deprecated 확인
- [ ] 공개 URL 구조 확인: `/{slug}`
- [ ] 관리자 URL 확인: `/admin`, `/admin/{slug}`
- [ ] legacy URL 확인: `/open-call/afterimage`, `/admin/open-call-preview`
- [ ] Netlify SPA redirect 확인: `public/_redirects`의 `/* /index.html 200`
- [ ] ImgBB API key 준비
- [ ] `VITE_IMGBB_API_KEY` 설정
- [ ] 이미지 업로드 테스트
- [ ] 업로드된 image/display/thumb URL 확인
- [ ] Firestore Rules에서 관리자 `artworks` create/update/delete 권한 확인
- [ ] 관람자 `artworks` read / `responses` create 권한 확인
- [ ] 관람자 `responses` read/update/delete 차단 확인
- [ ] ImgBB 업로드 후 `image`/`thumbnailImage` 업데이트 테스트
- [ ] 새 작품 등록 테스트
- [ ] 공개 프리뷰에서 업데이트된 이미지 확인
- [ ] `npm run build` 통과
- [ ] `/afterimage` 접속 확인
- [ ] `/open-call/afterimage` legacy 접속 확인
- [ ] `/admin` 접속 확인
- [ ] `/admin/afterimage` 접속 확인
- [ ] `/admin/open-call-preview` legacy 접속 확인
- [ ] `/admin/{slug}` 상세에서 아카이브/복구 테스트
- [ ] 아카이브/복구 후 `/admin` 목록 필터 반영 확인
- [ ] Firestore Rules에 responses admin update 권한 반영
- [ ] 응답 무효 처리 테스트
- [ ] 무효 처리 후 결과 집계에서 제외되는지 확인
- [ ] 응답 복구 후 결과 집계에 다시 포함되는지 확인
- [ ] CSV에 isInvalidated / invalidatedReason 컬럼 포함 확인
- [ ] 관리자 Google 계정으로 작품 등록 테스트
- [ ] 관리자 계정으로 작품 정보 수정 테스트
- [ ] 공개 여부 false 변경 후 공개 페이지에서 숨김 확인
- [ ] 노출 순서 변경 후 관리자/공개 페이지 정렬 확인
- [ ] 필수값 누락 시 저장 차단 확인
- [ ] 관리자 계정으로 작품 삭제 테스트
- [ ] 삭제 후 공개 페이지에서 작품 제거 확인
- [ ] 관람자 반응이 있는 작품 삭제 시 경고 확인
- [ ] 삭제 후 responses 데이터가 유지되는지 확인
- [ ] 권한 없는 Google 계정으로 관리자 접근 차단 테스트
- [ ] 테스트 제출 1건 진행
- [ ] 관리자 화면에서 responses 집계 확인
- [ ] CSV 다운로드 확인
- [ ] 모바일 390px 확인
- [ ] 공개 페이지에서 mock fallback 없이 Firestore artworks만 노출되는지 확인
- [ ] FIRESTORE_RULES_DEPLOY_GUIDE.md 확인
- [ ] FINAL_QA_CHECKLIST.md 확인

## 추가 확인

- Firestore `responses` read 권한은 관리자 계정으로만 제한합니다.
- 관리자 화면의 `responses` 읽기는 Firebase Auth allowlist와 Firestore Rules가 함께 맞아야 합니다.
- 공개 페이지는 mock fallback 없이 Firestore `artworks`만 사용합니다.

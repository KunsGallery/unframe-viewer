# FIREBASE SEED GUIDE

UNFRAME OPEN CALL 01 프리뷰 앱의 Firestore seed는 `responses`가 아니라 `artworks`를 1회 초기화하는 용도입니다.
실제 운영 전 1회만 실행하는 것을 권장합니다.

## 1. Firebase 콘솔에서 프로젝트 생성

1. Firebase Console에서 새 프로젝트를 생성합니다.
2. 앱용 Web App을 등록합니다.
3. Firebase Auth에서 Google 로그인 제공업체를 활성화합니다.
4. Firebase 콘솔 > Authentication > Sign-in method > Google 활성화 상태를 확인합니다.
5. `src/config/adminAccess.js`에 대표/직원 Google 이메일을 입력합니다.
6. `firestore.rules.example`에도 같은 Google 이메일을 입력합니다.
7. Firebase 콘솔에 Rules를 배포합니다.
8. 관리자 Google 계정으로 로그인 테스트를 진행합니다.
9. 권한 없는 Google 계정으로 차단 테스트를 진행합니다.
10. 아래의 클라이언트 환경변수를 확보합니다.
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`

## 2. Firestore Database 생성

1. Firestore Database를 생성합니다.
2. 운영 단계에서는 최소 권한 Rules를 먼저 설계합니다.
3. seed 전에 컬렉션 경로가 아래와 같은지 확인합니다.
   - `openCallEvents/afterimage-2026/artworks`
   - `openCallEvents/afterimage-2026/responses`

## 3. `.env` 작성

프로젝트 루트의 `.env`에는 Firebase Web App config를 넣고, Netlify에도 같은 Firebase Web App config만 등록합니다.
`VITE_`로 시작하는 값은 브라우저 번들에 노출됩니다.
Firebase Web App config의 apiKey는 일반적인 서버 비밀키가 아니지만, service account private key나 admin SDK secret은 절대 `VITE_` 환경변수에 넣지 마세요.
seed script용 service account key는 로컬에서만 사용하고 Netlify/Vite 환경변수에 넣지 마세요.

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_ADMIN_PREVIEW_PASSWORD=
```

`VITE_ADMIN_PREVIEW_PASSWORD`는 현재 관리자 인증에 사용하지 않는 deprecated 로컬 값입니다.

seed 스크립트는 별도의 Firebase Admin 자격 증명이 필요합니다.
권장 방식은 서비스 계정 JSON 파일 경로를 직접 지정하는 것입니다.

```env
FIREBASE_SERVICE_ACCOUNT_KEY_PATH=/absolute/path/to/serviceAccountKey.json
```

대안:

```env
FIREBASE_SERVICE_ACCOUNT_JSON={"project_id":"...","client_email":"...","private_key":"..."}
GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/serviceAccountKey.json
```

## 4. `npm install` 확인

의존성 설치가 끝났는지 확인합니다.

```bash
npm install
```

현재 seed 스크립트는 `firebase-admin`을 사용합니다.

## 5. seed 실행 방법

이 프로젝트에는 Node script 방식의 안전한 seed 도구가 있습니다.

```bash
npm run seed:afterimage
```

또는 직접 실행:

```bash
node scripts/seedAfterimageArtworks.mjs
```

이 스크립트는 `openCallEvents/afterimage-2026/artworks` 문서를 `artwork.id` 기준으로 덮어씁니다.

## 6. seed 후 Firebase 콘솔에서 확인할 컬렉션 경로

확인 경로:

```txt
openCallEvents/afterimage-2026/artworks
openCallEvents/afterimage-2026/responses
```

`artworks`에는 작품 메타데이터가 들어가야 하고, `responses`는 관람자 제출 시 생성되어야 합니다.

## 7. seed는 실제 운영 전 1회만 실행 권장

seed는 초기 셋업용입니다.
실제 운영 중에는 같은 mock data를 다시 seed하지 않는 것을 권장합니다.

## 8. 실제 작가 데이터 입력 후에는 mock data를 다시 seed하지 말 것

운영 데이터가 쌓인 뒤에는 mock data seed로 덮어쓰지 마세요.
실제 작가 정보로 교체한 뒤에는 그 상태를 기준으로 운영합니다.

## seed 실행 메모

- seed 스크립트는 자동 실행되지 않습니다.
- 관리자 페이지 버튼으로 노출되지 않습니다.
- 개발자가 명시적으로 실행할 때만 동작합니다.
- Firebase 환경변수가 누락되어도 관람자 화면은 mock fallback으로 유지됩니다.
- Google 로그인은 관리자 인증용으로만 사용합니다.

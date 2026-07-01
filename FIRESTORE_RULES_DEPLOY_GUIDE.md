# FIRESTORE RULES DEPLOY GUIDE

이 문서는 `firestore.rules.example`를 실제 Firebase 프로젝트에 반영할 때 사용하는 간단한 배포 절차입니다.

## 배포 순서

1. `firestore.rules.example`를 연다.
2. 관리자 Google 이메일 allowlist가 실제 운영 계정과 일치하는지 확인한다.
3. Firebase Console에서 `Firestore Database > Rules`로 이동한다.
4. `firestore.rules.example`의 내용을 rules 편집기에 붙여넣는다.
5. `Publish`를 눌러 배포한다.
6. 관리자 계정으로 artwork create/update/delete 테스트를 수행한다.
7. 관람자 비로그인 상태에서 response create 테스트를 수행한다.
8. 관리자 계정으로 response invalidation 테스트를 수행한다.

## 확인 포인트

- `allow create`는 관람자 응답 제출에만 사용합니다.
- `allow read`는 관리자 계정에만 허용합니다.
- `allow update`는 관리자 response 무효 처리/복구에만 사용합니다.
- `allow delete`는 계속 금지합니다.

## 배포 후 점검

- 관리자 로그인 계정이 allowlist에 포함되어 있는지 확인합니다.
- `/admin`과 `/admin/{slug}`에서 응답 읽기가 정상 동작하는지 확인합니다.
- `/afterimage`에서 응답 제출이 정상 동작하는지 확인합니다.

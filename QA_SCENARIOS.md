# QA SCENARIOS

# 운영 준비

1. Firebase Console에서 Google 로그인 provider 활성화
2. `src/config/adminAccess.js`에 대표/직원 Google 이메일 입력
3. `firestore.rules.example`에도 같은 Google 이메일 입력
4. 두 파일의 allowlist가 동일한지 확인
5. Firebase Console에 Rules 배포
6. 관리자 Google 계정으로 로그인 테스트
7. 권한 없는 Google 계정으로 차단 테스트

## 관람자 테스트

1. 페이지 접속
2. 작품 그리드 확인
3. 작품 상세 모달 열기
4. 3개 카테고리 선택
5. 제출 모달 확인
6. 선택 이유 없이 제출
7. 완료 화면 확인
8. 새로고침 후 중복 제출 제한 확인

## URL QA

1. `/afterimage` 접속
2. `/open-call/afterimage` legacy 접속
3. `/admin` 접속
4. `/admin/afterimage` 접속
5. `/admin/open-call-preview` legacy 접속

## 선택 이유 포함 테스트

1. localStorage 제출 상태 초기화
2. 다시 제출
3. 선택 이유 작성
4. 관리자 화면에서 피드백 노출 확인

## 관리자 테스트

1. 관리자 Google 로그인
2. 관리자 홈에서 오픈콜 목록 확인
3. 관리자 상세에서 탭 전환 확인
4. 작품 데이터 탭 확인
5. 작품 등록 탭에서 미리보기 확인
6. 결과 집계 카드 확인
7. 결과 테이블 정렬 확인
8. 피드백 목록 확인
9. CSV 다운로드 확인

## 관리자 상세 아카이브 QA

1. `/admin/{slug}` 접속
2. 상단 아카이브 버튼 클릭
3. confirm 문구 확인
4. 아카이브 후 상세 상단 상태가 아카이브로 변경되는지 확인
5. `/admin` 운영 중 목록에서 숨김 확인
6. `/admin` 아카이브 필터에서 표시 확인
7. `/admin/{slug}`에서 복구 클릭
8. 복구 후 상세 상단 상태가 운영 중으로 변경되는지 확인
9. `/admin` 운영 중 목록에 다시 표시되는지 확인

## 응답 관리 QA

1. `/afterimage`에서 응답 1건 제출
2. `/admin/afterimage` 응답 관리 탭 진입
3. 제출 응답이 목록에 표시되는지 확인
4. 응답 무효 처리
5. 결과 집계에서 제외되는지 확인
6. 무효 응답 필터에서 표시되는지 확인
7. 응답 복구
8. 결과 집계에 다시 포함되는지 확인
9. 같은 브라우저/clientId 중복 응답 시 중복 가능 배지 확인

## 작품 삭제 QA

1. `/admin/afterimage` 접속
2. 작품 데이터 탭 진입
3. 반응이 없는 작품 삭제
4. 삭제 후 작품 목록에서 사라지는지 확인
5. `/afterimage` 공개 페이지에서 사라지는지 확인
6. 반응이 있는 작품 삭제 시 경고 문구 확인
7. 권한 없는 계정으로 삭제 불가 확인

## 작품 수정 QA

1. `/admin/afterimage` 접속
2. 작품 데이터 탭 진입
3. 등록된 작품의 수정 버튼 클릭
4. 작가명/작품명/소개 수정
5. 저장 후 관리자 목록 반영 확인
6. `/afterimage` 공개 페이지 반영 확인
7. 공개 여부 false로 변경 후 공개 페이지에서 숨김 확인
8. order 변경 후 정렬 반영 확인
9. 필수값 비우고 저장 시 오류 안내 확인

## 작품 등록 / ImgBB 업로드 QA

1. 관리자 Google 로그인
2. `/admin/afterimage` 작품 등록 탭 진입
3. 이미지 파일 선택
4. 미리보기 확인
5. 업로드 실행
6. URL 표시 확인
7. URL 복사 확인
8. 작품 정보 입력
9. 작품 등록하기 실행
10. 작품 데이터 탭에 새 문서 반영 확인
11. `/afterimage` 공개 페이지에 새 작품 1개 표시 확인

## 이미지 적용 QA

1. `/admin/afterimage` 접속
2. 작품 등록 탭 진입
3. 작품 선택
4. 이미지 파일 선택
5. ImgBB 업로드
6. 대표 URL/썸네일 URL 표시 확인
7. 선택한 작품에 이미지 적용
8. 작품 데이터 탭에서 이미지 있음 확인
9. `/afterimage` 공개 페이지에서 이미지 반영 확인

## Firestore 콘솔 확인

1. `responses` 문서 생성 여부 확인
2. `q1ArtworkId` 저장 여부 확인
3. `q2ArtworkId` 저장 여부 확인
4. `q3ArtworkId` 저장 여부 확인
5. `clientId` 저장 여부 확인
6. `createdAt` 저장 여부 확인

## Rules QA

1. 관리자 계정으로 artwork create 성공
2. 관리자 계정으로 artwork update 성공
3. 권한 없는 계정으로 admin 화면 접근 차단
4. 관람자 비로그인 상태에서 response create 성공
5. 관람자 비로그인 상태에서 responses read 불가

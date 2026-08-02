# FINAL QA CHECKLIST

배포 직전 아래 항목을 순서대로 확인합니다.

## 관리자 QA

- `/admin` Google 로그인
- 새 오픈콜 생성
- 오픈콜 정보 수정
- 오픈콜 공개/비공개 전환
- 오픈콜 아카이브/복구
- `/admin/{slug}` 접근
- 작품 등록
- 작품 정보 수정
- 이미지 교체
- 작품 공개/비공개
- 작품 order 변경
- 작품 삭제
- 응답 관리 탭 확인
- 응답 무효 처리/복구
- 결과 집계 확인
- CSV 다운로드 확인

## 관람자 QA

- `/{slug}` 접근
- 작품 0개 empty state 확인
- 작품 1개 노출 확인
- 작품 여러 개 노출 확인
- 상세 모달 확인
- 같은 작품을 3개 기준에 모두 선택 가능
- 잔상 제출
- 완료 화면
- 이미 제출한 브라우저 재제출 차단 확인

## 라이브 세션 QA

- `/admin/live` 세션 생성
- 로비 및 QR 표시
- 닉네임·익명 참여
- 객관식 질문 시작·마감·결과 공개
- 짧은 답변 및 Q&A 제출
- 주관식 승인 전 공용 화면 비노출
- 승인·숨김·복구 실시간 반영
- 질문별 중복 제출 차단
- 세션 종료 화면
- `/screen/{code}` 관리자 인증 확인

## 권한 QA

- 관리자 allowlist 계정 접근 가능
- allowlist 외 Google 계정 접근 차단
- 비로그인 상태에서 관리자 접근 차단
- 비로그인 상태에서 공개 페이지 접근 가능
- 비로그인 상태에서 response 제출 가능

## Firebase / ImgBB 미설정 확인

- Firebase 미설정 시 공개 페이지 안내 배너가 보이는지 확인
- Firebase 미설정 시 관리자 접근 안내가 보이는지 확인
- ImgBB 미설정 시 업로드 버튼이 비활성화되는지 확인
- ImgBB 미설정 시 `ImgBB API key가 설정되지 않아 이미지 업로드를 사용할 수 없습니다.` 안내가 보이는지 확인

## 제출 테스트 초기화

관람자 페이지는 localStorage로 제출 여부를 기억합니다.

브라우저 개발자도구 > Application > Local Storage에서 아래 key를 삭제합니다.

- `unframe_{slug}_submitted`
- `unframe_{slug}_client_id`

예:

- `unframe_afterimage_submitted`
- `unframe_afterimage_client_id`

또는 시크릿 창으로 테스트합니다.

## SPA 라우팅 확인

- `/afterimage`
- `/admin`
- `/admin/afterimage`
- `/{새-slug}`
- `/admin/{새-slug}`
- `/open-call/afterimage`
- `/admin/open-call-preview`

새로고침해도 404가 나지 않아야 합니다.

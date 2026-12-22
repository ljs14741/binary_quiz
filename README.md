# 바이너리 퀴즈 (binary_quiz)
문제를 풀고 점수를 보는 퀴즈 사이트. · https://quiz.binaryworld.kr

## 실행
- 필요: Java 17, 로컬 MySQL 의 `bitcoin` DB
- 설정: `SPRING_DATASOURCE_URL`·`SPRING_DATASOURCE_USERNAME`·`SPRING_DATASOURCE_PASSWORD` 환경변수 (값은 여기 안 적음. `application.yml` 기본값은 로컬 MySQL 이고 운영에서는 compose 환경변수가 덮어씀)
- `./gradlew bootRun` → http://localhost:8080

## 배포
master 에 push → Jenkins `binaryworld-quiz` 잡이 `./gradlew clean build -x test` 후 Dockerfile 로 이미지 빌드 → `/home/binary/binaryworld/infra/docker-compose.yml` 의 `quiz` 서비스(컨테이너 `quiz-app`, 호스트 8084) 재시작. **push = 바로 실서비스 반영.**
운영 비밀값은 서버 `/home/binary/binaryworld/infra/.env` → compose → 환경변수. 이 저장소의 `docker-compose.yml` 은 예전 서버용이라 운영에 안 씀.

## 폴더 지도
| 기능 | 주소 | 코드 |
|---|---|---|
| 첫 화면 | `/` | `controller/QuizController` · `templates/quiz.html` · `css/quiz-ui.css` |
| 문제 풀기 | `/quizStart?category_code=분야` (분야마다 검색에 따로 나오는 화면) | `QuizController` · `service/QuizService` · `templates/quizStart.html` |
| 결과 | `/quizResult` | `QuizController` · `templates/quizResult.html` |
| 둘 중 뭐가 더? | `/versus`, 친구가 보낸 문제 `/versus?a=&b=` | `VersusController` · `VersusService` · `versus_item` 테이블 · `templates/versus.html` · `js/versus*.js` |
| 방명록 API | `/api/guestbook` | `GuestbookController` · `GuestbookService`·`GuestbookPassword` (공용 복사본) |
| 방문자 수 | `/api/visit/...` | `VisitorController` · `VisitorService` (공용 복사본) |
| 소개·문의·개인정보 | `/about` 등 | binaryworld.kr 로 301 |
| DB 테이블 | - | `entity/` (quiz·quiz_options + 공용 Guestbook·daily_visitors·total_visitors) |

## 알아 둘 것
- 문제·보기·해설은 `quiz`·`quiz_options` 테이블에 있음. 문제를 더하거나 고칠 땐 해설(`explanation`, 300자까지)도 같이 넣음. 비어 있으면 화면에 정답만 나옴
- 분야를 더하면 `templates/quiz.html` 카드와 `static/sitemap.xml` 에도 같이 넣음
- 템플릿의 스크립트 안에서 `[[` 를 붙여 쓰면 Thymeleaf 가 식으로 읽어 화면이 중간에 끊김
- `versus_item` 의 id 는 친구에게 보낸 주소에 들어감. 항목을 지우거나 번호를 바꾸지 않음. 카톡 버튼은 `KAKAO_JS_KEY` 환경변수가 있을 때만 켜지고, 없으면 휴대폰 공유 창이나 링크 복사로 보냄
- DB 설정은 `ddl-auto: validate`: 엔티티와 테이블이 다르면 **앱이 안 켜짐**. 테이블·칸을 바꾸려면 `src/main/resources/db/{날짜}_{내용}.sql` 을 만들어 **배포 전에 DB 에 먼저 실행** (코딩 표준 2.4)
- 방명록·방문자 클래스는 binaryworld·game·vote·food·quiz·face 6곳에 같은 내용으로 복사돼 있음. **고칠 때 6곳을 같이 고침** (같은 `Guestbook` 테이블을 씀)
- header·footer·방명록 화면·서비스 디자인은 `binaryworld.kr/common/` 의 공용 파일을 불러 씀 (binaryworld 저장소)

## 규칙
binary 코딩 표준: https://github.com/ljs14741/binaryworld/blob/master/CODING-STANDARD.md

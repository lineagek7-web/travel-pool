# 여행 공금 지갑 · Android

여행 중 함께 쓴 돈을 적고 정산하는 미니앱 「여행 공금 지갑」을 안드로이드 앱으로 포장한 저장소입니다.
화면과 기능은 전부 `www/index.html` 한 파일(HTML + CSS + JavaScript, 프레임워크 없음)에 있고,
나머지는 그 파일을 휴대폰 앱으로 감싸는 [Capacitor](https://capacitorjs.com) 껍데기입니다.

- 앱 이름: **여행 공금 지갑**
- 패키지: `com.lineagek7.travelpool`
- 버전: `1.0.1` (versionCode `2`)
- minSdk 24 (Android 7.0) · targetSdk/compileSdk 36 (Android 16 — Google Play 2026 요구사항)
- 데이터는 기기 안(`localStorage`)에만 저장됩니다. 서버·계정·광고·분석 없음.

## 폴더

```
www/index.html                 앱 화면 (여기만 고치면 앱이 바뀝니다)
capacitor.config.json          앱 ID·이름·webDir·시스템 바 설정
android/                       Capacitor가 만든 안드로이드 프로젝트 (커밋해 둠)
  app/src/main/java/.../MainActivity.java   뒤로가기 버튼 처리
  app/build.gradle             versionCode/versionName, 릴리스 서명(환경변수)
  variables.gradle             minSdk / compileSdk / targetSdk
  app/src/main/res/            아이콘·스플래시
docs/privacy.html              개인정보처리방침 (한/영) — Play 스토어 등록에 필요
docs/play-console-guide.md     Play Console 등록 · 비공개 테스트 안내
tools/smoke-test.mjs           첫 실행 빈 상태·사용법 안내·주요 기능 스모크 테스트 (jsdom)
tools/make_assets.py           아이콘·스플래시 그림 생성 스크립트
tools/make_feature_graphic.py  Play 스토어 특징 그래픽(1024×500) 생성 스크립트
.github/workflows/android-build.yml   GitHub Actions 빌드
```

## 빌드

### GitHub Actions (권장)

`main`에 푸시하면 자동으로 빌드됩니다. Actions 탭 → **Android build** → 최신 실행 →
Artifacts에서 내려받습니다.

- `travel-pool-debug-apk` → `app-debug.apk` (휴대폰에 바로 설치해 보는 용도)
- `travel-pool-release-aab` → `app-release.aab` (Play Console 업로드용)

서명 비밀값이 없으면 `.aab`는 **서명되지 않은 채** 나옵니다. Play에 올리려면 아래를 한 번만 설정하세요.

### 서명 키 (Play 업로드용, 한 번만)

1. 저장소 → Settings → Secrets and variables → Actions → **New repository secret**
2. 아래 4개를 넣습니다.

| 이름 | 값 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | 업로드 키스토어(`upload-keystore.p12`)를 base64로 바꾼 한 줄 |
| `ANDROID_KEYSTORE_PASSWORD` | 키스토어 비밀번호 |
| `ANDROID_KEY_ALIAS` | `travelpool` |
| `ANDROID_KEY_PASSWORD` | 키스토어와 같은 비밀번호 |

base64로 바꾸는 방법(macOS/Linux): `base64 -w0 upload-keystore.p12` (macOS는 `base64 -i upload-keystore.p12`)
→ 출력 전체를 복사해 붙여넣습니다.

키스토어 파일과 비밀번호는 **이 저장소에 절대 커밋하지 마세요**(공개 저장소입니다).
잃어버리면 같은 키로는 앱을 업데이트할 수 없고, Play Console에서 업로드 키를 재설정해야 합니다.

### 로컬 빌드 (Android Studio가 있을 때)

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleDebug     # android/app/build/outputs/apk/debug/
```

## 1.0.1에서 더한 것

- **여행 보관함** — 새 여행을 시작하면 지금 쓰던 여행(일행·회비·지출·더치페이·만남 장소)이
  `tp_trips_archive_v1`에 통째로 저장됩니다. 공금 카드의 **보관함** 버튼이나 `새 여행` 시트의
  `이전 여행 · 보관함`에서 목록을 보고, 탭 한 번으로 불러오거나 지울 수 있습니다.
  불러오는 순간 쓰고 있던 여행도 보관함에 남습니다(최근 30개).
- **국내 / 해외** — `새 여행`에서 국내를 고르면 통화가 `KRW`로 고정되고 환전 입력·환율 배지가
  사라집니다. 총 환전 공금은 `모은 공금`, 환전 기록은 `회비 기록`, 환전 탭은 안내 카드만 남습니다.
- **깨끗한 새 여행** — 일행은 `총무`, `친구 2`, `친구 3`… 자동 이름으로 새로 만들고, 이전 이름·
  지출·회비·더치페이·만남 장소는 남기지 않습니다.
- **전체 데이터 초기화** — 보관함 시트 아래에서 두 번 눌러 앱을 처음 설치한 상태로 되돌립니다.
  `AndroidManifest.xml`은 `allowBackup="false"`(+`data_extraction_rules.xml`)라 재설치·기기 변경
  때 옛 기록이 되살아나지 않습니다.
- **한/EN** — 자동으로 만든 여행 이름·멤버 이름은 저장된 글자가 아니라 `auto` 표시로 기억해
  지금 언어로 다시 그립니다(`우리 여행`↔`Our Trip`, `총무`↔`Treasurer`, `친구 N`↔`Friend N`).
  직접 고친 이름은 그대로 둡니다. 만남 장소도 한/EN 프리셋 id를 서로 알아봅니다.

## 처음 실행 화면 (스토어 배포용)

- 첫 설치에서는 **아무 기록도 없는 빈 상태**로 시작합니다(예시 여행·샘플 멤버·샘플 지출 없음).
  저장 키(`tp_v2_*`)에 여행이 없으면 빈 여행을 하나 만들어 두고, 그 위에 사용법 안내를 띄웁니다.
- **사용법 안내**는 세 단계(① 일행·공금 세팅 → ② 지출 기록 → ③ 1원 단위 정산 + 환전·더치페이)를
  한/EN으로 보여 주고, `시작하기`를 누르면 즉시 사라집니다. 닫았다는 표시는 `localStorage`의
  `seen_onboarding`에 남아 다시 뜨지 않습니다. 오른쪽 위 **?** 버튼으로는 언제든 다시 볼 수 있습니다.
- 이미 기록이 있는 기기(예전 설치)에서는 안내를 띄우지 않습니다.
- `만남` 탭의 인천·김포공항 터미널 안내는 공용 참고 정보라 그대로 둡니다.
- 바꾸실 때는 `www/index.html`에서 ① `useBlank()` ② `seen_onboarding` 처리 ③ `#onboard` 마크업을 보세요.

## 테스트

```bash
npm install          # jsdom 포함
npm test             # 빈 상태·안내·새 여행(국내/해외)·보관함·초기화·지출·정산·환전·더치페이·한/EN(한국어 잔여 점검)
```

현재 203개 검사가 통과합니다.

## 고칠 때

- 화면·기능: `www/index.html`을 고치고 커밋 → Actions가 다시 빌드합니다.
  `www/index.html`은 Pickle 미니앱 `mini-apps/travel-pool/index.html`에서 복사한 파일입니다.
- 버전 올리기: `android/app/build.gradle`의 `versionCode`를 1 올리고 `versionName`을 바꿉니다.
  (Play는 같은 versionCode를 두 번 받지 않습니다.)
- 아이콘·스플래시 다시 그리기: `python3 tools/make_assets.py` (Pillow 필요)

## 스토어 등록용 파일

- `store/icon-512.png` — Play 앱 아이콘 (512×512)
- `store/feature-1024x500.png` — 특징 그래픽 (1024×500)
- 등록 순서와 설명 문구 초안: `docs/play-console-guide.md`
- 그래픽은 `tools/make_assets.py`, `tools/make_feature_graphic.py`로 다시 만들 수 있습니다.

## 빌드 워크플로가 아직 없는 이유

`ci/android-build.yml`에 워크플로 파일이 있습니다. Pickle의 GitHub 앱에 Workflows 권한이 없어
`.github/workflows/` 아래로 직접 푸시하지 못했기 때문입니다. 옮기는 방법은 `ci/README.md`를 보세요.

## 라이선스

개인 프로젝트입니다. 무단 배포하지 않습니다.

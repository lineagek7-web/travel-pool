# 빌드 워크플로

`android-build.yml`은 GitHub Actions에서 debug APK와 release AAB를 만드는 워크플로입니다.

Pickle의 GitHub 앱에 **Workflows** 권한이 없어서 `.github/workflows/` 아래로는 푸시할 수 없습니다.
다음 중 하나로 옮겨 주세요.

1. **권한 주기 (권장)** — https://github.com/apps/pickle/installations/new 에서 Workflows 권한을 켜고
   알려 주시면, Pickle이 `.github/workflows/android-build.yml`로 옮겨 다음 푸시부터 자동 빌드되게 합니다.
2. **직접 만들기** — GitHub 저장소에서 `Add file → Create new file` →
   이름에 `.github/workflows/android-build.yml`을 넣고 이 폴더의 파일 내용을 붙여 넣기.

워크플로가 돌면 Actions 탭 → Android build → Artifacts에서 다음을 내려받을 수 있습니다.
- `travel-pool-debug-apk` → `app-debug.apk`
- `travel-pool-release-aab` → `app-release.aab` (서명 비밀값이 있으면 서명됨)

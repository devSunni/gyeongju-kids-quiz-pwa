# 👑 경주 꼬마 탐험대 PWA (오프라인 완전 대응)

7~10세 어린이를 위한 **경주 유적지 15곳 퀴즈, 직접 사진 촬영 & 포토 앨범 콜라주, 선물 쿠폰 지갑, 간식 미션, 부모님 정답지**가 포함된 오프라인 완전 대응 모바일 PWA입니다.

## ✨ 주요 업그레이드 내역

1. **100% 오프라인 대응 (외부 CDN 완전 제거)**
   - Tailwind CSS(`assets/tailwind.min.css`), 한국어 폰트(`Jua`, `Pretendard` subset `.woff2`), 폭죽 효과(`assets/confetti.browser.min.js`)를 모두 로컬 자산으로 내장했습니다.
   - `sw.js`가 모든 정적 자산을 프리캐시하며, 새 버전 배포 시 `CACHE_VERSION` 기준으로 이전 캐시를 자동 정리합니다.
2. **모바일 PWA & iOS Safari 안전 영역 최적화**
   - `manifest.json`에 `id`, `scope`, `start_url`, `display: "standalone"`, `orientation: "any"`, 분리된 `any`/`maskable` 아이콘(192/512)을 적용했습니다.
   - `viewport-fit=cover` 및 `env(safe-area-inset-top/bottom/left/right)`로 iPhone 노치/홈 인디케이터 영역이 가려지지 않도록 보정했습니다.
3. **IndexedDB 사진 저장소 업그레이드**
   - 촬영/업로드한 사진을 `IndexedDB`(`gyeongju_kids_photos_db`)에 저장하고, `localStorage`에는 별·도장·선물 지갑·간식 미션 등 가벼운 메타데이터만 저장해 모바일 저장 용량 초과(`QuotaExceededError`)를 방지합니다.
   - 기존 `localStorage`에 저장된 사진이 있는 경우 자동으로 `IndexedDB`로 마이그레이션됩니다.

---

## 🧪 로컬 테스트 방법

### 1. 자동 검증 테스트 실행
```bash
npm test
```

### 2. 로컬 서버(localhost) 실행
Service Worker와 PWA 설치 기능은 `localhost` 또는 `https://` 환경에서 동작합니다.
```bash
# 방법 A: Node (권장)
npx serve -l 8080 .

# 방법 B: Python
python -m http.server 8080
```
브라우저에서 `http://localhost:8080` 접속 → DevTools **Application → Service Workers / Manifest** 확인 → **Network → Offline** 체크 후 새로고침하여 오프라인 동작을 검증할 수 있습니다.

### 3. 스마트폰에서 로컬 HTTPS로 바로 테스트 (선택)
```bash
npx local-ssl-proxy --source 8443 --target 8080
```
또는 아래 Netlify / Vercel에 1분 만에 HTTPS 배포 후 스마트폰에서 바로 설치해 볼 수 있습니다.

---

## 🚀 무료 HTTPS 배포 방법 (1분 배포)

> **참고:** 현재 레포지토리는 **Private**입니다.
> - **Netlify / Vercel**: Private 레포지토리도 무료 플랜에서 바로 자동 HTTPS 배포가 가능합니다.
> - **GitHub Pages**: 무료 계정(Free)에서는 Public 레포지토리에서만 Pages가 활성화됩니다. (GitHub Pro/Team 이상은 Private도 가능)

### 방법 1: Netlify 1분 배포 (Private 레포 추천)
1. [Netlify](https://app.netlify.com/) 로그인 → **Add new site → Import an existing project → GitHub**에서 `gyeongju-kids-quiz-pwa` 선택 (이미 `netlify.toml` 설정 완료).
2. 또는 터미널에서 바로 배포:
   ```bash
   npx netlify-cli deploy --prod --dir=.
   ```
3. 생성된 `https://*.netlify.app` 주소를 스마트폰에서 열어 홈 화면에 추가하세요.

### 방법 2: Vercel 1분 배포 (Private 레포 추천)
```bash
npx vercel --prod
```
(`vercel.json` 헤더 설정이 이미 포함되어 있습니다.)

### 방법 3: GitHub Pages 배포 (`.github/workflows/pages.yml` 포함)
1. GitHub 저장소 **Settings → Pages → Build and deployment → Source: `GitHub Actions`** 선택.
2. `main` 브랜치에 push하면 테스트 실행 후 자동 배포됩니다.
   *(무료 계정에서 404가 발생하면 저장소 Visibility를 Public으로 전환해 주세요.)*

---

## 🛠️ 개발 명령어

- Tailwind CSS 다시 빌드 (`index.html` 스타일 수정 시):
  ```bash
  npm run build:css
  ```
- 새 버전 배포 시 `sw.js`의 `CACHE_VERSION` 값을 올려주세요 (`v2.0.0` → `v2.0.1`).


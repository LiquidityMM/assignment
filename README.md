# 📱 진짜 편한 가계부 (Smart Pocket Ledger)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-sharp)](http://makeapullrequest.com)
[![Web Tech](https://img.shields.io/badge/Tech-HTML5%20%2F%20Vanilla%20CSS%20%2F%20JavaScript-blue.svg)](https://developer.mozilla.org/en-US/)

**진짜 편한 가계부(Smart Pocket Ledger)**는 웹 브라우저만 있으면 언제 어디서나 즉시 사용할 수 있는 **초고화질 글래스모피즘(Glassmorphism) 기반의 개인 자산 관리 애플리케이션**입니다.  
사용자의 시각적 만족과 사용 편의성에 초점을 맞춰 디자인되었으며, 외부 데이터베이스나 복잡한 가입 절차 없이 브라우저의 로컬 스토리지(`LocalStorage`)를 통해 데이터를 완벽하게 보호하고 영속화합니다.

---

## 🌟 주요 특징 (Key Features)

### 🎨 감각적인 글래스모피즘 UI & 프리미엄 테마
- **Harmony of HSL Colors**: 눈의 피로를 덜어주는 부드러운 다크 모드(기본)와 밝고 산뜻한 라이트 모드를 실시간 스위치 형태로 제공합니다.
- **Glassmorphic Cards**: 배경의 그라데이션 글로우(Glow) 효과와 카드의 반투명 유리 질감이 어우러져 프리미엄 애플리케이션의 감성을 자극합니다.
- **Micro-Animations**: 탭 전환, 호버 액션, 거래내역 삭제 시 적용되는 화려한 슬라이드 및 페이드아웃 아웃트로 애니메이션이 자연스럽고 역동적인 UX를 제공합니다.

### 💰 지능형 자산 등록 & 한국어 친화형 인터페이스
- **실시간 3자리 콤마 포맷터**: 금액 입력 즉시 천 단위 콤마(`,`)를 붙여줍니다.
- **한글 금액 읽기 도우미**: 입력창 아래에 억, 만 단위 한글 표시(예: `150,000` 입력 시 `15만 원` 출력)를 실시간으로 지원하여 큰 단위 금액도 실수 없이 기입할 수 있습니다.
- **카테고리 커스터마이징**: 직관적인 모달 창을 통해 사용자가 원하는 수입/지출별 카테고리를 자유롭게 관리할 수 있습니다.

### 📋 고성능 멀티 검색 & 큐레이션 필터
- **날짜 프리셋 퀵 버튼**: 클릭 한 번으로 **오늘, 이번 주, 이번 달, 전체** 기간의 내역을 빠르게 조회합니다.
- **복합 필터링**: 날짜 범위 검색, 수입/지출 유형 필터, 카테고리 매칭 및 메모 키워드 입력 필터가 실시간으로 상호 연동되어 작동합니다.
- **오버랩 프리 반응형 모바일 디자인**: 모바일 세로 뷰포트에서는 달력이 상하로 깔끔하게 스택 배치되어 레이아웃 겹침 현상을 원천 방지합니다.

### 📊 시각적 통계 보고서 & 차트 연동
- **3대 분석 지표 산출**: 이번 달 **최다 지출 카테고리**, **최다 수입 항목**, 남은 예산 기준 **재정 안전도 등급**을 한글로 분석해 줍니다.
- **도넛 차트 (Doughnut Chart)**: 카테고리별 소비 및 수입 점유율을 시각화합니다.
- **트렌드 분석 막대 차트 (Bar Chart)**: 최근 6개월간의 수입과 지출 추이를 동시에 바 형태로 표기하여 흐름을 직관적으로 추적합니다.

### 💾 안전한 로컬 백업 & 가져오기
- **UTF-8 BOM CSV 내보내기**: 엑셀(MS Excel) 프로그램에서 한글이 깨지지 않도록 유도한 CSV 파일 저장 기능입니다.
- **CSV 데이터 백업 병합**: 이전에 백업했던 CSV 파일을 업로드하여 기존 데이터와 똑똑하게 병합합니다. (중복 ID 덮어쓰기 지원)

---

## 🛠️ 기술 스택 (Tech Stack)

이 프로젝트는 무겁고 복잡한 프레임워크나 패키지 매니저 없이, **브라우저 순수 성능(Vanilla JS)**만을 기반으로 극상의 렌더링 성능과 호환성을 확보하도록 설계되었습니다.

- **Structure**: Semantic HTML5
- **Styling**: Vanilla CSS (CSS Variables, Flexbox, CSS Grid)
- **Logic**: Vanilla ES6+ JavaScript
- **Icons**: FontAwesome v6.4.0 (CDN)
- **Charts**: Chart.js v4.4.0 (CDN)
- **Fonts**: Noto Sans KR (Korean), Outfit (English/Numbers)

---

## 🏗️ 시스템 아키텍처 및 데이터 흐름

```mermaid
graph TD
    UI[HTML/CSS View Interface] <--> JS_State[JS App State Manager]
    JS_State <--> LocalStorage[(Browser LocalStorage)]
    
    Sub_Form[1. Transaction Register Form] -->|Validation & Korean Helper| JS_State
    Sub_Filter[2. Multi Filter & Quick Presets] -->|Filtered Array| UI
    Sub_Chart[3. Chart.js Renderer] <-->|Aggregated Monthly Stats| JS_State
    
    Backup[4. CSV Import/Export Engine] <-->|UTF-8 BOM File IO| JS_State
```

---

## 🚀 로컬 실행 방법 (Quick Start)

별도의 의존성 설치(`npm install`) 없이 로컬 환경에서 즉시 실행이 가능합니다.

### 방법 1: 로컬 파일 직접 열기
1. 이 저장소를 클론하거나 ZIP 파일로 다운로드합니다.
2. 폴더 내의 `index.html` 파일을 크롬, 사파리, 엣지 등의 웹 브라우저로 더블클릭하여 바로 실행합니다.
   - 파일 경로: `C:\Users\이동욱\.gemini\antigravity\scratch\easy-budget-app\index.html`

### 방법 2: 정적 웹 서버 구동 (권장)
Node.js가 설치되어 있는 경우 아래 명령어로 로컬 서버 환경에서 더욱 매끄러운 모달 애니메이션과 차트 리사이징을 경험하실 수 있습니다.
```bash
npx serve C:\Users\이동욱\.gemini\antigravity\scratch\easy-budget-app
```
서버 실행 후 브라우저에서 `http://localhost:3000` (혹은 지정된 포트)로 접속하세요.

---

## 🤝 기여 방법 (Contributing)

이 프로젝트는 누구나 자유롭게 참여할 수 있는 **오픈소스**입니다! 버그 제보, 기능 제안, 성능 개선 등 모든 종류의 풀 리퀘스트(Pull Request)와 이슈(Issue) 제보를 환영합니다.

자세한 기여 규칙은 [CONTRIBUTING.md](./CONTRIBUTING.md) 파일을 참고해 주세요.

1. 이 프로젝트를 **Fork**합니다.
2. 새로운 기능 브랜치를 생성합니다 (`git checkout -b feature/AmazingFeature`).
3. 변경 사항을 커밋합니다 (`git commit -m 'Add some AmazingFeature'`).
4. 브랜치에 푸시합니다 (`git push origin feature/AmazingFeature`).
5. Pull Request를 생성합니다.

---

## 📄 라이선스 (License)

이 프로젝트는 **MIT 라이선스** 하에 배포됩니다. 자세한 내용은 [LICENSE](./LICENSE) 파일을 참고해 주세요.

---

## ✉️ 문의 및 피드백 (Feedback)
의견이 있으시거나 이슈가 발견된다면 [GitHub Issues](https://github.com/your-username/easy-budget-app/issues) 탭에 상세히 남겨주시면 정성껏 검토하겠습니다. 
여러분의 현명하고 똑똑한 지출 생활을 응원합니다! 🧚‍♂️

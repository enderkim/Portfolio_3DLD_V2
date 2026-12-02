# 포트폴리오 수정 가이드

현재 저장소는 빌드가 필요 없는 정적 웹사이트입니다. `index.html`을 시작점으로 사용합니다.

## 로컬 미리보기

`preview-site.cmd`를 실행하거나 저장소에서 다음 명령을 실행합니다.

```powershell
node tools/preview-site.mjs 4191
```

브라우저: http://127.0.0.1:4191/#home

수정 후 새로고침하면 반영됩니다. 서버 종료는 Ctrl+C입니다.

## 수정 위치

| 파일 | 내용 |
| --- | --- |
| `index.html` | 사이트 기본 구조, 메뉴, Contact 이메일 |
| `style.css` | Pretendard, 색상, 여백, 반응형 레이아웃, 전환 스타일 |
| `damascus.js` | 흑백·회색 다마스쿠스 층, 눈 모양 결, 내부 꿀렁임, 확장·분리·소멸 |
| `app.js` | 프로젝트 선택, 주소 이동, 고정 설명, 섹션 요약, 이미지 확대, 이메일 복사 |
| `content.js` | 프로젝트 기간, 역할, 사용 툴, 소개와 배너 |
| `outbreak.js` | 네 프로젝트의 실제 이미지, 영상, 상세 설명과 작업 근거 |
| `outbreak.css` | 기존 프로젝트별 미디어 배치. `style.css`가 새 작품집 스타일을 적용 |
| `biography.js` | 기존 소개 및 수상·현장 경험 콘텐츠 |
| `assets/` | 실제 작품 이미지 및 영상 |
| `assets/fonts/` | 로컬 Pretendard Variable 및 OFL 라이선스 |

이메일을 바꿀 때는 `index.html`과 `app.js`의 주소를 함께 수정합니다.

## 경험 구조

- 메인 심볼을 선택하면 해당 프로젝트의 문양으로 약 1.7초 동안 변형됩니다.
- 모든 선은 위아래 순서와 공통 흐름을 유지합니다. 변형 도중 다른 문양을 선택해도 현재 보이는 형태에서 연속적으로 이어집니다.
- 선택한 심볼을 한 번 더 클릭하거나 터치하면 프로젝트로 진입합니다. 심볼 바깥의 강 선을 클릭하거나 터치하면 선택이 풀립니다.
- `작품 안으로`를 선택하면 기존 심볼 SVG Path가 실제 상세 페이지의 마스크가 됩니다. 약 2.5초 동안 제목 위치로 이동·확대하며, 상세 DOM의 위치와 배율은 고정됩니다. `shape-transition.js`가 좌표·전체 화면 포함 크기·리사이즈를 계산합니다.
- 마스크 바깥은 `app.js`의 `entryDimming` 값으로 700ms 동안 최대 18% 검은 오버레이를 적용합니다. 오버레이는 상세 마스크보다 아래에 위치합니다.
- 호버는 `fluid-flow.js`의 `defaults`로 반경(180px), 최대 변위(25px), 추적 지연(120ms), 관성(400ms), 복원(1200ms)을 조절합니다. 기본 패턴과 프로젝트 점은 변형하지 않으며, 공통 변위 함수를 렌더링과 클릭 판정에 사용합니다.
- Index는 전환을 건너뛰고 프로젝트로 바로 이동합니다.
- 데스크톱 상세는 왼쪽 약 35% 설명 고정 / 오른쪽 약 65% 작품 흐름입니다.
- 왼쪽 진행 표시를 누르면 섹션으로 이동합니다. 위로 스크롤하면 이전 설명으로 돌아갑니다.
- 모바일에서는 설명과 작품이 순차적으로 나타납니다.
- 마지막에서 다음 프로젝트 또는 강으로 복귀를 선택합니다. 자동으로 넘어가지 않습니다.
- 모션 감소 설정, 모션 일시정지, 전환 건너뛰기와 키보드 탐색을 지원합니다.
- 이미지를 누르면 원본 비율로 확대합니다. Escape로 닫을 수 있습니다.

## 프로젝트 주소

GitHub Pages의 별도 서버 설정 없이 공유할 수 있는 해시 주소입니다.

- `#project/outbreak`
- `#project/backrooms`
- `#project/hallgrimskirkja`
- `#project/my-home`

그 외: `#home`, `#index`, `#about`, `#experience`, `#contact`.

## 검사

```powershell
node --check app.js
node --check damascus.js
node tools/check-site.mjs
node tools/check-reveal.mjs
node tools/check-fluid.mjs
```

`check-site.mjs`는 네 프로젝트의 렌더링, 리소스 경로, 폰트 파일, 문양 좌표, 모션 감소, 일시정지, 탭 비활성화, 전환 건너뛰기를 검사합니다.

## 배포

기존 `.github/workflows/deploy-pages.yml`을 유지합니다. `main`에 push하면 GitHub Pages 워크플로가 실행됩니다. 로컬 수정만으로 라이브 사이트는 바뀌지 않습니다.

이전 디자인의 `paging.js`, `motion.js`, `octopus.js`, `viewport.js`, `damascus.css`는 보존되어 있지만 현재 페이지에서 로드하지 않습니다.

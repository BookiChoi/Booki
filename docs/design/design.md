# Design spec (draft v0.3)

출처: Figma "JagiGyebal (복사)", 페이지 `Page 4` 한 장 + 사용자 설명/스크린샷 (2026-12-06).
Figma Variables 없음 → 값은 프레임 속성(get_design_context)이나 렌더 이미지 샘플링에서 가져옴.
토큰: [tokens.css](tokens.css). 스크린샷: [design-stills/](design-stills/) (`u*` = 사용자 제공, 숫자 = Figma 렌더).

> Figma MCP 무료 플랜 호출 한도 때문에 Frame 668(Airbnb), 673(Online retail), 675/676(디테일 3·4)은 직접 못 읽었음. 값이 `(?)`인 토큰은 확인 후 확정.

## 1. 페이지 인벤토리 → 사이트 페이지 (v0.2에서 사용자 설명으로 정정)

모든 프레임 1920×1080, 데스크톱 1종만.

| 사이트 페이지 | Figma 프레임 | 내용 | 스틸 |
|---|---|---|---|
| **Landing** | 649 (기본), 651 (커서 hover 상태) | 흰 배경, 가운데 "Booki" ExtraBold. 빨간 점 = **커스텀 커서** (§5) | 01, 02, u1 |
| **About** | 659 | 흰 배경, Medium 100px 긴 본문. 최종 문구는 `src/content/about.md` (Figma 텍스트는 자리채움) | 03, u2 |
| **Project list** | 663 | 검정 배경, 카드(파일)들이 기울어진 채로 가로 **캐러셀**. 예시 이미지는 흰 종이지만 실제로는 Netflix, NYC, Airbnb 등 프로젝트 카드. 우측 중앙 `( DATA )` 카테고리 라벨은 사이트에서 뺌 (사용자 결정) | u3 |
| **Project detail – 첫 화면 (hero)** | 667 Netflix, 668 Airbnb, 672 Yellow Cap, 673 Online retail | 풀스크린 단색 배경 + 큰 제목, 좌 인덱스 `01`. Figma의 우측 카테고리 `( BUSINESS )`는 사이트에서 뺌 (사용자 결정). **프로젝트마다 배경색/글자색 다름**. 커서 색 = 글자색 | 04, 05, u4 |
| **Project detail – 섹션** | 669, 674, 675, 676 | 검정 배경. 좌측 텍스트(번호 `001`, 제목, 본문, `( READ )`), 우측 애니메이션 figure. **섹션 구성은 프로젝트마다 다름**. figure 크기/위치는 "이런 느낌" 수준의 대략 배치 (화면 밖으로 넘친 것도 의도 아님) | 06, 07, u5 |
| Skills | 없음 | **보류** (사용자 결정) | – |
| (참고) 스크린샷 7장 | 572:440–446 | 캔버스에 붙여둔 레퍼런스 | – |

## 2. 색상

| 토큰 | 값 | 용도 |
|---|---|---|
| `--color-white` | #ffffff | 라이트 페이지 배경 |
| `--color-ink` | #151515 | 기본 글자색 ("Booki" 기본색 포함). 라벨의 #1e1e1e도 여기로 통합 |
| `--color-cursor` | #FF0000 | 커서 기본색 |
| `--color-hover-text` | #FF3E21 | 커서가 올라간 글자색 |
| `--color-cursor-overlap` | #00C1DE | 검정 커서와 글자가 겹친 부분 |
| `--color-black` | #000000 | 커서 hover 상태, 리스트/디테일 섹션 배경 |
| `--color-netflix-red` | #e50914 | Netflix hero 배경, 섹션 악센트 (사용자 결정, Figma는 #f23232) |
| `--color-lilac` | #ebb9f2 | 섹션 `( READ )` 라벨 |
| `--color-airbnb-pink` | #ff385c | Airbnb hero 배경, 섹션 악센트 |
| `--color-yellow` | #f2c634 | Yellow Cap hero 배경 |
| `--color-blue` | #2e97ff | Online retail hero 배경 (사용자 결정) |

**프로젝트 테마** (`[data-project]` 하나로 전환):
- `--project-bg` / `--project-fg`: hero 배경/글자 (커서 색 = `--project-fg`). 글자색은 모든 프로젝트 #151515 (사용자 결정)
- `--project-accent`: 섹션의 번호·네비 라벨. Netflix에선 hero 배경색과 같음 → 기본값을 `--project-bg`로 두고 다를 때만 덮어씀.
- `--project-label`: 섹션의 `( READ )`. 두 디테일 모두 lilac.

figure에는 따로 배경(패널)이 없음: canvas는 투명하고 페이지의 검정(`--dark-bg`) 위에 바로 놓임. 그리드는 figure 가장자리로 갈수록 사라져서 상자처럼 보이지 않음 (사용자 결정, Figma 패널은 #0c0c0c).

figure 내부(그리드 8% white, dim 40% white)는 Figma에 없어서 animation-reference.md 값을 사용.

## 3. 타이포그래피

**폰트: ES Allianz 하나로 통일** (사용자 결정). 사용자가 올린 정식(non-TRIAL) 파일: **Regular 400, Italic 400, Extrabold 800, Extrabold Italic 800** (정적 폰트, otf/ttf/woff/woff2). 사이트에는 woff2만 사용 → `public/fonts/`에 복사해 둠.
- Figma는 **Book**(섹션 본문)과 **Medium**(About 본문, 섹션 제목 `001`/"The answer first")도 쓰는데 이 두 파일은 없음.
- **임시 매핑: Book → Regular 400, Medium → Regular 400.** 브라우저가 가짜 굵기를 만들지 않게 `font-synthesis: none` 권장. 파일을 구하면 `--weight-book`/`--weight-medium`만 바꾸면 됨. (사용자 확인 대기)
- figure 안의 캔버스 모노 라벨(QUESTIONS WAITING 등)은 애니메이션 쪽 결정 사항이라 여기선 다루지 않음.

| 토큰 | Figma | 사용처 | 굵기 | 자간 | 정규화 |
|---|---|---|---|---|---|
| `--text-display-xl` | 263.003px | 디테일 hero 제목 | ExtraBold | -6% (대문자 2줄 -8%) | 264, 13.75vw |
| `--text-display-l` | 238.781px | 랜딩 "Booki" | ExtraBold | -4% | 240, 12.5vw |
| `--text-h1` | 100px | About 본문 | Medium | -6% → -3% (사용자 결정) | 그대로 |
| `--text-hero-index` | 100px | hero 인덱스 `01` | ExtraBold | -6% | 그대로, 5.2083vw |
| `--size-title` | 50px | 섹션 제목 | Medium | -6% | 크기는 그대로, 사용자 결정으로 Extrabold, 자간 -4%, 행간 0.95 |
| `--size-lede`, `--size-body` | 23px / lh 25px | 섹션 결과, `<Read>` 글 | Book | -6% | Figma는 한 크기. 사용자 결정으로 28px(자간 -1%, 행간 1.35) / 19px(자간 0, 행간 1.6) |
| `--text-label` | 12px | 네비/카테고리/READ | Regular | +2%, uppercase | 그대로 |

- 예외: `( CODE )` 모달의 코드만 시스템 고정폭 글꼴(`--font-code`). 글꼴 파일은 없음 (사용자 결정).
- 자간은 px → em으로 변환 (전부 -6% 근처라 일관됨).
- span 단위 수동 커닝(NETFLIX, Booki)은 무시하고 폰트 기본 커닝 사용.
- 디스플레이 크기는 `vw` 비례 + `clamp`. 디테일 hero의 제목, 인덱스, 좌우 여백(`--page-inset-fluid`)은 최소 크기 없이 1920 비율로 줄어듦 (사용자 결정). 12px 라벨은 줄이지 않고, 1024px 미만에서만 제목 아래 가운데로 옮김 (겹침 방지, 사용자 결정).

## 4. 간격 / 레이아웃

- **좌우 대칭**으로 정리 (Figma 좌 50 / 우 33은 대략 배치였음, 사용자 확인). 콘텐츠 인셋 양쪽 48px(`--page-inset` = `--space-7`, 50에서 반올림), 상단 크롬(▲ 로고, `( ABOUT )`) 인셋 양쪽 24px(`--chrome-inset`, 23/33에서 정리). 로고 27px.
- hero: 인덱스 좌측 세로 중앙, 제목 정중앙. 카테고리 라벨 없음 (사용자 결정). 제목은 NETFLIX, AIRBNB, THE YELLOW / CAP, ONLINE / RETAIL (668, 673은 프레임을 못 읽어 사용자 확인으로 정함). 등장 애니메이션 없음.
- hero 도구 줄: 왼쪽 아래, 인덱스와 왼쪽을 맞춤(`--page-inset-fluid`), 아래 여백 `--chrome-inset`, 라벨 스타일, 쉼표로 이어 씀. 본 분석에 실제로 쓴 도구만, 검증에만 쓴 것은 제외 (사용자 결정, Figma에 없음. 위치는 구현하며 정함).
- About: 왼쪽 정렬, 첫 줄 대문자 윗변 y302(`--about-top`), 글 너비 약 1280px(`--about-measure`), 줄 간격 107px(`--leading-about`). 전부 스틸에서 측정. 문단 사이 한 줄, 글 아래 160px은 Figma에 없어 정한 값. 자간은 -3%(`--tracking-about`, 사용자 결정, Figma는 -6%). 좁은 창에서는 최소 크기 없이 1920 비율로 줄어듦 (사용자 결정).
- About 헤더: 로고와 같은 줄 오른쪽에 `( EMAIL )` `( LINKEDIN )` `( GITHUB )` `( RESUME )` `( PROJECTS )`. 다른 헤더 링크와 같은 스타일, 간격 `--space-5`. 로고 옆에 다 들어가지 않으면(약 510px 이하) 오른쪽 정렬로 아래 줄에 이어지고, 본문은 그 아래에서 시작. 그보다 넓으면 본문은 Figma 위치(`--about-top`) 그대로. 메일과 `( PROJECTS )`를 뺀 나머지는 새 탭에서 열림. 이력서 파일은 `public/resume.pdf` (사용자 결정, Figma에 없음).
- About 오른쪽 칸: `( TIMELINE )`과 `( SKILLS )`. 본문은 왼쪽 약 70%(`--about-measure` 그대로), 오른쪽 칸은 25%(`--about-side-col`), 윗변은 본문 첫 줄의 대문자 윗변과 같음. 라벨 크기(`--text-label`), 제목은 Extrabold, 항목은 Regular이고 쉼표로 이어 씀. 연도 칸 `--about-years-col`. 본문이 스크롤되는 동안 제자리에 고정(sticky)되고 헤더 밑으로 들어가지 않음. 창이 낮아 다 들어가지 않으면 고정하지 않음. 1024px 미만에서는 고정 없이 본문 아래로 내려감 (사용자 결정, Figma에 없음).
- 섹션 구현: 번호와 제목 사이, 본문 위치는 토큰(`--section-*`). 텍스트 컬럼은 좁은 창에서 줄어들고(최소 288px), 1920보다 넓은 창에서는 전체를 1920 너비로 가운데 둠. 1024px 미만에서는 글 아래에 figure.
- 섹션 글자 위계 (사용자 결정, Figma와 다름. 차분하고 여백이 있게): 번호 `001` `--text-dim`(같은 줄 오른쪽 끝에 `( READ )`), 아래 24px → 두 톤 제목(`title`은 `--text-strong`, `titleRest`는 `--text-title-rest`, 항상 새 줄), 아래 32px → 결과 `--text-lede`, 아래 40px → `<Read>` 글 `--text-body`(결과보다 밝음, 문단 간격 1em, 최대 34em) → `<Pull>` 펀치라인 한 줄(32px, Extrabold, `--text-strong`, 위 40px) → `<Credit>` 출처 한 줄(12px, `--text-dim`, 위 24px). 굵은 강조는 Extrabold, `--text-strong`, 섹션당 1~3개. 캡션은 `Fig. 0X 제목.`만 `--text-strong`, 나머지는 `--text-dim`, 행간 1.5, 최대 34em.
- `( READ )`: 링크가 아니라 펼치기 버튼 (사용자 결정). 처음에는 결과만 보이고, 번호와 같은 줄, 텍스트 컬럼 오른쪽 끝에 있음. 누르면 결과 아래에 자세한 글이 열리며 라벨이 그 자리에서 `( CLOSE )`로 바뀜. `--read-duration`(400ms), reduced-motion이면 즉시. 자세한 글이 없는 섹션은 라벨도 없음.
- `( CODE )`: `( READ )` 왼쪽에 같은 스타일과 같은 커서 규칙, 간격 `--space-5`. 누르면 그 섹션의 결과를 계산한 코드가 모달로 열림: 한 문장 설명(`--size-lede`) → 코드(`--size-eyebrow`, 글꼴 `--font-code`. 주석과 docstring은 `--text-dim`, 문자열과 숫자는 `--project-accent`, 키워드는 `--text-strong` Extrabold, 나머지는 `--text-body`. 생략 표시는 Python `# ...`, SQL `-- ...`. 공통 들여쓰기는 화면에서만 빼고 첫 줄 주석에 밝힘. 줄바꿈 없이 긴 줄은 가로 스크롤) → GitHub 링크(`--size-caption`, 밑줄). 패널은 검정 배경에 1px `--dark-dim` 테두리, 뒤 페이지는 검정 80%로 덮음. Esc, `( CLOSE )`, 바깥 클릭으로 닫힘. `--read-duration`으로 페이드, reduced-motion이면 즉시. 긴 코드는 모달 안에서 스크롤. 계산 코드가 없는 섹션에는 라벨도 없음 (사용자 결정, Figma에 없음).
- 섹션 (Figma 수치): 텍스트 컬럼 486px, 번호 y78 → 제목 y132 → 본문 y285 → READ y401. 글자 위계를 바꾼 뒤로 번호 아래의 위치는 Figma와 다름. figure는 대략 배치라 수치 대신 텍스트 컬럼 오른쪽 나머지 영역 전체를 씀: 위는 번호 높이(y78), 아래는 캡션까지, 오른쪽은 페이지 인셋. 고정 비율 없이 창 높이에 따라 커지고, 그림은 영역의 끝에서 끝까지 그려 캡션과 왼쪽을 맞춤 (사용자 결정). 쌓인 레이아웃(1024px 미만)에서만 16:9.
- 간격 스케일: 4px 기반 `--space-1..11` (4–160). Radius 없음, 그림자 없음.
- 브레이크포인트: 모바일 디자인 없음. 섹션 세로 스택 전환점 1024px 제안.

## 5. 커스텀 커서 (확정)

색
| 화면 | 커서 기본색 |
|---|---|
| 랜딩 | #FF0000 (`--cursor-color`) |
| 프로젝트 리스트 | #FFFFFF (`--cursor-list-color`) + `mix-blend-mode: difference` — 검정 위에서 흰색, 카드 위에서는 반전 (사용자 결정) |
| About | #000000 — 사용자 결정 (Figma는 빨간 점) |
| 디테일 hero | 글자색 (`--project-fg`) — 사용자 지정 |
| 디테일 섹션 (검정) | 프로젝트 악센트 (`--project-accent`) — 추천안 채택 |

**규칙: 점은 어떤 글자도 가리지 않는다. 모든 화면에서 항상** (사용자 결정). 점이 글자(본문, 라벨, 링크, HUD, 캡션, 헤더, 버튼, 이미지 속 글자)와 겹쳐도 글자는 읽혀야 한다.
- 아래 hover 효과가 정해진 글자(`data-cursor-target`)는 그 색 규칙을 그대로 쓴다: 점 위에 색을 바꾼 복제 텍스트를 올리고 점 모양으로 자른다.
- 프로젝트 리스트: 흰 점을 difference로 섞어 점 아래의 모든 것이 반전된다. 렌즈 없음.
- 그 외 모든 글자(디테일 hero, 디테일의 검정 섹션): 점 아래에 렌즈(`backdrop-filter`, `--cursor-lens`)를 두어 그 자리의 화면을 흑백으로 바꾸고, 점을 그 위에 블렌드한다(`--cursor-blend`). 점 안의 배경은 점 색 그대로, 글자는 검정 페이지에서 검정, 디테일 hero에서 흰색으로 보인다. canvas에 그린 글자와 카드 이미지에도 적용된다.
- 라이트 페이지(랜딩, About)에는 렌즈가 없다. 그곳의 글자는 모두 target이어야 한다.

hover 효과 (사용자 설명 + 추천안 채택)
- **큰 디스플레이 텍스트** ("Booki"): 커서가 #000000으로, 글자 전체 #FF3E21, 커서와 겹친 부분만 #00C1DE. 겹침은 시안색 복제 텍스트 + `clip-path: circle()`을 커서 위치로 갱신.
- **디테일 hero 제목**: 점이 글자 모양에 닿으면 점은 #FFFFFF(`--cursor-title-color`), 점과 겹친 글자는 `--project-bg`, 나머지 글자는 `--project-fg` 그대로. "Booki"와 같은 겹침 방식. hero의 다른 곳에선 `--project-fg` (사용자 결정).
- **hover 판정**: 점(원)이 글자의 실제 모양에 닿을 때 시작. 글자를 감싼 사각형 기준이 아님. 닿으면 텍스트 전체가 바뀜.
- **`( PROJECTS )` (디테일 페이지, About)**: 디테일에서는 `( ABOUT )` 왼쪽, About에서는 `( ABOUT )` 대신, 같은 스타일과 같은 커서 규칙. 랜딩의 프로젝트 리스트(캐러셀)로 바로 이동 (`#projects`, hero가 아님). 디테일의 두 링크 간격 `--space-5` (사용자 결정, Figma에 없음).
- **`▲`, `( ABOUT )` (라이트 페이지)**: 큰 텍스트와 같은 3색 효과, 점 크기는 25px 그대로. 점은 헤더보다 위 층 (사용자 결정, 이전 안은 글자색만 변경).
- **`▲`, `( ABOUT )` (검정 페이지)**: 점 색은 그대로, 점과 겹친 글자만 #000000, 나머지는 hover색(리스트 #FF3E21, 디테일 `--project-accent`). 검정 배경에선 검정 점이 안 보여서 (사용자 결정).
- **`▲`, `( ABOUT )` (디테일 hero)**: 점과 글자가 같은 색이라, 점과 겹친 글자만 배경색(`--project-bg`)으로 바뀜 (사용자 결정).
- **About 본문과 오른쪽 칸**: 점은 #000000 그대로이고, 글자 모양에 닿으면 점과 겹친 글자만 #FFFFFF(`--cursor-text-overlap-color`). 나머지 글자색은 그대로 (사용자 결정).
- **About의 `( PROJECTS )`와 연락처 링크**: 라이트 페이지의 `( ABOUT )`와 같은 3색 효과 (사용자 결정).
- **`( READ )`, `( CODE )`, 모달의 `( CLOSE )`**: 검정 페이지의 헤더 링크와 같은 겹침 효과. 점은 `--project-accent`, 점과 겹친 글자는 #000000, 나머지 글자는 `--project-accent` (사용자 결정).
- 프로젝트 리스트 카드: 커서 효과 없음, 카드 자체 반응(§6). 흰 점이 difference로 섞여 점 아래의 카드와 글자가 반전되어 둘 다 읽힌다.

구현
- `cursor: none` + `position: fixed` 원 하나, `pointermove` → rAF로 `transform`만 갱신.
- 터치 기기(`pointer: coarse`)에서는 커스텀 커서 끔.

## 6. 프로젝트 리스트 캐러셀 (확정)

- 움직임은 사용자의 예전 사이트(책 캐러셀)를 2D로 옮긴 것 (사용자 결정). 카드마다 스프링(70 / 12, 살짝 overshoot)으로 목표를 따라감.
- **등장**: 리스트가 화면 절반을 넘으면 카드가 왼쪽부터 차례로 아래에서 올라옴. 완전히 나갔다 들어오면 다시 재생.
- **자동 흐름**: 입력이 3초 없으면 왼쪽으로 천천히 흐름 (무한 루프, `--carousel-speed`).
- **포인터 파도**: 포인터 근처 카드가 함께 조금 올라옴 (gaussian, 반경 약 카드 1장, `--card-wave`).
- 마우스가 프로젝트 카드에 올라가면 **흐름 멈춤** + 해당 카드가 **앞으로 튀어나옴**: 크기는 그대로 위로 60px(`--card-hover-lift`) + z-index 올림 (Figma 663 기준, 사용자 확인). 3D 회전/원근 없음 — 레퍼런스(u3)의 평면적인 기울어진 종이 느낌 유지.
- 카드 클릭 → 해당 프로젝트 디테일 페이지.
- 카드는 각자 약간씩 다른 기울기, 서로 겹침 (u3 그대로). 크기와 기울기는 u3에서 측정해 토큰으로 둠. 왼쪽 카드가 오른쪽 카드 위.
- **간격은 모두 같음** (`--card-interval`, 480px. 사용자 결정, u3은 간격이 제각각이고 평균 416px).
- **한 바퀴** = 컬렉션의 프로젝트 카드만 `order` 순서대로. 빈 카드는 없음 (사용자 결정). 화면을 채우기에 모자라면 전체를 같은 순서로 반복하므로 같은 프로젝트가 화면에 두 번 보일 수 있음. 반복된 카드는 스크린 리더와 Tab 순서에서 제외.
- **드래그**: 좌우로 끌 수 있고, 놓으면 관성(friction 4) 뒤 가장 가까운 슬롯에 정렬. 슬롯은 u3의 첫 카드 위치 기준. 드래그는 클릭으로 처리하지 않음.
- **휠**: 가로 휠은 캐러셀을 움직이고 멈추면 정렬, 세로 휠은 페이지 스크롤.
- **카드 이미지는 프로젝트별로 AI 생성** (Netflix, NYC/Airbnb, Yellow Cap, Online retail). 기준: u3처럼 흰 종이/포스터 느낌, 상단에 큰 타이포, 반투명 레이어, 평면 사진 질감. 3D 렌더 느낌 금지. 생성은 별도 작업.
- `prefers-reduced-motion`이면 자동 흐름 끄고 가로 스크롤만 (프로젝트마다 한 장).
- 우측 카테고리 라벨(`( DATA )`)은 없음 (사용자 결정). 디테일 hero에도 없음. `category`는 frontmatter에만 남기고 화면에 그리지 않음.

## 7. 화면 전환 (추천안 채택)

- 랜딩(흰색) → 리스트(검정): 리스트 섹션이 화면 절반을 넘으면 배경을 `--surface-fade`(500ms)로 페이드. 커서는 빨강(#FF0000)에서 흰색 difference 점으로 바뀜. reduced-motion이면 즉시 전환.
- 디테일 hero(프로젝트 색) → 섹션(검정): 첫 섹션이 화면 절반을 넘으면 같은 방식으로 페이드. 헤더와 커서는 `--project-accent`로 바뀜 (사용자 결정).
- 랜딩 ↔ 리스트 스냅: 각각 한 화면이고, 스크롤은 항상 둘 중 하나에서 멈춤 (CSS `scroll-snap-type: y mandatory`, 이 규칙은 `index.astro`에). reduced-motion이면 스냅 없이 일반 스크롤.
- 디테일 페이지 스냅: hero와 각 섹션이 한 화면이고, 스크롤은 항상 그중 하나에서 멈춤 (사용자 결정). `( READ )`를 열어도 한 화면 안에 들어와야 함. 낮은 창에서 섹션이 창보다 길면 먼저 섹션 안에서 스크롤되고, 끝에 닿은 뒤 새 제스처가 와야 다음 화면으로 넘어감 (사용자 결정). figure 높이는 창 높이를 따라감. 높이 800px 미만이거나 16:9보다 납작한 창에서는 섹션 간격만 좁아지고 글자 크기는 그대로 (`tokens.css`의 media query, 사용자 결정). 1024px 미만이거나 reduced-motion이면 스냅 없음.

## 8. 남은 질문

1. Book / Medium 파일을 구할 수 있는지? 없으면 Regular로 대체 (현재 기본값).

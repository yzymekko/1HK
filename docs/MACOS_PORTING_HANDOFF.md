# yzy-1HK macOS 이식 핸드오프 기능명세서

> **기준 버전:** `v2.2.1` (`yzy-1HK 2.2`)  
> **기준 저장소:** `yzymekko/1HK` (`index.html` 단일 파일 기반 웹 편집기 + AHK v2 코드 생성기 + Chrome MV3 브리지 확장프로그램)  
> **작성 목적:** macOS 네이티브(예: Swift/AppKit + Accessibility + CGEventTap + ScreenCaptureKit) 또는 크로스플랫폼 앱으로 전체 기능을 빠짐없이 이식하기 위한 단일 기준 문서

---

## 1. 프로젝트 전체 구조 및 실행 아키텍처

### 1.1 저장소 디렉터리 구조
```text
yzymekko/1HK/
├── index.html                      # 웹 편집기 UI + 상태 저장 + AHK v2 코드 생성기 + 내장 런타임 템플릿 (약 12,915줄, 단일 HTML)
├── chrome-extension/               # Chrome MV3 탭 브리지 확장프로그램 (로컬 HTTP 롱폴링)
│   ├── manifest.json               # MV3 매니페스트 (tabs, alarms, host_permissions: 127.0.0.1:41973)
│   ├── background.js               # 서비스 워커 (196줄, /poll & /event 통신)
│   └── README.txt                  # 사용자 설치 안내
├── landing/
│   └── index.html                  # 공식 소개 페이지
└── backups/                        # 로컬 백업 예시 파일(.ahk, .json) — 이식 시 참조 제외(업무 경로/문구 포함 가능)
```

### 1.2 `index.html` 내부 모듈 인벤토리 (`<script>` 블록 기준)
| 라인 | `<script id>` | 역할 |
|---|---|---|
| 12 | *(unnamed)* | 코어 UI 프레임, 아이콘, 기본 `ACTIONS` 정의 |
| 305 | `v145-default-delay-runtime` | 동작 후 기본 대기(`defaultActionDelayMs`) 주입 런타임 |
| 652 | *(unnamed)* | `state` 저장소(`localStorage` / `IndexedDB`), `commit` / `undo` / `redo` (최대 60스텝), 키 라벨 테이블 |
| 1050 | `v02-bundle-repeat-engine` | 자동화 컨테이너 액션(`bundle`, `repeat`, `stage`) |
| 1186 | `v03-selection-engine` | 자동화 노드 다중 선택/편집 |
| 1454 | `v04-action-collections-engine` | 재사용 동작 묶음(`actionCollections` / `actionSets`) |
| 1521 | `v06-advanced-actions-engine` | 고급 액션(`window`, `pageWait`, `imageWait`, `folderOpen`, `link`) |
| 1624 | `v07-clipboard-script` | 자동화 내 클립보드 액션(`clipCopy`, `clipPaste`, `clipPastePlain`, `clipSave`, `clipRestore`) |
| 1693 | `v08-replace-script` | 자동 치환(`replaceGroups`) UI/데이터 |
| 1764 | `v09-keymap-script` | 키 매핑(`keymapGroups`) UI/데이터 |
| 1830 | `v010-clipboard-tools-script` | 멀티 클립보드 슬롯(`clipboardGroups`) + 텍스트 변환(`clipboardTools`) UI |
| 1984 | `v011-files-script` | 기타핫키 / 파일 워크플로우(`fileJobGroups`, `ETC_SOLO_DEFS24`) UI |
| 2461 | `v012-ahk-generator` | AHK v2 코드 생성기 및 런타임 템플릿 (`buildAHK12`, `E1_SmartTransform`, `E1_FilePortal`, `E1_DownJump`, `E1_FolderBind*`, `E1_KR*`) |
| 5078 | `v0121-navigation-qa` | 내비게이션/검증 보조 |
| 5194 | `v0122-ux-patch` | UX 패치 |
| 5367 | `v013-script` | 편집기 보조 UI |
| 5795 | `helperSource14` (`text/plain`) | 좌표(`Ctrl+Shift+F8`/`F9`) 및 창 정보(`F10`) 측정기 AHK v2 소스 |
| 6178 | `v014-legacy-essentials-script` | `설정`(`openRuntimeSettings14`), `리더키`(`openLeaderManager154`), `창핫키`(`windowSlotGroups`, `WIN_HOTKEY_DEFS14`, `WIN_LAYOUT_DEFS19`, `HUD_THEMES151`), `E1_Bridge*`, `E1_WinSlot*`, `E1_WinHist*`, `E1_TabHist*`, `E1_WinClearAll`/`RestoreAll`, `E1_WinCapture`/`E1_Cap*`, `applyLeaderKey14`, `openBuilder14` |
| 8259~8939 | `v143`~`v157` | 비활성 동기화, 인스펙터 저장, 보호 모달 백드롭, 워크플로우 색상, 모달 드래그, 동작 추가 단축키, 리스트 리사이즈(`easy1hk.listWidths.v154`) |
| 9349 | `easy1hk-177-version-finalizer` | 빌드 버전(`#buildVerBadge`)을 `<title>`, 사이드바, 푸터 등에 일괄 동기화 |
| 11222 | `yzy1hk-industrial-runtime` | 다크/라이트 테마(`easy1hk_theme_v2`), 상단 바 레이아웃 조정 |
| 11361 | `v19-fn2-manager` | FN2 레이어 키보드 매니저 (`state.fn2Config`) |
| 11518 | `v020-cloud-slots-script` | GitHub 비공개 저장소 클라우드 슬롯 백업/복원 (`yzy1hk_cloud_cfg_v1`) |
| 12035 | `v021-chrome-ext-zip-script` | `chrome-extension/`을 브라우저에서 `.zip`으로 생성·다운로드(`downloadChromeExtZip21`) |
| 12262 | `v022-kbmap-script` | 키보드 단축키 체계 맵 + 메모/중요도(`state.kbMapMemos`) + 상단 버튼 순서 고정 |

### 1.3 현재 동작 방식 및 앱 생명주기
- **현재 구조:** 웹 편집기(설정 UI, GitHub Pages 배포) → 단일 `.ahk` 파일 생성·다운로드(`yzy-1HK_v2.2.1.ahk`) → Windows에서 AutoHotkey v2 상주 실행.
- **macOS 이식 권장 구조:** 설정 UI와 상주 런타임 엔진이 분리된 구조가 아닌, **단일 상주 앱(Menu Bar Agent + Settings Window)** 구조로 통합(설정은 JSON 저장 즉시 런타임 핫 리로드).
- **현행 런타임 생명주기 (생성 AHK 기준):**
  - `#Requires AutoHotkey v2.0`, `#SingleInstance Force`, `#UseHook`, `Persistent`
  - **비상 종료 키:** 기본 `Ctrl + Alt + F4` (`DEFAULT_STOP = {ctrl:'A', alt:'A', key:'F4'}`) + 항상 예약되는 보조 종료 키 **`Pause`**.
  - **전역 충돌 검사:** 비상 종료 키, 리더 키, 자동화, 키매핑, 클립보드, 파일작업, 창핫키 전체를 대상으로 `conflictEntry14()` 검사 수행.
  - **종료 정리:** `OnExit(E1_BridgeStop)`으로 `127.0.0.1:41973` 리스닝 및 롱폴링 소켓 종료.
  - **버전 관리:** `#buildVerBadge` 기준 `v<major>.<minor>.<patch>` (`v2.2.1`). 다운로드 파일명은 `yzy-1HK_<ver>.ahk` (전체 프로젝트) / `<자동화이름>_<ver>.ahk` (단일 자동화).

---

## 2. 전체 기능 카탈로그 (UI·생성기·런타임 전수 조사)

### 2.1 창·탭 관리 (`창핫키`)
#### A. 설정기능 — 창기억 · 창호출 슬롯 (`windowSlotGroups[].slots[]`, `slotKind !== 'folderBind'`)
- **기억 (`E1_WinSlotRemember(slotKey, slotName, chromeTab := 1, singleOnly := 0)`):**
  - 현재 활성 창(`WinExist("A")`) 저장. `chromeTabAuto !== false`이고 활성 프로세스가 `chrome.exe`면 활성 탭(`{kind:"tab", tabId, windowId, hwnd, name, norm, idx}`)으로 저장.
  - 이미 스택에 존재하는 창/탭에서 기억 단축키를 다시 누르면 **기억 해제**.
  - `v153`부터는 항상 `singleOnly = 0`(스택 허용)으로 생성.
- **호출 (`E1_WinSlotRecall(slotKey, slotName, viewMode := "list", restoreZ := 1)`):**
  - **0개:** 안내 알림 표시.
  - **1개:** 자동으로 `E1_WinSlotPeek(slotKey, slotName, restoreZ)`(**창깜빡**)로 동작.
  - **2개 이상:** 남아 있는 `E1_PeekState` 제거 후 스택 순환 + 플로팅 HUD(`E1_SlotHudShow`) 표시.
  - `E1_CycleSeqTick` 기준 **1100ms** 이내 재입력 시 현재 순환 순서를 유지.
- **Peek / Z-order 원위치 복원 (`E1_WinSlotPeek`, `E1_WinPeekRestore`, `E1_WinPeekReZ`):**
  - `원위치` 체크(`peekBehavior === 'restore'`, 기본값 `switch` = 단순전환) 시, 대상 창 위에 있던 가시/비최소화/비-cloaked 창 목록을 아래→위 순으로 `anchors[]` 저장(`E1_WinZAnchorAbove`).
  - `v2.2.1` 기준: **블로킹 `WinWaitActive`/`Sleep` 제거**, 직전 창(`prevHwnd`)을 즉시 활성화한 뒤 `SetWindowPos(..., 0x4213)`(`SWP_NOSIZE|SWP_NOMOVE|SWP_NOACTIVATE|SWP_NOOWNERZORDER|SWP_ASYNCWINDOWPOS`)로 즉시 Z-order 복원 + **35ms 1회성 타이머(`E1_WinPeekReZ`)**로 보정(`WinExist("A") != targetHwnd`일 때만).
  - 최소화됐던 창(`wasMin`)은 직전 창 활성화 후 최소화.
  - 같은 크롬 창 내 탭 간 Peek일 때는 탭 전환만 수행(`E1_ChromeTabActivateEntry`).
- **플로팅 HUD (`E1_SlotHudShow`, `E1_WinCycleHudShow`):**
  - 창 옵션: `+AlwaysOnTop -Caption +ToolWindow`, 투명도 **240/255**, DWM 둥근 모서리(`attr 33 = 2`), DWM 테두리 색상(`attr 34`, BGR `COLORREF`).
  - 자동 닫힘 타이머: **`-1000ms`** (1초). 상단 헤더(`hdrH = 26`, 드래그 이동 가능, `E1_CycleHudX`/`Y` 기억).
  - 치수 (`v152` 고정 폭 기준):
    - **리스트 모드:** `cols = 1`, `tileW = 460px` 고정, `tileH = 34px`, `gap = 4px`, `pad = 8px`, 텍스트 최대 폭 `386px` (`...` 말줄임 + Win32 `SS_ENDELLIPSIS` `+0x8000`).
    - **그리드 모드:** `cols = (n<=2 ? n : (n<=6 ? 3 : 4))`, `tileW = 210px`, `tileH = 58px`, `gap = 6px`, `pad = 8px`, 28자 초과 시 `...`.
  - 제목 정제(`E1_HudCleanTitle`): 탐색기 `및/외 N개 탭 - 파일 탐색기|File Explorer`, 크롬 `- Google Chrome` 접미사 제거.
  - **6종 테마 (`HUD_THEMES151`, 기본값 `green`):**

| ID | 이름 | 배경(`bg`) | 헤더 배경(`hdrBg`) | 헤더/기본 텍스트(`hdrTxt`/`normTxt`) | 구분선(`sep`) | 활성 배경(`actBg`) | 활성 텍스트(`actTxt`) | DWM 테두리(`dwm`, BGR) |
|---|---|---|---|---|---|---|---|---|
| `green` | 초록 (매트릭스) | `#060C08` | `#0B1A10` | `#4ADE80` | `#1F5E34` | `#0F351D` | `#BBF7D0` | `0x00345E1F` |
| `orange` | 주황 (앰버) | `#0C0906` | `#1B1209` | `#FB923C` / `#FDBA74` | `#7C4410` | `#381E0A` | `#FFEDD5` | `0x0010447C` |
| `blue` | 파랑 (사이버) | `#06090F` | `#0B1320` | `#60A5FA` / `#93C5FD` | `#1E4D7C` | `#0E2947` | `#DBEAFE` | `0x007C4D1E` |
| `purple` | 보라 (바이올렛) | `#09060E` | `#140E21` | `#C084FC` / `#D8B4FE` | `#522D80` | `#28143F` | `#F3E8FF` | `0x00802D52` |
| `red` | 빨강 (크림슨) | `#0D0607` | `#1D0D0F` | `#F87171` / `#FCA5A5` | `#7A2129` | `#3C1115` | `#FEE2E2` | `0x0029217A` |
| `mono` | 화이트 (모노) | `#0A0B0D` | `#15181C` | `#E5E7EB` / `#D1D5DB` | `#475467` | `#252A32` | `#FFFFFF` | `0x00675447` |

#### B. 단독 창호출 — 앱 실행·순환 (`!hasRem && recallMode === 'appCycle'`)
- 프리셋(`APP_CYCLE_PRESETS19`): `chrome.exe`, `explorer.exe`, `EXCEL.EXE`, `Code.exe`, `Hwp.exe` + 직접 입력.
- 동작(`E1_WinAppCycle`):
  - **창 0개:** `appRun`(비어 있으면 `appExe`) 실행.
  - **창 1개:** 자동으로 **창깜빡**(원위치 체크 반영)으로 동작.
  - **창 2개 이상:** 순환 + 선택 시 `appCycleView` (`""` | `"grid"` | `"list"`) HUD 표시.
  - 레거시 함수 `E1_WinAppPeek`도 코드베이스에 존재하나 `v153`부터는 `E1_WinAppCycle`로 통합 생성.

#### C. 고정기능 — 창 배치 (`WIN_LAYOUT_DEFS19`, `state.runtimeSettings.winLayout`)
- `stepPct`: 기본 **`10%`** (범위 `5~30%`). 각 항목 주(`hotkeys`)·보조(`hotkeys2`) 단축키 2개 지원.
- `left` (**좌측 배치**): 같은 창 연속 입력 시 작업영역 너비 비율 **`[0.5, 2/3, 1.0, 1/3]`** 순환.
- `right` (**우측 배치**): 오른쪽 기준 동일 비율 순환.
- `widen` / `shrink` (**가로폭 확대/축소**): 작업영역 너비의 `stepPct%` (최소 `40px`) 증감, 최소 너비 `240px`. 좌/우 기준변 자동 판별(근접 오차 `24px`).
- `fill` (**화면 채우기**): 최대화 토글(`WinMaximize` ↔ `WinRestore`).
- Windows 보정: `DwmGetWindowAttribute(9)`(확장 프레임 경계)로 투명 그림자 오차(최대 `16px`) 보정(`E1_WinFrameRect`, `E1_WinMoveExact`).

#### D. 고정기능 — 창 제어 및 히스토리 (`WIN_HOTKEY_DEFS14`, 주/보조 단축키 2개 지원)
| ID | 이름 | 동작 규칙 및 주요 상수 |
|---|---|---|
| `pinTop` | 창고정 | 활성 창 `AlwaysOnTop` 토글 (`WS_EX_TOPMOST = 0x8`). |
| `monitorHop` | 창월담 | 활성 창을 다음 모니터로 비율 환산 이동 (최대화 창은 복원→이동→재최대화). 끝→1번 순환. |
| `desktopHop` | 창워프 | 활성 창만 다음 가상 데스크톱으로 이동 (끝→1번 순환, 화면 전환 없이 창만 이동). Windows `IVirtualDesktopManagerInternal` GUID 5종 순차 탐색. |
| `winClear` | 창치우기 | `AlwaysOnTop` 제외 가시 일반 창들을 `DwmSetWindowAttribute(3)`(전환 애니메이션 비활성) + `ShowWindowAsync(h, 7)`(`SW_SHOWMINNOACTIVE`)로 즉시 숨김. 120ms 후 DWM 애니메이션 복구. |
| `winRestoreAll` | 창채우기 | 숨겼던 창들을 역순 복원하되, 그 사이 새로 열었던 창들은 상단(Z-order/포커스) 유지. |
| `winRewind` / `winForward` | 창되감기 / 창앞감기 | **120ms** 폴링(`E1_WinHistTick`), 최대 **40개** 보관. 되감기 후 **`winHistSettleSec`**(기본 **3초**, 범위 `0~60초`) 경과 후 다시 되감으면 현재 창을 "사용한 창"으로 보고 맨 뒤(최신)로 재정렬. |
| `winBlink` | 창깜빡 | 최근 창 ↔ 직전 창 즉시 토글. 전역 `winBlinkMode` (`'switch'` | `'restore'`)로 원위치 복원 여부 제어. |
| `tabRewind` / `tabForward` | 탭되감기 / 탭앞감기 | **150ms** 폴링(`E1_TabHistTick`), 최대 **40개** 보관. 크롬 확장 연결 시 `tabId` 기반(네비게이션 유예 `350ms`), 미연결 시 타이틀/UIA 폴백(`500ms`). `winHistSettleSec` 규칙 동일 적용. |
| `tabBlink` | 탭깜빡 | 크롬(`chrome.exe`) 또는 탐색기(`CabinetWClass`/`ExploreWClass`)에서 최근 탭 ↔ 직전 탭 토글. |

- **창 히스토리 예외 필터 (`E1_WinHistValid`):**
  - 제외 클래스: `Progman`, `WorkerW`, `Shell_TrayWnd`, `Shell_SecondaryTrayWnd`, `NotifyIconOverflowWindow`, `MultitaskingViewFrame`, `ForegroundStaging`, `Windows.UI.Core.CoreWindow`, `tooltips_class32`
  - 제외 제목: 빈 제목, `E1_WinCycleHud`
  - 스타일 필터: 비최소화인데 `WS_VISIBLE`(`0x10000000`) 없음 제외, `WS_EX_TOOLWINDOW`(`0x80`)이면서 `WS_EX_APPWINDOW`(`0x40000`) 없음 제외, `DwmGetWindowAttribute(14)`(cloaked) 제외.

### 2.2 화면 캡처 & 플로팅 핀 (`E1_WinCapture`, `E1_Cap*`)
- 단독기능 ID (`ETC_SOLO_DEFS24`):
  - `winCapture` (**창포획**, `pin = true`): 영역 캡처 → 최상단 플로팅 핀 창 생성.
  - `winCaptureClip` (**화면캡처**, `pin = false`): 영역 캡처 → 클립보드 즉시 복사(창 미생성).
- **영역 선택 UX:**
  - 가상 전체 화면(`SysGet(76~79)`)에 검은색 반투명 오버레이(`WinSetTransparent(95)`) 표시.
  - 테두리 가이드 4개 GUI(`#38BDF8`, 클릭 통과 `+E0x20`). 좌클릭 드래그로 사각형 지정, `ESC` / 우클릭 취소.
- **플로팅 핀 창 조작 (`E1_CapPinCreate`):**
  - 기본 스타일: `-DPIScale +AlwaysOnTop -Caption +Resize +ToolWindow`, 테두리 `#38BDF8`, 타이틀 `창포획 #<seq> (<w>×<h>)`.
  - **이동:** 중앙 영역 좌클릭 드래그(`WM_NCHITTEST` → `HTCAPTION = 2`).
  - **리사이즈(비율 유지):** 테두리/모서리 드래그(`m = Min(8, Max(4, Floor(Min(w,h)/6)))`, 배율 제한 **`0.2× ~ 4.0×`**, 최소 `32×24`).
  - **휠 줌:** 마우스 휠 `±0.1` 스케일(`E1_CapPinResize`).
  - **투명도:** `Ctrl + 마우스 휠`로 `alpha ±20` (범위 **`60 ~ 255`**).
  - **최상단 고정 토글:** 우클릭(`E1_CapTogglePin`) → 고정 ON(`+AlwaysOnTop +ToolWindow -E0x40000`, 테두리 `#38BDF8`) ↔ 해제(`-AlwaysOnTop -ToolWindow +E0x40000`, 작업표시줄·Alt+Tab 표시).
  - **복사:** 더블클릭(`WM_NCLBUTTONDBLCLK`) 또는 활성 시 `Ctrl+C`.
  - **닫기:** 활성 상태에서 `ESC`.

### 2.3 파일·폴더 워크플로우 (`fileJobGroups`, `ETC_SOLO_DEFS24`)
- **단독기능 (`etcSolo`):**
  - `copyExplorerPath` (**경로복사**): 활성 탐색기(Windows 11 다중 탭의 활성 탭 포함) 또는 바탕화면 경로를 클립보드에 복사.
  - `winCapture`, `winCaptureClip`: §2.2 참고.
- **설정기능 (`fileJobGroups[].jobs[]`, `operation` 전체 목록):**
  - `folderBind` (**폴더바인딩** — `창핫키 · 설정기능`으로도 통합, `slotKind === 'folderBind'`):
    - `E1_FolderBindSet`: 활성 탐색기 창을 바인더 창으로 지정.
    - `E1_FolderBindMove`: 다른 탐색기에서 누르면 해당 폴더를 바인더의 **새 탭으로 이동(기존 창/탭 닫힘)**; 다른 앱에서 누르면 바인더 창 활성화; 바인더 창이 이미 활성일 때 누르면 **직전 활성 창과 깜빡 왕복**(`restoreZ` 옵션 지원).
    - **100ms** 타이머(`E1_FolderBindTabHist`)로 바인더 탭 이력 추적.
  - `downJump` (**다운점프**): `sourceDir`(기본 다운로드 폴더)의 최근 파일들을 **연타 시간(`downJumpMs`, 기본 `350ms`, 범위 `150~1500ms`)** 내 반복 입력 시 1개 → 2개 → 3개... 순서로 활성 탐색기 폴더에 복사(`copy`) 또는 이동(`move`).
  - `copyLatestDown` (**신규다운복사**): `sourceDir`의 가장 최근 파일 1개를 활성 탐색기 폴더에 복사/이동. 정렬 기준 `downSort`: `created` | `modified`.
  - `openFolder` / `openPath`: 지정 폴더(열린 탐색기 비활성 탭에 있으면 해당 탭으로 전환) 또는 파일 열기.
  - `openUrl` (**링크 열기**): URL을 기본값 Chrome 또는 지정 브라우저로 실행.
  - `openWith` (**선택 파일 특정 앱 열기**): 활성 탐색기 탭(`ShellTabWindowClass1` + `IShellBrowser`)에서 선택된 파일들을 지정 프로그램으로 실행.
  - **파일 포털 (`E1_FilePortal`)** — `copy`, `move`, `rename` 등:
    - 이름 변경 모드(`renameMode`): `none` | `prefix` | `suffix` | `replace` (`prefix`, `suffix`, `find`, `replacement`).
    - 충돌 처리(`collision`): `number`(자동 번호, `E1_FreePath`) | `skip` | `overwrite`.
    - 추가 옵션: `createTarget`(대상 폴더 자동 생성), `openTarget`(완료 후 대상 폴더 열기).

### 2.4 멀티 클립보드 & 텍스트 가공 (`clipboardGroups`, `clipboardTools`)
- **멀티 슬롯 (`E1_CopySlotFast`, `E1_PasteSlotCached`):**
  - 복사: `GetClipboardSequenceNumber()` 변화 감지 기반 안정화 복사(`E1_WaitClipboardSeqChange`).
  - 붙여넣기: 서식 유지 원본(`E1_ClipReady[key]`) 캐싱. 현재 클립보드 시퀀스가 캐시와 같으면 즉시 `^v`, 다르면 `E1_WriteClipboardSafe(data, 260)` 복원 후 `^v`.
- **가공 붙여넣기 (`E1_PasteProcessedClipboard`, `E1_SmartTransform`):**
  - `digits`: 숫자만 추출 (`[^0-9]` 제거)
  - `digitsComma`: 천 단위 쉼표 (`E1_NumberComma`)
  - `numberKorean`: 한글 숫자 변환 (`E1_NumberKorean`, `E1_KoreanGroup` — `영`, `마이너스`, `십/백/천`, `만/억/조/경/해/자/양/구/간/정/재/극/항하사/아승기/나유타/불가사의/무량대수`까지 지원)
  - `trim`: 앞뒤 공백 제거
  - `lines`: 줄바꿈 정규화(`CRLF→LF`) 및 연속 공백/탭 1칸 축소
  - `remove`: 지정 문자열(`extra`) 제거
  - `join`: 줄바꿈을 구분자(`extra`)로 병합
  - `replace`: 문자열(`extra` → `replacement`) 치환
  - 추가 플래그: `doTrim`, `removeLineBreaks`, `plain`(서식 없이 텍스트만)

### 2.5 자동화(Automations) / 매크로 빌더 (`ACTIONS`)
| 카테고리 | 액션 타입 | 핵심 필드/기본값 |
|---|---|---|
| 구조(컨테이너) | `bundle` | `name`, `collapsed`, `children[]` |
| 구조(컨테이너) | `repeat` | `name`, `count: 2`, `collapsed`, `children[]` |
| 구조(컨테이너) | `stage` (APP 단계) | `name`, `targetType:'exe'|'title'`, `target`, `timeout: 8`, `children[]` |
| 마우스 | `click`, `dblclick` | `x`, `y`, `button:'Left'`, `delay: 100` |
| 마우스 | `move` | `x`, `y`, `duration: 0`, `delay: 100` |
| 마우스 | `scroll` | `direction:'Down'`, `amount: 3`, `delay: 100` |
| 키보드 | `text` | `text`, `delay: 100` |
| 키보드 | `key` | `keyChord:{ctrl,alt,shift,win,key:'Enter'}`, `delay: 100` |
| 제어 | `wait` | `ms: 500`, `delay: 0` |
| 실행 | `run` | `target`, `args`, `delay: 300` |
| 창/화면 | `window` | `action:'activate'`, `targetMode:'active'`, `target`, `x,y,w,h`, `delay: 150` |
| 창/화면 | `pageWait` | `targetMode`, `target`, `condition:'exist'`, `timeout: 10`, `interval: 250` |
| 창/화면 | `imageWait` | `image`, `condition:'appear'`, `timeout: 15`, `variation: 35` |
| 파일/웹 | `folderOpen` | `targetKind:'folder'`, `path`, `behavior:'reuse'`, `delay: 200` |
| 파일/웹 | `link` | `url`, `browser:'default'`, `delay: 300` |
| 클립보드 | `clipCopy` | `timeout: 800`, `retries: 2`, `delay: 80` |
| 클립보드 | `clipPaste` | `source:'recentFirst'`, `delay: 80` |
| 클립보드 | `clipPastePlain` | `restoreDelay: 600`, `delay: 80` |
| 클립보드 | `clipSave` / `clipRestore` | `varName:'보관1'`, `delay: 0` |
| 메모 | `comment` | `text`, `delay: 0` |

### 2.6 키 매핑(`keymapGroups`), 자동 치환(`replaceGroups`), 리더 키(`leader`)
- **키 매핑:** 입력 코드(`input`) → 출력 코드(`output`) 1:1/조합 리매핑, 그룹별 ON/OFF, 활성 앱/NumLock 조건(`#HotIf`).
- **자동 치환 & 한글 IME 트래커 (`E1_KR*`):**
  - `InputHook("V L0")`로 물리 키 다운 후킹(`KeyOpt("{All}", "+N")`).
  - 좌/우 수식키(Ctrl/Alt/Shift/Win) 단독 눌림 무시, Ctrl/Alt/Win 조합 입력·창 전환(`hwnd != E1_KRLastHwnd`)·마우스 클릭(`~*LButton`, `~*RButton`) 시 `E1_KRBuffer` 초기화.
  - `spaceMode`(스페이스 트리거, `E1_KRSpace`) vs 즉시 트리거 지원.
  - 치환 시(`E1_KRApply177`):
    - 즉시 모드: 조합 확정을 위해 `Send "{Space}"` → `Sleep 25` → `{BS (len+1)}` → `Sleep 15` → `SendText rule.text`.
    - 스페이스 모드: `Sleep 15` → `{BS (len+1)}` → `Sleep 15` → `SendText rule.text . (rule.keep ? " " : "")`.
- **리더 키 (`state.runtimeSettings.leader`, `openLeaderManager154`, `applyLeaderKey14`):**
  - **다중 리더 키** 지원 (`keys: [{id, name, hotkey}]`, 최소 1개 유지, 서로 다른 리더 키는 동일 시퀀스 허용).
  - 설정: `enabled`(기본 `true`), `timeoutSec`(기본 `1.5`, 범위 `0.5~10.0`), `showTooltip`(기본 `true`), `prefixDesc`(`{"<leaderId>|<prefix>": "설명"}`).
  - 동작(`E1_LeaderStart`): `InputHook("T<timeoutSec>", "{Escape}")`로 입력 가로채기(활성 창에 써지지 않음), `Backspace`(`0x08`)로 1글자 삭제, `Escape`(`0x1B`)/타임아웃 취소.
  - **단계별 툴팁(`E1_LeaderTipText`):** 현재 `prefix` 직후의 **다음 키 1글자**만 표시(분기 키는 `+ <설명 또는 하위키> (<개수>)`, 리프 키는 기능 이름 표시). 최대 `18`줄.

### 2.7 기타 내장 부가 기능
- **FN2 레이어 매니저 (`v19-fn2-manager`, `state.fn2Config`):** 사용자 정의 보조키 레이어 관리(`설정` 창 내 「도구 · 백업」에서 접근).
- **키보드 단축키 체계 맵 (`v022-kbmap-script`):** 전체 단축키 시각화(넘패드 포함, 좌/우 수식키 구분), 키별 메모·중요도 표시(`state.kbMapMemos`, 우클릭 중요도 순환).
- **클라우드 슬롯 백업 (`v020-cloud-slots-script`):** GitHub 비공개 저장소 Contents API 연동 (`DEFAULT_REPO = 'yzymekko/1HK-backups'`, `DEFAULT_BRANCH = 'main'`, `SLOTS_DIR = 'slots'`, `INDEX_PATH = 'slots/_index.json'`).
- **크롬 확장 ZIP 빌더 (`v021-chrome-ext-zip-script`):** 웹 편집기에서 바로 `.zip` 패키지 생성·다운로드.
- **측정기 AHK (`helperSource14`):** `Ctrl+Shift+F8`(창 내부 좌표), `Ctrl+Shift+F9`(전체 화면 좌표), `F10`(창 프로세스/제목/위치/크기) 복사.
- **동작 추가 단축키 (`addActionHotkey`):** 웹 편집기 전용 단축키(생성 AHK 미포함).

---

## 3. 설정 UI/UX 및 데이터 모델

### 3.1 화면 구성 및 저장소 키
- **상단 바 순서 (`v155` 확정):** `버전 배지(v2.2.1)` · `자동저장 상태` · `테마` · `실행취소/다시실행` · **`키보드 맵`** · **`리더키`** · **`설정`** · **`클라우드`** · **`AHK`**
  - 숨김 호환 버튼: `#backupBtn`, `#measureBtn14`, `#fn2MgrBtn19` (`설정` 창의 「도구 · 백업」으로 통합).
- **`localStorage` / `IndexedDB` 키:**
  - `easy1hk.v13.clean.foundation` — 메인 `state` JSON (초과 시 IndexedDB `easy1hk-v13` / store `project` / key `main` 폴백)
  - `easy1hk.lastGroups.v1` — 메뉴별 마지막 선택 그룹 ID
  - `easy1hk.listWidths.v154` — 리사이즈 가능한 사이드 리스트 너비
  - `easy1hk_theme_v2` — 웹 편집기 다크/라이트 테마
  - `yzy1hk_cloud_cfg_v1` — `{repo, branch, token}` (GitHub 클라우드 백업 설정)

### 3.2 `state` 최상위 JSON 스키마 (실제 코드 기준)
```json
{
  "version": "1.3",
  "groups": [{ "id": "grp_xxx", "name": "업무", "enabled": true, "automations": [] }],
  "actionCollections": [],
  "actionSets": [],
  "keymapGroups": [],
  "replaceGroups": [],
  "clipboardGroups": [],
  "clipboardSlots": [],
  "clipboardTools": [],
  "fileJobGroups": [],
  "fileJobs": [],
  "windowSlotGroups": [
    {
      "id": "wgrp_xxx",
      "name": "기본",
      "enabled": true,
      "slots": [
        {
          "id": "wslot_xxx",
          "name": "창 슬롯 1",
          "slotKind": "winSlot",
          "memo": "",
          "enabled": true,
          "remember": { "ctrl": "", "alt": "", "shift": "", "win": "", "key": "" },
          "recall": { "ctrl": "", "alt": "", "shift": "", "win": "", "key": "" },
          "chromeTabAuto": true,
          "stackView": "list",
          "peekBehavior": "switch",
          "recallMode": "",
          "appExe": "",
          "appRun": "",
          "appCycleView": ""
        }
      ]
    }
  ],
  "windowSlots": [],
  "windowPresets": [
    { "id": "wp_1", "name": "Excel", "targetMode": "exe", "target": "EXCEL.EXE" }
  ],
  "fn2Config": {},
  "kbMapMemos": {},
  "runtimeSettings": {
    "stopHotkey": { "ctrl": "A", "alt": "A", "shift": "", "win": "", "key": "F4" },
    "addActionHotkey": { "ctrl": "", "alt": "", "shift": "", "win": "", "key": "" },
    "defaultActionDelayMs": 100,
    "hudTheme": "green",
    "winHistSettleSec": 3,
    "winBlinkMode": "switch",
    "winLayout": { "enabled": true, "stepPct": 10, "hotkeys": {}, "hotkeys2": {} },
    "winHotkeys": {},
    "winHotkeys2": {},
    "etcSolo": { "enabled": true, "hotkeys": {}, "hotkeys2": {} },
    "leader": {
      "enabled": true,
      "hotkey": { "ctrl": "A", "alt": "A", "shift": "", "win": "", "key": "Space", "numLock": "" },
      "keys": [
        { "id": "ldr_1", "name": "리더 1", "hotkey": { "ctrl": "A", "alt": "A", "shift": "", "win": "", "key": "Space", "numLock": "" } }
      ],
      "timeoutSec": 1.5,
      "showTooltip": true,
      "prefixDesc": { "ldr_1|a": "창 관리" }
    }
  }
}
```
> *참고: `state.windowSlots`와 `state.fileJobs`는 각각 `windowSlotGroups`·`fileJobGroups`를 평탄화(flatten)해 동기화하는 레거시 호환 필드.*

### 3.3 단축키 내부 표현 규격 & macOS 매핑 원칙
- 기본 객체: `{ ctrl, alt, shift, win, key, numLock? }`
  - 수식키 값: `""`(미사용) | `"L"`(왼쪽) | `"R"`(오른쪽) | `"A"`(좌우 무관)
  - `numLock`: NumLock 토글 조건(macOS에는 일반적 NumLock 개념이 없으므로 무시 또는 Clear 키 상태 옵션화)
  - 리더 키 시퀀스 바인딩: `key: "__LDR__"` + `leaderId` + `seq` (예: `"ab"`, `"cd"`)
- **macOS `CGKeyCode` / `CGEventFlags` 매핑 주의사항:**
  - `LControl`/`RControl` → `kVK_Control`/`kVK_RightControl` (macOS 단축키 관례상 `win`(Command) ↔ `ctrl` 스왑 옵션 권장)
  - `LAlt`/`RAlt` → `kVK_Option`/`kVK_RightOption`
  - `LShift`/`RShift` → `kVK_Shift`/`kVK_RightShift`
  - `LWin`/`RWin` → `kVK_Command`/`kVK_RightCommand`
  - `F13`~`F20`: macOS 공식 `CGKeyCode` 존재(`F21`~`F24`는 표준 키보드 미지원 → 대체 매핑 안내 필요)
  - `Numpad0~9`, `NumpadAdd/Sub/Mult/Div/Dot/Enter/Equal`: `kVK_ANSI_Keypad*` 계열로 1:1 매핑
  - `AC_*`, `Browser_*`: macOS에서는 미디어/시스템 키 또는 앱 단축키로 대체 처리

---

## 4. 크롬 확장프로그램 및 로컬 HTTP 브리지 프로토콜

기존 `chrome-extension/`은 **무수정으로 macOS 앱에서 그대로 재사용 가능**합니다(확장프로그램은 `http://127.0.0.1:41973`만 바라봄).

### 4.1 기본 규격
- **주소:** `http://127.0.0.1:41973` (IPv4 loopback 전용)
- **CORS 응답 헤더 (모든 응답 공통):**
  ```http
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *
  Access-Control-Allow-Methods: GET, POST, OPTIONS
  Access-Control-Allow-Headers: Content-Type
  Connection: close
  ```
- **Manifest 권한:** `tabs`, `alarms`, `host_permissions: ["http://127.0.0.1:41973/*"]`

### 4.2 엔드포인트 및 페이로드
1. **`OPTIONS *`** → `204 No Content`
2. **`GET /poll`** (롱폴링, 명령 대기 큐)
   - 큐에 대기 명령이 있으면 즉시 반환, 없으면 소켓 보관 후 **`18,000ms`** 뒤 keepalive `{"cmd":"noop"}` 응답.
   - 확장프로그램 `AbortController` 타임아웃: **`25,000ms`**. 오류 시 **`1,500ms`** 후 재연결.
   - `chrome.alarms` keepalive: **`0.5분`(30초)** 주기.
   - 앱 연결 유효 판정(`E1_BridgeReady`): 마지막 요청으로부터 **`35,000ms`** 이내.
   - 서버 → 확장 명령 JSON:
     - 탭 활성화: `{"cmd":"activate","tabId":123}` (실패 시 확장이 `removed` 이벤트 회신)
     - 전체 동기화 요청: `{"cmd":"sync"}`
     - Keepalive: `{"cmd":"noop"}`
3. **`POST /event`** → 즉시 `200 OK` `{}` 응답 후 비동기 처리
   - 지원 `type`:
     - `tabids`: `{"type":"tabids","ids":"101,102,103"}` (살아 있는 전체 탭 ID 스냅샷)
     - `activated` / `sync`: `{"type":"activated","tabId":101,"windowId":1,"idx":2,"title":"...","url":"https://..."}`
     - `updated`: 위와 동일 + `"active": 0|1` (`onUpdated` 또는 `onAttached`에서 전송)
     - `removed`: `{"type":"removed","tabId":101}`

### 4.3 macOS 앱 구현 요구사항
- `NWListener`(Network.framework) 또는 경량 HTTP 서버로 `127.0.0.1:41973` 바인딩(`SO_REUSEADDR` 활성화).
- **Windows 앱과의 차이점:** macOS는 `HWND` 대신 `windowId`(확장) + `CGWindowID`/AXWindow로 창을 매칭하며, Chrome 창 포커스 후 `activate` 명령을 보내면 다른 Space/새 창으로 분리된 탭도 활성화 가능.

---

## 5. Windows 종속 레이어 vs OS 독립 로직 및 macOS 이식 분류

### 5.1 OS 독립적으로 그대로 이식 가능한 순수 로직
- `E1_SmartTransform` (8종 텍스트 가공), `E1_NumberComma`, `E1_NumberKorean` / `E1_KoreanGroup`
- `E1_WinHist` / `E1_TabHist` 스택 자료구조, 중복 제거, `winHistSettleSec`(3초) 정착 규칙, 최대 40개 제한
- `E1_WinSlotMap` 슬롯/스택 관리, 1개=Peek / 2개+=스택 HUD 선택 규칙
- `buildLeaderTrie154` / 리더 키 시퀀스 트리 탐색 및 단계별 툴팁 포매팅
- `E1_HudCleanTitle`, `E1_HudFitText`, `HUD_THEMES151` 6종 색상 팔레트
- JSON 상태 모델, 클라우드 슬롯(GitHub Contents API), 단축키 충돌 검사 로직

### 5.2 Windows API 종속 구현 목록 (실제 의도)
| Windows API | 현재 사용처 | 구현 의도 |
|---|---|---|
| Win32 `SetWindowPos`, `ShowWindowAsync`, `WinGetList` | `E1_WinPeekRestore`, `E1_WinClearAll`, `E1_WinLayout*` | Z-order 원위치 복원, 창 숨김/복원, 스냅 배치 |
| DWM `DwmSetWindowAttribute` / `DwmGetWindowAttribute` | attr `3`(애니메이션), `9`(확장프레임), `14`(cloaked), `33`/`34`(HUD 라운드/테두리) | 무지연 숨김/복원, 정확한 스냅 프레임, 숨김 UWP 창 제외 |
| UI Automation (`E1_Uia*`) | 크롬 확장 미연결 시 탭 탐색/전환 폴백 | 확장 없이도 크롬/탐색기 탭 제어 |
| `Shell.Application` COM + `IShellBrowser` | `E1_GetExplorerSelection`, `E1_CopyExplorerPath`, `E1_FolderBind*` | Win11 탐색기 다중 탭 경로/선택 파일 조회 및 탭 통합 |
| Virtual Desktop COM (`IVirtualDesktopManagerInternal`) | `E1_DesktopHop` | 활성 창만 다음 가상 데스크톱으로 이동 |
| `ws2_32.dll` (`WSAAsyncSelect`) | `E1_BridgeStart` | `127.0.0.1:41973` 비동기 HTTP 롱폴링 서버 |
| `InputHook` + 물리 VK 버퍼 | `E1_KR*`, `E1_LeaderStart` | 한글 IME 치환 추적 및 리더 키 입력 가로채기 |
| GDI `HBITMAP` / `PrintWindow` / `BitBlt` | `E1_WinCapture`, `E1_Cap*` | 영역 캡처 및 테두리 없는 플로팅 핀 창 |

### 5.3 macOS 이식 분류 요약표

| 분류 | 기능 | macOS 구현 방향 / 제약 사항 |
|---|---|---|
| **직접 이식 가능** | 멀티 클립보드 & 텍스트 가공(8종) | `NSPasteboard` + `changeCount` + `CGEvent` `Cmd+V` |
| **직접 이식 가능** | 리더 키 (다중 리더 + 단계별 툴팁) | `CGEventTap` 입력 가로채기 + borderless `NSPanel` 툴팁 |
| **직접 이식 가능** | 크롬 탭 기억/호출/되감기/깜빡이 | 기존 `chrome-extension/` 무수정 + `NWListener(127.0.0.1:41973)` |
| **직접 이식 가능** | 창 배치(스냅/증감/최대화) & 모니터 이동 | Accessibility API (`AXUIElement`) + `NSScreen.visibleFrame` |
| **직접 이식 가능** | 창 슬롯/히스토리/창깜빡(단순전환) & HUD | `AXUIElement` + `NSWorkspace` + 투명 `NSPanel` (6종 테마 동일) |
| **직접 이식 가능** | 화면 캡처 & 플로팅 핀(`창포획`/`화면캡처`) | `ScreenCaptureKit` / `CGDisplayCreateImage` + floating `NSPanel` (macOS에서 자체 핀 창 `level = .floating`은 완전 지원) |
| **직접 이식 가능** | 경로 복사, 다운점프, 신규다운복사, 파일 포털 | AppleScript(Finder `selection`, `target`) + `FileManager` |
| **직접 이식 가능** | 링크 열기 / 고정 폴더 열기 / 선택 파일 앱 열기 | `NSWorkspace.shared.open` |
| **직접 이식 가능** | 자동화 매크로(기본 액션), 클라우드 백업 | `CGEvent`, `URLSession`(GitHub API) |
| **UX 재설계 필요** | 한글 IME 자동 치환 (`E1_KR*`) | macOS 두벌식 조합 중 백스페이스 개수가 앱마다 다름 → 입력 소스 감지(`TISCopyCurrentKeyboardInputSource`) + 조합 확정 처리 테스트 필수 |
| **UX 재설계 필요** | 창깜빡 **원위치 Z-order 복원** | macOS 공개 API로 타사 앱 창 간 정밀 Z-order 삽입(`above/below`)이 제한적 → `NSRunningApplication.activate` 및 앱 단위 레이어링으로 UX 조정 |
| **UX 재설계 필요** | 폴더바인딩 (Finder 탭 이동) | Finder AppleScript로 새 탭 열기/이동 동작이 제한적 → Finder 창 활성화 + `Cmd+T` 시뮬레이션 또는 자체 파일 브라우저 대안 검토 |
| **UX 재설계 필요** | 단축키 좌/우 수식키 & F13~F24 / 권한 온보딩 | `Accessibility` + `Screen Recording` + `Input Monitoring` 권한 가이드 온보딩 화면 필수. `Cmd/Ctrl` 매핑 옵션 제공 |
| **OS 제약 / Phase 2** | **타사 앱 창 항상 위 고정 (`창고정`)** | macOS 공개 API는 타사 앱 창 `level` 변경 불가 (자체 앱 플로팅 핀 창은 가능) |
| **OS 제약 / Phase 2** | **가상 데스크톱(Spaces) 이동 (`창워프`)** | 비공개 `CGS*` API 없이는 특정 Space로 타사 창 이동 불가 → Mission Control 단축키 연계 수준으로 제한 또는 제외 |
| **OS 제약 / Phase 2** | **창치우기 / 창채우기** | `Cmd+H`(앱 숨김) 기반으로 재설계 필요(단일 창 단위 최소화 애니메이션 완전 제거 및 Z-order 보존은 제한적) |
| **OS 제약 / Phase 2** | **화면 인식 대기 (`imageWait`)** | Phase 2에서 `Vision` / `CGImage` 템플릿 매칭 + Screen Recording 권한 기반으로 구현 |

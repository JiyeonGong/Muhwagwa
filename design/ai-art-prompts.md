# 무화과 수채화 그림 — AI 생성 가이드

목표: `사진1.png` 같은 **사실적인 손그림 수채화** 스타일로 무화과 성장 단계 그림을 만든다.
앱 목업(https://claude.ai/artifact/9gNf8t9joHHzwJjBoG2gcq)의 코드 그림은 이 이미지가 준비될 때까지 쓰는 자리 표시용이다.

## 필요한 그림 (총 9장)
| 파일명 | 내용 |
|---|---|
| `fig-0.png` | 씨앗에서 막 튼 싹, 작은 잎 두 장 |
| `fig-1.png` | 아주 작은 단단한 초록 무화과 + 잎 |
| `fig-2.png` | 작은 초록 무화과 |
| `fig-3.png` | 조금 커진 연두~노란빛 무화과 |
| `fig-4.png` | 통통해지며 아래쪽에 분홍빛이 도는 무화과 |
| `fig-5.png` | 보랏빛이 물들기 시작한 무화과 |
| `fig-6.png` | 거의 익은 짙은 보라 무화과 |
| `fig-7.png` | 완전히 익은 보랏빛 무화과 |
| `fig-cut.png` | 반으로 가른 익은 무화과 단면 (붉은 속, 씨) — 7일 완료 보상 |

## 출력 규격
- 투명 배경 PNG(또는 흰 배경 후 배경 제거), 정사각형 1024×1024 이상.
- **모든 장에서 무화과 바닥 위치와 여백을 같게** (바닥이 아래에서 10% 지점, 중앙 정렬). 앱에서 그림을 바꿔 끼울 때 위치가 튀지 않게 하기 위함.
- 크기 변화는 그림 안에서 표현하되, 7단계가 프레임 높이의 약 80%를 차지하게.

## 일관성 잡는 방법 (중요)
AI는 장마다 다른 무화과를 그리기 쉽다. 다음 순서를 추천한다.
1. **한 장에 여러 단계를 그리게 한다.** "성장 단계 4개를 한 줄로" 같은 시트로 만들면 붓 터치와 색이 통일된다. 0~3단계, 4~7단계 두 장으로 나눈 뒤 잘라 쓴다.
2. **스타일 참조로 `사진1.png`를 첨부한다.**
   - Midjourney: 사진1을 업로드해 `--sref <이미지 URL>` 추가, 시드 고정 `--seed 1234`.
   - ChatGPT / Gemini 이미지 생성: 사진1을 첨부하고 "이 그림의 수채화 스타일로" 라고 함께 적는다.
3. 마음에 드는 7단계(완숙)가 나오면 그 이미지를 **참조로 다시 넣고** 나머지 단계를 요청한다.
4. 배경 제거: remove.bg, Photoshop, 또는 macOS 미리보기의 "배경 제거".

## 공통 스타일 문구 (모든 프롬프트 끝에 붙이기)
```
realistic botanical watercolor illustration, hand-painted on cold-press watercolor paper,
wet-on-wet soft color blending inside the fruit, unpainted white paper highlights,
darker pigment pooling at dried edges, subtle granulation and paper texture,
no outlines, no ink lines, fine brush details, isolated on plain white background,
centered, soft natural light, delicate and emotional mood
```

## 프롬프트

### 시트 A — 0~3단계 (한 장)
```
A single horizontal row of four stages of a growing fig, evenly spaced, same scale reference,
all sitting on the same baseline: (1) a tiny sprout with two small round leaves emerging from soil,
(2) a very small firm green fig with one fig leaf, (3) a small green fig slightly bigger,
(4) a medium fig turning yellow-green with a faint blush,
[공통 스타일 문구] --ar 4:1
```

### 시트 B — 4~7단계 (한 장)
```
A single horizontal row of four stages of a ripening fig with one lobed fig leaf at the stem,
same baseline and framing: (1) plump fig with pinkish blush at the bottom,
(2) fig turning soft violet from the bottom up, (3) almost ripe deep plum-purple fig,
(4) fully ripe dark purple fig with tiny pale speckles on the skin,
[공통 스타일 문구] --ar 4:1
```

### 수확 — 반으로 가른 무화과
```
A ripe fig cut in half lengthwise, showing the juicy crimson-pink interior with
radiating fibers and many tiny golden seeds, thin creamy white layer under the dark purple skin,
a small glossy droplet, [공통 스타일 문구] --ar 1:1
```

### (선택) 앱 아이콘 후보
```
A single ripe purple fig with one fig leaf, slightly turned, a clear simple silhouette that reads well
at small sizes, [공통 스타일 문구] --ar 1:1
```

## 사용 전 확인
- 생성 도구의 **상업적 이용 약관**을 확인한다 (유료 플랜 필요 여부 등).
- 사진1은 스타일 참고용이다. 사진1 속 그림을 그대로 베끼거나 일부를 잘라 쓰지 않는다.
- 결과물은 `design/art/` 폴더에 위 파일명으로 저장한다.

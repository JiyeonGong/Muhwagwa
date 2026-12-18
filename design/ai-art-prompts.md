# 무화과 수채화 그림 — AI 생성 가이드

목표: `design/reference/사진1.png` 같은 **사실적인 손그림 수채화** 스타일로 무화과 성장 단계 그림을 만든다.
앱 목업(https://claude.ai/artifact/9gNf8t9joHHzwJjBoG2gcq)의 코드 그림은 이 이미지가 준비될 때까지 쓰는 자리 표시용이다.

## ChatGPT로 만들기 (가장 쉬운 방법)
md 파일 전체를 줄 필요는 없다. **새 채팅 하나에서 아래 메시지를 순서대로 하나씩** 보낸다. 같은 채팅 안에서 이어 가야 무화과 모양과 붓 터치가 유지된다.

**메시지 1** — `design/reference/사진1.png`를 첨부하고:
```
첨부한 그림의 스타일을 참고해서 무화과 그림을 그려줘.
스타일: 사실적인 손그림 수채화, 수채화 종이 질감, 과일 안에서 색이 젖은 채로 자연스럽게 섞이고,
빛 받는 부분은 칠하지 않은 종이 흰색으로 남기고, 마른 가장자리에 물감이 진하게 고인 느낌.
외곽선이나 펜 선은 없이. 감성적이고 섬세하게.
그림: 완전히 익은 짙은 보랏빛 무화과 한 알. 꼭지에 갈래진 무화과 잎 한 장. 껍질에 아주 작은 옅은 반점.
구도: 정사각형, 무화과를 가운데에 세워 두고 아래쪽에 여백 약간. 배경은 투명하게.
첨부 그림 속 과일을 따라 그리지는 말고 스타일만 참고해.
```
마음에 들 때까지 "잎을 더 작게", "색을 더 맑게"처럼 고친다. 이 그림이 **기준 무화과**가 된다.

**메시지 2~8** — 기준이 정해지면 하나씩:
```
방금 그 무화과와 똑같은 스타일, 똑같은 구도와 크기 기준(바닥 위치 동일)으로,
이번엔 [단계 설명]을 그려줘. 배경은 투명하게.
```
[단계 설명]에 차례로 넣을 문장:
- 6: `거의 다 익은 짙은 자두색 무화과, 기준보다 조금 작게`
- 5: `아래쪽부터 보랏빛이 물들기 시작한 무화과, 기준의 80% 크기`
- 4: `통통해지면서 아래쪽에 분홍빛이 도는 연두색 무화과, 기준의 70% 크기`
- 3: `연두색에서 노란빛이 도는 무화과, 기준의 60% 크기`
- 2: `작은 초록 무화과, 기준의 50% 크기, 잎은 그대로`
- 1: `아주 작고 단단한 초록 무화과, 기준의 40% 크기, 잎은 그대로`
- 0: `흙에서 막 튼 작은 새싹, 둥근 떡잎 두 장, 무화과 열매는 없음`

**메시지 9** — 단면:
```
같은 스타일로, 다 익은 무화과를 세로로 반 갈라 단면을 보여줘.
진한 보라 껍질 아래 얇은 크림색 층, 붉은 분홍 속살이 가운데서 바깥으로 퍼지는 결, 작은 금빛 씨가 가득.
정사각형, 같은 구도, 배경 투명.
```

받은 그림은 `design/art/fig-0.png` ~ `fig-7.png`, `fig-cut.png`으로 저장한다.

**진행 상황 (2026-12-18):** 9장 모두 완료, 목업에 적용함. 원본은 `design/art/원본/`, 앱용은 `design/tools/align_art.py`로 바닥·가운데·크기를 맞춘 `design/art/fig-*.png`. 그림을 바꾸면 원본에 넣고 스크립트를 다시 돌린다.

---

아래는 Midjourney 등 다른 도구를 쓸 때의 참고 자료다.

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
2. **스타일 참조로 `design/reference/사진1.png`를 첨부한다.**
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

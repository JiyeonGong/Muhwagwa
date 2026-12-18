"""AI가 만든 무화과 그림의 바닥 위치·가운데·크기를 맞춘다.

원본: design/art/원본/fig-*.png  →  결과: design/art/fig-*.png (1254×1254, 투명)
- 바닥: 모든 그림의 맨 아래가 같은 높이(BASELINE)에 오게 한다.
- 가운데: 열매 아래쪽(물체 아래 25%)의 가운데를 캔버스 가운데에 맞춘다. 잎이 옆으로 뻗어도 열매가 흔들리지 않게.
- 크기: 1~7단계 높이를 고르게 커지도록 맞춘다. 0단계(새싹)는 원래 크기 유지, 단면은 7단계와 같은 크기.
사용: python design/tools/align_art.py   (Pillow 필요)
"""
from pathlib import Path
from PIL import Image

ART = Path(__file__).resolve().parent.parent / "art"
SRC = ART / "원본"
SIZE = 1254
BASELINE = 1160          # 바닥 위치 (위에서부터 px, 약 92.5%)
CENTER_X = SIZE // 2
TARGET_H = {0: None, 1: 440, 2: 532, 3: 623, 4: 715, 5: 807, 6: 898, 7: 990, "cut": 990}


def measure(im):
    a = im.split()[3].point(lambda v: 255 if v > 40 else 0)
    l, t, r, b = a.getbbox()
    band = a.crop((0, b - int((b - t) * 0.25), im.width, b)).getbbox()
    return (l, t, r, b), (band[0] + band[2]) / 2


for key, target in TARGET_H.items():
    name = f"fig-{key}.png"
    im = Image.open(SRC / name).convert("RGBA")
    (l, t, r, b), cx = measure(im)
    s = 1.0 if target is None else target / (b - t)
    obj = im.crop((l, t, r, b))
    obj = obj.resize((round(obj.width * s), round(obj.height * s)), Image.LANCZOS)
    x = round(CENTER_X - (cx - l) * s)
    y = BASELINE - obj.height
    assert x >= 0 and y >= 0 and x + obj.width <= SIZE, f"{name} 캔버스 밖으로 나감"
    out = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    out.paste(obj, (x, y), obj)
    out.save(ART / name, optimize=True)
    print(f"{name}: 배율 {s:.2f}, 높이 {obj.height}, 위치 ({x},{y})")

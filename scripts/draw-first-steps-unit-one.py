"""Draw the original First Steps workshop illustrations as WebP assets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "images" / "first-steps-unit-one"
SCALE = 3
INK = "#203c35"
CREAM = "#fffaec"
PALE = "#e5ebd8"
GOLD = "#efc584"
TEAL = "#397e70"
BERRY = "#a85447"


def scaled(points):
    return [round(value * SCALE) for value in points]


class Scene:
    def __init__(self, wall="#e3e9da", floor="#c0d4c0"):
        self.image = Image.new("RGB", (480 * SCALE, 145 * SCALE), wall)
        self.draw = ImageDraw.Draw(self.image)
        self.rect(0, 110, 480, 145, floor)
        self.line([(0, 110), (480, 110)], "#fff4df", 1.5)

    def rect(self, x, y, end_x, end_y, color, radius=0):
        self.draw.rounded_rectangle(scaled((x, y, end_x, end_y)), radius * SCALE, fill=color)

    def oval(self, x, y, end_x, end_y, color):
        self.draw.ellipse(scaled((x, y, end_x, end_y)), fill=color)

    def line(self, points, color=INK, width=2):
        self.draw.line([tuple(scaled(point)) for point in points], fill=color, width=round(width * SCALE), joint="curve")

    def poly(self, points, color):
        self.draw.polygon([tuple(scaled(point)) for point in points], fill=color)

    def text(self, value, x, y, size, color=INK, anchor="mm"):
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", round(size * SCALE))
        self.draw.text(tuple(scaled((x, y))), value, font=font, fill=color, anchor=anchor)

    def light(self, x=90):
        self.rect(x, 9, x + 123, 99, "#a9c6b8", 5)
        self.rect(x + 5, 14, x + 118, 94, "#e7f0e0", 4)
        self.poly([(x + 5, 75), (x + 49, 18), (x + 77, 18), (x + 21, 94)], "#fff8dc")
        self.line([(x + 61, 14), (x + 61, 94)], "#aac8b7", 2)
        self.line([(x + 5, 54), (x + 118, 54)], "#aac8b7", 2)

    def plant(self, x, y):
        self.line([(x, y), (x + 5, y - 38), (x + 11, y - 49)], TEAL, 2)
        self.oval(x - 18, y - 32, x + 3, y - 20, "#629178")
        self.oval(x + 4, y - 43, x + 22, y - 30, "#447b60")
        self.oval(x - 9, y - 50, x + 5, y - 34, "#789c73")
        self.poly([(x - 13, y - 5), (x + 14, y - 5), (x + 9, y + 12), (x - 9, y + 12)], "#b56a53")
        self.rect(x - 15, y - 7, x + 15, y - 2, "#cd856a", 2)

    def frame(self, x, y, w=61, h=42):
        self.rect(x, y, x + w, y + h, "#658c79", 3)
        self.rect(x + 4, y + 4, x + w - 4, y + h - 4, CREAM, 2)
        self.poly([(x + 6, y + h - 6), (x + w * .39, y + 16), (x + w * .57, y + h - 6)], "#668e75")
        self.poly([(x + w * .48, y + h - 6), (x + w * .71, y + 22), (x + w - 6, y + h - 6)], "#a6b58d")
        self.oval(x + w - 19, y + 9, x + w - 11, y + 17, GOLD)

    def person(self, name, x, y=60, scale=1, facing=1):
        shades = {
            "Hana": ("#dca780", "#253630", "#468372"),
            "Diego": ("#bc8163", "#382d2b", "#a6533f"),
            "Amina": ("#966246", "#302c2a", "#b6823d"),
            "Samira": ("#be8a69", "#4c322e", "#6b6888"),
            "Mateo": ("#c28d70", "#342c2d", "#42697c"),
        }
        skin, hair, shirt = shades[name]

        def box(coords):
            x1, y1, x2, y2 = coords
            return (x + x1 * scale, y + y1 * scale, x + x2 * scale, y + y2 * scale)

        def oval(coords, color):
            self.oval(*box(coords), color)

        def rect(coords, color, radius=0):
            self.rect(*box(coords), color, radius)

        def line(points, color, width=1.2):
            self.line([(x + px * scale, y + py * scale) for px, py in points], color, width * scale)

        oval((-35, 46, 35, 99), shirt)
        rect((-31, 68, 31, 99), shirt, 4)
        rect((-8, 38, 8, 58), skin, 4)
        if name in ("Hana", "Samira"):
            rect((-24, 0, 24, 45), hair, 10)
        else:
            oval((-23, -2, 23, 34), hair)
        oval((-20, 8, 20, 49), skin)
        oval((-23, 26, -16, 37), skin)
        oval((16, 26, 23, 37), skin)
        oval((-20, 0, 16, 17), hair)
        oval((4, 6, 21, 23), hair)
        if name == "Amina":
            for px, py in [(-20, 0), (-12, -7), (0, -9), (12, -7), (20, -1)]:
                oval((px - 6, py, px + 6, py + 12), hair)
        for px in [-8 + facing * 2, 8 + facing * 2]:
            oval((px - 1.4, 27, px + 1.4, 30), "#302721")
        line([(facing, 30), (facing * 3, 34), (facing, 35)], "#9b6048")
        line([(-5, 39), (1, 42), (7, 39)], "#74433d")
        line([(-13, 53), (0, 70), (12, 53)], CREAM, 2)
        rect((-9, 68, 11, 80), CREAM, 2)
        line([(-4, 74), (7, 74)], "#709180")
        if name in ("Hana", "Amina", "Samira"):
            oval((-22, 34, -18, 38), GOLD)

    def desk(self, x=154, y=100, w=177):
        self.rect(x, y, x + w, 145, "#ba8c5e", 5)
        self.rect(x, y, x + w, y + 7, "#f0c38d", 3)
        self.rect(x + 12, y + 15, x + w - 12, 144, "#c79b6d", 4)
        self.line([(x + 24, 137), (x + w - 24, 137)], "#a87850", 1)

    def sign(self, title, x, y, width=82):
        self.rect(x, y, x + width, y + 23, "#29594f", 4)
        self.text(title, x + width / 2, y + 12, 8, CREAM)

    def badge(self, x, y, label, tone=TEAL, w=115):
        self.line([(x + w * .24, y - 32), (x + w * .5, y + 2), (x + w * .76, y - 32)], tone, 5)
        self.rect(x + 2, y + 4, x + w + 2, y + 55, "#a8b9a6", 7)
        self.rect(x, y, x + w, y + 51, CREAM, 7)
        self.rect(x, y, x + w, y + 16, tone, 6)
        self.text("WORKSHOP", x + w / 2, y + 8, 7, CREAM)
        self.text(label, x + w / 2, y + 34, 11)

    def door(self, x, label):
        self.rect(x, 11, x + 82, 126, "#80a195", 4)
        self.rect(x + 6, 17, x + 76, 126, "#f3e5c8", 3)
        self.rect(x + 20, 26, x + 62, 63, "#bad6c9", 2)
        self.line([(x + 26, 57), (x + 55, 34)], "#edf4e8", 2)
        self.oval(x + 62, 79, x + 69, 86, "#927350")
        self.text(label, x + 40, 75, 11)

    def camera(self, x, y):
        self.rect(x + 13, y - 8, x + 39, y + 5, INK, 3)
        self.rect(x, y, x + 57, y + 35, "#426157", 5)
        self.oval(x + 17, y + 4, x + 44, y + 31, "#223e39")
        self.oval(x + 22, y + 9, x + 39, y + 26, "#8eada2")
        self.oval(x + 25, y + 11, x + 31, y + 17, "#def1df")
        self.rect(x + 5, y + 6, x + 12, y + 11, GOLD, 1)

    def phone(self, x, y):
        self.rect(x, y, x + 40, y + 72, INK, 6)
        self.rect(x + 4, y + 6, x + 36, y + 65, "#f9f3e2", 3)
        self.rect(x + 8, y + 15, x + 32, y + 25, "#9fc1ae", 2)
        for i in range(3):
            self.line([(x + 8, y + 34 + i * 7), (x + 31 - i * 4, y + 34 + i * 7)], "#839b8e", 1.4)
        self.oval(x + 18, y + 67, x + 22, y + 70, "#dcebd7")

    def notebook(self, x, y, title, w=140):
        self.rect(x + 5, y + 5, x + w + 5, y + 77, "#a9bcaf", 6)
        self.rect(x, y, x + w, y + 72, CREAM, 5)
        self.line([(x + 16, y), (x + 16, y + 70)], "#d59180", 1)
        self.text(title, x + w / 2 + 7, y + 16, 9)
        for i in range(4):
            self.line([(x + 24, y + 29 + i * 9), (x + w - 13, y + 29 + i * 9)], "#9bb1a7", 1)

    def save(self, name):
        self.image.save(ROOT / f"{name}.webp", quality=87, method=6)


def draw():
    ROOT.mkdir(parents=True, exist_ok=True)
    s = Scene()
    s.light(21); s.frame(359, 18); s.plant(449, 109)
    s.person("Hana", 140, 37); s.person("Diego", 323, 33)
    s.desk(176, 96, 124); s.sign("SIGN IN", 195, 75, 86)
    s.save("workshop-arrival")

    s = Scene("#e9dfcc", "#cdbf9d")
    s.notebook(304, 38, "ATTENDANCE", 132)
    s.badge(57, 46, "Hana"); s.badge(188, 71, "Diego", BERRY, 94)
    s.line([(324, 117), (423, 107)], "#8f642d", 4)
    s.save("names-and-badges")

    s = Scene("#ead9cd", "#dcc5af")
    s.frame(39, 14, 74, 50); s.person("Diego", 118, 47); s.person("Amina", 363, 38)
    s.desk(175, 99, 128); s.badge(206, 57, "Diego Dias", BERRY, 75)
    s.save("please-repeat")

    s = Scene("#e7edda", "#c2d5bb")
    s.person("Hana", 96, 44); s.plant(423, 109)
    s.rect(158, 19, 363, 111, "#4f7263", 6)
    s.rect(163, 24, 358, 106, "#f7f6e6", 4)
    s.text("Hana is from Osaka.", 260, 48, 12)
    s.line([(186, 65), (337, 65)], "#abc0ad", 1)
    s.text("Is Hana from Osaka?", 260, 82, 12)
    s.save("word-order")

    s = Scene("#e8e3d4", "#bdc9bb")
    s.door(34, "Room 3"); s.plant(155, 106)
    s.person("Hana", 217, 53, .86); s.person("Diego", 303, 45, .94)
    s.desk(340, 106, 112); s.camera(365, 78)
    s.save("photo-assignment")

    s = Scene("#dbe9df", "#b5cfc2")
    s.badge(46, 49, "Diego Dias", BERRY, 126); s.badge(307, 49, "Diego Díaz", TEAL, 130)
    for n, letter in enumerate("DIAZ"):
        x = 186 + n * 27
        s.rect(x, 68, x + 23, 94, CREAM, 4)
        s.text(letter, x + 11, 81, 12)
    s.save("change-a-letter")

    s = Scene("#e8e5d0", "#d0d7b9")
    s.light(30); s.frame(352, 17); s.plant(437, 105)
    s.person("Hana", 132, 41); s.person("Diego", 228, 46); s.person("Amina", 329, 43)
    s.desk(169, 111, 128); s.camera(204, 92)
    s.save("meet-the-trainer")

    s = Scene("#e0e9df", "#c3d5c5")
    s.badge(66, 49, "Hana", TEAL, 103)
    s.notebook(204, 29, "SIGN-IN SHEET", 186)
    s.line([(361, 113), (421, 82)], "#aa6b44", 5)
    s.save("practice-sign-in")

    s = Scene("#e7e3d5", "#c9d3c2")
    s.person("Amina", 80, 49); s.plant(416, 109)
    for index, word in enumerate(("Are", "you", "Samira", "?")):
        x = 142 + index * 63
        s.rect(x + 2, 55, x + 60, 87, "#afbdab", 5)
        s.rect(x, 51, x + 58, 83, CREAM, 5)
        s.text(word, x + 29, 67, 12)
    s.save("sentence-cards")

    s = Scene("#e0e6db", "#c6d4c8")
    s.door(47, "Room 8"); s.door(352, "Room 3")
    s.person("Hana", 188, 50); s.person("Diego", 280, 45)
    s.phone(225, 65)
    s.save("which-room")

    s = Scene("#ebdfcd", "#d5c6ac")
    s.person("Amina", 386, 33); s.notebook(55, 35, "HELLO, AMINA", 168)
    s.phone(259, 47)
    s.line([(92, 121), (208, 113)], "#996344", 5)
    s.save("write-a-message")

    s = Scene("#e8eade", "#c2d4c2")
    s.light(39); s.frame(377, 26)
    s.person("Mateo", 165, 34); s.person("Samira", 318, 40)
    s.rect(200, 19, 279, 47, CREAM, 7); s.text("HELLO!", 239, 33, 10)
    s.poly([(215, 45), (204, 56), (228, 45)], CREAM)
    s.save("meet-a-partner")

    s = Scene("#e6ddce", "#d1c4a8")
    s.person("Samira", 94, 42); s.person("Amina", 369, 29)
    s.desk(150, 104, 175); s.notebook(190, 38, "GUEST LIST", 104)
    s.save("missing-name")

    s = Scene("#dfe9df", "#c1d2be")
    s.door(364, "Room 3"); s.person("Hana", 98, 48); s.person("Diego", 284, 45)
    s.phone(174, 43)
    for index, h in enumerate((8, 14, 22, 14, 8)):
        x = 224 + index * 5
        s.line([(x, 79 - h / 2), (x, 79 + h / 2)], BERRY, 2)
    s.save("record-a-welcome")


if __name__ == "__main__":
    draw()

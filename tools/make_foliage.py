# Builds assets/tex/garden/foliage.jpg + foliage_a.jpg: four natural twigs (2 x 2 atlas, base at the
# bottom of each tile) composed from the leaf photos already in the site (ambientCG, CC0).
# tiles: olive twig | lemon twig / bougainvillea | cypress
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageOps
D = 'assets/tex/garden/'; T = 1024; random.seed(4)
rgba = lambda n: (lambda im: (im.putalpha(Image.open(D + n + '_a.jpg').convert('L')), im)[1])(Image.open(D + n + '.jpg').convert('RGB'))
ol, cy = rgba('olive').resize((1024, 1024), 3), rgba('cypress').resize((1024, 1024), 3)
trim = lambda im: im.crop(im.getchannel('A').point(lambda v: 255 if v > 90 else 0).getbbox())
leaves = [trim(ol.crop((x0 * 2, 0, x1 * 2, 1024))) for x0, x1 in [(85, 145), (155, 225), (245, 312), (340, 408)]]

def tint(im, dark, light):
    a = im.getchannel('A'); g = ImageOps.autocontrast(im.convert('L'), cutoff=4)
    out = ImageOps.colorize(g, dark, light); out.putalpha(a); return out

def leaf(tile, x, y, ang, length, width, dark, light, shade=1.):
    """leaf with its base at x, y pointing along ang (0 = up, clockwise)"""
    im = tint(random.choice(leaves), dark, light).resize((max(3, int(width)), max(3, int(length))), 3)
    if shade != 1: 
        a = im.getchannel('A'); im = im.convert('RGB').point(lambda v: min(255, int(v * shade))); im.putalpha(a)
    pad = Image.new('RGBA', (im.width, im.height * 2)); pad.paste(im, (0, 0))      # pivot = base
    r = pad.rotate(-ang, 3, expand=True)
    tile.alpha_composite(r, (0, 0)) if False else paste(tile, r, x - r.width / 2, y - r.height / 2)

def paste(tile, im, x, y):
    layer = Image.new('RGBA', tile.size); layer.paste(im, (int(x), int(y))); tile.alpha_composite(layer)

def twig(tile, x, y, ang, length, step, fn, col, w=9, bend=0.):
    d = ImageDraw.Draw(tile); n = max(2, int(length / step)); pts = [(x, y, ang)]
    for i in range(n):
        a = math.radians(ang); x += math.sin(a) * step; y -= math.cos(a) * step; ang += bend + random.uniform(-3, 3); pts.append((x, y, ang))
    for i in range(n): d.line([pts[i][:2], pts[i + 1][:2]], fill=col, width=max(2, int(w * (1 - .7 * i / n))))
    for i, p in enumerate(pts): fn(p, i / n)
    return pts

def olive():
    t = Image.new('RGBA', (T, T))
    def lv(p, k):
        for s in (-1, 1):
            silver = random.random() < .35
            c = ((92, 104, 78), (190, 200, 172)) if silver else ((44, 60, 30), (132, 152, 92))
            L = random.uniform(150, 205) * (1 - .35 * k); leaf(t, p[0], p[1], p[2] + s * random.uniform(32, 62), L, L * .2, *c, random.uniform(.8, 1.1))
    main = [(512, 1010, 0)]
    for a, L, b, at in [(-38, 520, 1.5, .25), (36, 540, -1.5, .3), (-22, 460, -1, .5), (24, 420, 1, .55)]:
        twig(t, 512, 1010 - 700 * at, a, L, 62, lv, (112, 100, 78, 255), 8, b)
    twig(t, 512, 1010, 0, 800, 66, lv, (112, 100, 78, 255), 12, .4)
    return t

def lemon():
    t = Image.new('RGBA', (T, T))
    def lv(p, k):
        s = 1 if random.random() < .5 else -1
        for q in (s, -s):
            L = random.uniform(210, 270) * (1 - .3 * k); leaf(t, p[0], p[1], p[2] + q * random.uniform(30, 75), L, L * .46, (22, 48, 14), (110, 150, 48), random.uniform(.75, 1.12))
    for a, L, at in [(-48, 380, .15), (46, 400, .2), (-26, 400, .45), (28, 380, .45)]: twig(t, 512, 1010 - 700 * at, a, L, 110, lv, (84, 100, 46, 255), 9)
    twig(t, 512, 1010, 0, 760, 110, lv, (84, 100, 46, 255), 13)
    return t

def boug():
    t = Image.new('RGBA', (T, T))
    for _ in range(16):
        a = random.uniform(0, 360); r = random.uniform(200, 330)
        leaf(t, 512 + math.sin(math.radians(a)) * r * .6, 512 - math.cos(math.radians(a)) * r * .6, a, 210, 105, (24, 50, 16), (112, 146, 56), random.uniform(.8, 1.1))
    fl = []
    while len(fl) < 34:
        x, y = random.uniform(-1, 1), random.uniform(-1, 1)
        if x * x + y * y < 1: fl.append((512 + x * 370, 512 + y * 370))
    for x, y in fl:                                       # three papery bracts round a tiny cream flower
        a0 = random.uniform(0, 120); sh = random.uniform(.78, 1.12)
        for k in range(3):
            L = random.uniform(105, 135); leaf(t, x, y, a0 + k * 120 + random.uniform(-14, 14), L, L * .8, (150, 14, 84), (240, 92, 172), sh * random.uniform(.9, 1.08))
        ImageDraw.Draw(t).ellipse((x - 9, y - 9, x + 9, y + 9), fill=(250, 238, 190, 255))
    return t

def cypress():
    t = Image.new('RGBA', (T, T))
    sprays = [trim(cy.crop(b)).rotate(-90, expand=True) for b in [(30, 310, 940, 640), (30, 650, 970, 1010), (280, 60, 750, 285)]]
    for i in range(15):                                   # upright, overlapping sprays, outer ones first
        k = i / 14; x = 512 + random.uniform(-1, 1) * 290 * (1 - k * .5); a = (x - 512) / 290 * 24 + random.uniform(-7, 7)
        s = random.choice(sprays); H = random.uniform(470, 700); im = s.resize((int(H * .42), int(H)), 3)
        al = im.getchannel('A'); sh = .62 + .5 * k; im = im.convert('RGB').point(lambda v: min(255, int(v * sh))); im.putalpha(al)
        r = im.rotate(-a, 3, expand=True); paste(t, r, x - r.width / 2, random.uniform(0, 1) * (1010 - H) * .9 + (30 if k > .6 else 120 * abs(x - 512) / 290))
    return t

rgb, al = Image.new('RGB', (1024, 1024)), Image.new('L', (1024, 1024))
for i, fn in enumerate([olive, lemon, boug, cypress]):
    t = fn(); a = t.getchannel('A')
    # fill behind the leaves with blurred leaf colour, so mip levels don't get dark or bright fringes
    m = a.point(lambda v: 255 if v > 128 else 0); fill = t.convert('RGB').resize((1, 1), 4, None) ; import PIL.ImageStat as S
    base = Image.new('RGB', t.size, tuple(int(v) for v in S.Stat(t.convert('RGB'), m).mean))
    base.paste(t.convert('RGB'), (0, 0), a)
    pos = (i % 2 * 512, i // 2 * 512)
    small = a.resize((512, 512), 1); ImageDraw.Draw(small).rectangle((0, 0, 511, 511), outline=0, width=4)
    rgb.paste(base.resize((512, 512), 1), pos); al.paste(small, pos)
    print(fn.__name__, 'coverage', round(S.Stat(small).mean[0] / 255, 2))
rgb.save(D + 'foliage.jpg', quality=86); al.save(D + 'foliage_a.jpg', quality=82)
Image.composite(rgb, Image.new('RGB', rgb.size, (150, 180, 215)), al).save(__import__('sys').argv[1])
g = Image.open('assets/tex/leafy_grass.jpg').convert('RGB').resize((64, 64), 1); print('grass avg', S.Stat(g).mean)

"""Puts the numbers from data/numbers.json into the slides: python3 scripts/build.py"""

import json, html
N = json.load(open('data/numbers.json'))
V = N['reviewer']['verdicts']
def money(x): return f"${x:,.2f}"
def hm(m):
    m = round(m); return f"{m//60} h {m%60:02d} min" if m >= 60 else f"{m} min"
P = N['phases']
def group(*idx):
    return sum(P[i]['agentMinutes'] for i in idx), sum(P[i]['cost'] for i in idx)
steps = [
    ("The app", "Five questions, one drawn room.", "Oct 10", group(0, 1)),
    ("Buying guides", "One per kind of furniture, for the models to read.", "Oct 12", group(2)),
    ("Real IKEA", "2,892 products, 12 rooms, everything can be dragged.", "Oct 14", group(3)),
    ("The first ad", "With music, cut on the beat.", "Oct 16", group(4)),
    ("Whole homes", "Floors, gardens, prices in 28 countries, a link to share.", "Oct 18 to 20", group(5, 6)),
    ("Build guides", "Every piece puts itself together in 3D.", "Oct 24", group(7)),
    ("Talk to it", "“Swap the sofa and add a tall plant.”", "Nov 14", group(8)),
    ("All of it again", "5,206 pieces redrawn, rooms you walk through, and the source on GitHub.", "Dec 26 and 27", group(9, 10)),
]
assert abs(sum(s[3][1] for s in steps) - N['agent']['cost']) < .02
panels = "".join(
    f'<article class="panel"><b>{i}</b><img src="img/steps/{i}.svg" alt="" loading="lazy"><h3>{t}</h3><p>{d}</p><footer class="num"><span>{when}, {hm(m)}</span><span class="tag">{money(c)}</span></footer></article>'
    for i, (t, d, when, (m, c)) in enumerate(steps, 1))
rows = [
    ("Oct 10", "The app"), ("Oct 12", "Guides, how it works"), ("Oct 14", "The IKEA catalog"), ("Oct 16", "The first ad"),
    ("Oct 18", "Whole homes"), ("Oct 24", "Build guides, twice"), ("Nov 14", "Talking to the room"), ("Dec 26", "The rebuild")]
stamps = "".join(
    f'<div class="when">{d}</div><div class="what">{t}</div><div class="stamps" role="img" aria-label="{V[d].count(0)} sent back, {V[d].count(1)} passed">' + "".join('<i class="ok">✓</i>' if v else '<i>✕</i>' for v in V[d]) + "</div>"
    for d, t in rows)
G = N['gateway']['parts']
agents = N['agent']['cost'] + N['reviewer']['cost']
assert abs(agents + N['gateway']['total'] - N['total']) < .02
receipt = "".join(f"<dt>&nbsp;{t}</dt><dd>{money(c)}</dd>" for t, _, _, (m, c) in steps)
compare_ids = ["s59305928", "20355434", "30349329", "20631663", "80349671", "s19324995", "50519764", "s59574459"]
names = ["POÄNG", "TERTIAL", "HEMNES", "KALLAX", "TOBIAS", "DOCKSTA", "FEJKA", "TROFAST"]
wide = '<span class="label head"></span>' + "".join(f'<b class="head">{n}</b>' for n in names)
for k, label, cls in [("photo.webp", "IKEA’s photo", ""), ("october.svg", "October 14, a stock model stretched to size", "was"), ("now.svg", "December 26, built from the photo", "now")]:
    wide += f'<span class="label">{label}</span>' + "".join(f'<img class="{cls}" src="img/compare/{i}-{k}" alt="{n}, {label}" loading="lazy">' for i, n in zip(compare_ids, names))
tall = '<span class="label">IKEA’s photo</span><span class="label">October 14</span><span class="label">December 26</span>' + "".join(
    f'<b>{n}</b><img src="img/compare/{i}-photo.webp" alt="{n}, IKEA’s photo" loading="lazy"><img class="was" src="img/compare/{i}-october.svg" alt="{n} in October" loading="lazy"><img class="now" src="img/compare/{i}-now.svg" alt="{n} in December" loading="lazy">' for i, n in zip(compare_ids, names))
hist = {1: 4, 2: 35, 3: 111, 4: 139, 5: 392, 6: 674, 7: 654, 8: 725, 9: 837, 10: 55}
graded = sum(hist.values())
bars = "".join(f'<span class="{"good" if k >= 8 else ""}">{v}<i style="--v:{max(2, round(v / 837 * 122))}"></i><b>{k}</b></span>' for k, v in hist.items())
pairs = [
    ("80213074", "MICKE", 9, "Nothing to correct."),
    ("90341151", "FRIHETEN", 9, "Nothing to correct."),
    ("80132799", "GOSIG GOLDEN", 2, "“The photo is a sitting dog with long floppy ears.”"),
    ("00603067", "SANDLÖPARE", 2, "“This is a bear, not a meerkat.”"),
    ("40603051", "SANDLÖPARE", 1, "“Stacked discs and a flat plank, not a grey hippo.”"),
]
pairhtml = "".join(f'<article class="pair"><span class="score{" low" if s < 5 else ""}" aria-label="{s} out of 10">{s}</span><div><img src="img/graded/{i}-photo.webp" alt="IKEA’s photo of {n}" loading="lazy"><img src="img/graded/{i}-now.svg" alt="Our drawing of {n}" loading="lazy"></div><p><b>{n}</b><br>{q}</p></article>' for i, n, s, q in pairs)
roomlist = [("living", "Living room"), ("bedroom", "Bedroom"), ("kitchen", "Kitchen"), ("bathroom", "Bathroom"), ("dining", "Dining room"), ("office", "Home office"), ("kids", "Kids room"), ("nursery", "Nursery"), ("entryway", "Entryway"), ("laundry", "Laundry room"), ("studio", "Studio apartment"), ("closet", "Walk-in closet"), ("balcony", "Balcony"), ("garden", "Garden")]
rooms = "".join(f'<figure><img src="img/rooms/{r}.webp" alt="" loading="lazy"><figcaption>{n}</figcaption></figure>' for r, n in roomlist)
pins = [[0.2309, 0.6088], [0.3703, 0.7067], [0.419, 0.7414], [0.4443, 0.6607], [0.448, 0.4703], [0.5545, 0.5998], [0.5696, 0.3874], [0.7112, 0.3002], [0.88, 0.4337]]
pinhtml = "".join(f'<span class="pin" data-x="{x*100:.1f}" style="left:{x*100:.2f}%;top:{y*100:.2f}%">✓</span>' for x, y in pins)
hundred = "".join('<i class="new"></i>' if k == 0 else "<i></i>" for k in range(100))
loop = lambda n, alt, w=1600, h=900: f'<video src="media/{n}.mp4" poster="media/{n}.jpg" width="{w}" height="{h}" muted loop playsinline preload="none" data-loop aria-label="{alt}"></video>'
T = N['total']
A = N['agent']
subs = dict(
    TIME=hm(A['agentMinutes']), TOKENS=f"{A['tokensIn']/1e9:.2f}", TOTAL=money(T), TOTAL0=f"${T:,.0f}", CALLS=f"{A['toolCalls']:,}", TYPED=str(N['typedMessages']),
    REVIEWS=str(N['reviewer']['reviews']), BACK=str(N['reviewer']['sentBack']), REVIEWCOST=money(N['reviewer']['cost']), PANELS=panels, WIDE=wide, TALL=tall, BARS=bars, GRADED=f"{graded:,}", PAIRS=pairhtml,
    STAMPS=stamps, RECEIPT=receipt, AGENTS=money(agents), GATEWAY=money(N['gateway']['total']), DESCRIBE=money(G['describe']['cost']), GRADE=money(G['grade']['cost']), MANUALS=money(G['manuals']['cost']), MANUALS_ROUND=f"${G['manuals']['cost']:,.0f}", TRIALS=money(G['trials']['cost']),
    APP=money(G['app']['cost']), BENCH=money(G['benchmark']['cost']), ROOMS=rooms, PINS=pinhtml, HUNDRED=hundred, NOCACHE=f"${A['costWithoutCache']:,.0f}", AGENTCOST=f"${A['cost']:,.0f}", OUT=f"{A['tokensOut']/1e6:.1f}",
    PER=str(round(A['agentMinutes'] / N['typedMessages'])),
    L_MANUAL=loop('manual', 'The build guide of a KALLAX shelf unit adds one yellow panel at a time'), L_ORBIT=loop('orbit', 'The room turns around in 3D and the light changes from day to evening', 1280, 720), L_WALK=loop('walk', 'Walking through a living room, a bedroom and a kitchen at eye height', 1280, 720), L_ASK=loop('ask', 'A typed request swaps the sofa, adds a plant and changes the floor'), L_PHONE=loop('phone', 'A shared home opens on a phone and lets you walk in', 640, 1384), L_MOVE=loop('move', 'A pouf is dragged across the room and a lamp is swapped for another'),
)
subs['SIZE'] = open('img/line/size.svg').read().replace('<svg ', '<svg role="img" aria-label="147 by 39 by 60 centimetres" ')
import re
for page in ['index.html', 'architecture.html']:
    src = open(f'src/{page}').read()
    for k, v in subs.items():
        src = src.replace('{{' + k + '}}', v)
    left = re.findall(r'\{\{\w+\}\}', src)
    assert not left, left
    open(page, 'w').write(src)
print('built', T)

"""Regenerate the editable reports. Requires ReportLab and Noto Serif Regular."""
from argparse import ArgumentParser
from pathlib import Path
import json

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

root = Path(__file__).resolve().parents[1]
assets = root / 'document-templates'
catalog_file = assets / 'templates.json'
catalog = json.loads(catalog_file.read_text())
W, H = A4
LEFT = 40
WIDTH = W - 2 * LEFT
GAP = 14
HALF = (WIDTH - GAP) / 2
ink = HexColor('#193c32')
muted = HexColor('#47675b')
rule = HexColor('#b9cbbd')
white = HexColor('#fffef9')
sage = HexColor('#e7efe3')
sand = HexColor('#f1e9d6')
dark = HexColor('#254c40')
pdfmetrics.registerFont(TTFont('SBText', str(assets / 'DMSans-Regular.ttf')))
pdfmetrics.registerFont(TTFont('SBBold', str(assets / 'DMSans-Bold.ttf')))
parser = ArgumentParser(description=__doc__)
parser.add_argument('--title-font', type=Path, default=Path('/usr/share/fonts/truetype/noto/NotoSerif-Regular.ttf'))
parser.add_argument('--marks-only', action='store_true')
options = parser.parse_args()
pdfmetrics.registerFont(TTFont('SBTitle', str(options.title_font)))


def report(kind, layout=None, code=None):
    template = catalog[kind] if layout is None else {'pages': [{'fields': []}]}
    fields = {f['name']: f for p in template['pages'] for f in p['fields']}
    if layout:
        fields = {name: field for name, field in (
            (field['name'], field) for field in catalog['final']['pages'][0]['fields']
        ) if name in ('Student name', 'Current level', 'Next level', 'Development points')}
    order = []
    title = 'Progress Report' if kind == 'progress' else 'Final Exam Report'
    filename = f'final-report-{code}.pdf' if layout else f'{kind}-report.pdf'
    c = canvas.Canvas(str(assets / filename), pagesize=A4, invariant=True)
    c.setTitle(title)
    c.setAuthor('Speak Boldly')
    c.setKeywords('sb-session-notes-report-v2')
    c.setFillColor(white)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    c.drawImage(str(assets / 'session-whiteboard.png'), 0, 0, W, H, mask='auto')
    c.drawImage(str(assets / 'sb-policy-logo.png'), LEFT, H - 75, 34, 34, mask='auto')

    def text(value, x, top, size, color=ink, bold=False):
        c.setFont('SBBold' if bold else 'SBText', size)
        c.setFillColor(color)
        c.drawString(x, H - top - size, value)

    def report_heading(subtitle, background, foreground, secondary):
        box(LEFT, 91, WIDTH, 77, background)
        c.setFont('SBTitle', 33)
        c.setFillColor(foreground)
        c.drawString(LEFT + 17, H - 132, title)
        text(subtitle, LEFT + 18, 143, 11, secondary)

    def box(x, top, width, height, fill, border=None, radius=7):
        c.setFillColor(fill)
        c.setStrokeColor(border or fill)
        c.setLineWidth(.55)
        c.roundRect(x, H - top - height, width, height, radius, fill=1, stroke=int(border is not None))

    def field(name, x, top, width, height, label=None, fill=white):
        old = fields[name]
        if label:
            old['label'] = label
        text(old['label'], x, top, 11, bold=True)
        y = top + 16
        box(x, y, width, height, fill, rule, 4)
        padding = 4
        rect = (x + padding, y + 2, width - 2 * padding, height - 4)
        rx, ry, rw, rh = rect
        c.acroForm.textfield(name=name, tooltip=old['label'], x=rx, y=H - ry - rh, width=rw, height=rh,
                             fontName='Helvetica', fontSize=10, borderWidth=0, fillColor=fill,
                             textColor=ink, fieldFlags='multiline' if old['multiline'] else '',
                             maxlen=old['maxLength'])
        order.append({**old, 'x': rx / W, 'y': ry / H, 'width': rw / W, 'height': rh / H})

    def columns(left, right, top, height):
        field(left, LEFT, top, HALF, height)
        field(right, LEFT + HALF + GAP, top, HALF, height)

    def section(label, top, fill=sage, color=ink):
        box(LEFT, top, WIDTH, 25, fill)
        text(label, LEFT + 11, top + 3, 13, color, True)

    text('Speak Boldly', LEFT + 45, 44, 12, bold=True)
    text('English Language Coaching', LEFT + 45, 61, 9, muted)

    if kind == 'progress':
        report_heading('Skills, progress and next steps', sage, ink, muted)
        columns('p1_Student information_Student name', 'p1_Student information_Age / Level', 184, 25)
        columns('p1_Student information_Course / Program', 'p1_Student information_Session date', 237, 25)
        section('Skill development', 292)
        columns('Comments_Speaking', 'Comments_Listening', 328, 34)
        columns('Comments_Reading', 'Comments_Writing', 388, 34)
        columns('Vocabulary', 'Grammar', 448, 34)
        section('Progress and priorities', 511, sand)
        field('Comments_Strengths', LEFT, 549, WIDTH, 44)
        field('Comments_Areas for improvement', LEFT, 622, WIDTH, 45)
        field('Comments_Next steps', LEFT, 696, WIDTH, 51)
    elif layout:
        report_heading(layout['label'], dark, white, white)
        columns('Student name', 'Current level', 184, 26)
        section('Exam marks', 246)

        def score(label, maximum, top, bold=False):
            name = f'Marks: {label}'
            text(label, LEFT + 9, top + 5, 11, bold=bold)
            x = LEFT + WIDTH - 100
            box(x, top, 45, 22, white, rule, 4)
            c.acroForm.textfield(name=name, tooltip=f'{label} out of {maximum}',
                                 x=x+2, y=H-top-20, width=41, height=18,
                                 fontName='Helvetica', fontSize=10, borderWidth=0, fillColor=white,
                                 textColor=ink, fieldFlags='readOnly' if bold else '', maxlen=3)
            text(f'/ {maximum}', x + 54, top + 4, 11, bold=True)
            fields[name] = {'name': name, 'label': label, 'maxLength': 3, 'multiline': False, 'markMax': maximum}
            order.append({**fields[name], 'x': (x+2)/W, 'y': (top+2)/H, 'width': 41/W, 'height': 18/H,
                          'calculated': bold})

        for index, (label, maximum) in enumerate(layout['sections']):
            score(label, maximum, 281 + index * 29)
        score('Written total', 60, 404, True)
        score('Speaking', 40, 436)
        score('Final exam grade', 100, 470, True)
        section('Coach feedback', 512, sand)
        field('Development points', LEFT, 548, WIDTH, 139)
        field('Next level', LEFT, 715, HALF, 26)
    else:
        report_heading('Assessment result and coach feedback', dark, white, white)
        field('Student name', LEFT, 184, WIDTH * .64, 27)
        field('Current level', LEFT + WIDTH * .64 + GAP, 184, WIDTH * .36 - GAP, 27)
        box(LEFT - 7, 231, WIDTH + 14, 61, sand)
        field('Final exam grade', LEFT, 238, HALF, 28, 'Final exam grade', white)
        field('Next level', LEFT + HALF + GAP, 238, HALF, 28, 'Next level', white)
        section('Assessment feedback by section', 310)
        keys = [name for name in fields if name.startswith('p1_Exam sections_')]
        for index in range(0, len(keys), 2):
            columns(keys[index], keys[index + 1], 351 + (index // 2) * 88, 59)
        field('Development points', LEFT, 620, WIDTH, 110, 'Coach feedback and next steps')

    text('© 2026 Speak Boldly. All rights reserved.', LEFT, 799, 8, muted)
    c.showPage()
    c.save()
    assert set(fields) == {f['name'] for f in order}
    template['pages'] = [{'width': W, 'height': H, 'fields': order}]

    return {**template, 'title': title, 'url': './document-templates/' + filename,
            'design': 'session-notes-whiteboard-v2'}


if not options.marks_only:
    for key in ('progress', 'final'):
        report(key)
    catalog_file.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n')

layouts = json.loads((assets / 'exam-report-layouts.json').read_text())
templates = {code: {**report('final', layout, code), 'label': layout['label']} for code, layout in layouts.items()}
(assets / 'final-report-templates.json').write_text(json.dumps(templates, ensure_ascii=False, indent=2) + '\n')

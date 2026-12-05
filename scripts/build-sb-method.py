"""Refresh the method brochure while retaining its existing artwork and coaching panels.

Requires PyMuPDF (fitz). Copy is maintained in content/sb-method.json.
"""
from pathlib import Path
import json
import re
import fitz

ROOT = Path(__file__).resolve().parent.parent
copy = json.loads((ROOT / 'content/sb-method.json').read_text())
doc = fitz.open(ROOT / 'document-templates/sb-method-base.pdf')
page = doc[0]
ink = (25 / 255, 60 / 255, 50 / 255)
muted = (80 / 255, 99 / 255, 85 / 255)
cream = (250 / 255, 249 / 255, 244 / 255)
regular = fitz.Font(fontfile=str(ROOT / 'document-templates/DMSans-Regular.ttf'))
bold = fitz.Font(fontfile=str(ROOT / 'document-templates/DMSans-Bold.ttf'))

# Preserve the original QR code, which opens the Speak Boldly homepage.
qr = page.get_pixmap(matrix=fitz.Matrix(5, 5), clip=fitz.Rect(502, 540, 546, 584), alpha=False).tobytes('png')
areas = [fitz.Rect(303, 499, 546, 599), fitz.Rect(579, 355, 837, 598), fitz.Rect(20, 607, 290, 631)]
for link in page.get_links():
    if any(fitz.Rect(link['from']).intersects(area) for area in areas):
        page.delete_link(link)
page.add_redact_annot(areas[0], fill=(1, 1, 1))
page.add_redact_annot(areas[1], fill=cream)
page.add_redact_annot(areas[2], fill=(1, 1, 1))
page.apply_redactions(images=2, graphics=1)
page.insert_font(fontname='SBBody', fontfile=str(ROOT / 'document-templates/DMSans-Regular.ttf'))
page.insert_font(fontname='SBBold', fontfile=str(ROOT / 'document-templates/DMSans-Bold.ttf'))

def text(value, x, y, size=9, strong=False, color=ink):
    page.insert_text((x, y), value, fontname='SBBold' if strong else 'SBBody', fontsize=size, color=color)

def wrap(value, max_width, size=9, strong=False):
    font = bold if strong else regular
    rows, row = [], ''
    for word in value.split():
        nxt = (row + ' ' + word).strip()
        if row and font.text_length(nxt, fontsize=size) > max_width:
            rows.append(row)
            row = word
        else:
            row = nxt
    if row:
        rows.append(row)
    return rows

copyright = re.search(r"SITE_COPYRIGHT='([^']+)'", (ROOT / 'site-footer.js').read_text())[1]
text(copyright, 22, 620, 7.5)

start = copy['startingPoint']
text(start['title'], 305, 513, 10.5, True)
y = 527
for paragraph in start['lines']:
    for row in wrap(paragraph, 187, 8.8):
        text(row, 305, y, 8.8, color=muted)
        y += 11
if y > 586:
    raise ValueError('Assessment introduction exceeds the brochure panel.')
text('speakboldly.space', 305, 592, 8.2)
page.insert_image(fitz.Rect(502, 550, 542, 590), stream=qr)
page.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(303, 503, 498, 598), 'uri': start['url']})
page.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(502, 550, 542, 590), 'uri': 'https://speakboldly.space/'})

hub = copy['hub']
text(hub['title'], 585, 373, 13.5, True)
y = 390
for group in hub['groups']:
    text(group['heading'], 585, y, 9.4, True)
    y += 13
    for paragraph in group['lines']:
        for row in wrap(paragraph, 236, 8.9):
            text(row, 585, y, 8.9, color=muted)
            y += 12
    y += 8
for row in wrap(hub['note'], 236, 7.5):
    text(row, 585, y, 7.5, color=muted)
    y += 10
if y > 580:
    raise ValueError('Learning Hub copy exceeds the brochure panel.')
text(hub['linkText'] + ' →', 585, 593, 9.2, True)
page.insert_link({'kind': fitz.LINK_URI, 'from': fitz.Rect(583, 582, 825, 598), 'uri': hub['url']})
metadata = doc.metadata
metadata.update(title=copy['title'], subject=copy['subject'], creator='Speak Boldly', producer='Speak Boldly · PyMuPDF', modDate='D:20261205000000Z')
doc.set_metadata(metadata)
output = ROOT / 'brochures/Speak-Boldly-Method.pdf'
doc.save(output, garbage=4, deflate=True)
print('Updated the one-page method brochure; existing artwork and core coaching panels retained.')

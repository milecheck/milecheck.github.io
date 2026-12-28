#!/usr/bin/env python3
"""make-board-onepager.py: draw the two one-page store PDFs (2026-12-28).

The offer wording comes from data/board-offer.json (pdf_head, pdf_lines), the same file the web pages use.
  python3 scripts/make-board-onepager.py                            writes partners/corridor-board-onepager-*.pdf
  python3 scripts/make-board-onepager.py --offer FILE --out DIR     writes private copies somewhere else
Needs: pip install reportlab pillow
"""
import argparse, io, json, os
from PIL import Image
from reportlab.graphics import renderPDF
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

PAGE = "https://milecheckapp.com/partners/corridor-boards.html"
BOARDS = [("i84", "I-84", "ODOT", "board-pendleton"), ("i17", "I-17", "ADOT", "board-black-canyon")]
INK, DIM, GREEN = "#17150f", "#4a463c", "#0f7a4f"

ap = argparse.ArgumentParser()
ap.add_argument("--offer", default="data/board-offer.json")
ap.add_argument("--out", default="partners")
args = ap.parse_args()
offer = json.load(open(args.offer, encoding="utf8"))
os.makedirs(args.out, exist_ok=True)


def style(size, lead, color=INK, bold=False):
    return ParagraphStyle("s", fontName="Helvetica-Bold" if bold else "Helvetica", fontSize=size, leading=lead, textColor=HexColor(color))


def page(slug, road, dot, pic, share):
    """Draw one page with the board picture at this share of the page width. Returns (file, points left)."""
    W, H = letter
    M = 36
    w = W - 2 * M
    out = io.BytesIO()
    c = canvas.Canvas(out, pagesize=letter)
    c.setTitle(f"MileCheck road board for your store, {road}")
    c.setAuthor("MileCheck LLC")
    y = H - M

    def text(t, st, gap=0, x=M, width=w):
        nonlocal y
        p = Paragraph(t, st)
        _, h = p.wrap(width, 700)
        p.drawOn(c, x, y - h)
        y -= h + gap

    c.setFillColor(HexColor("#1f7a4d"))
    c.circle(M + 6, y - 7, 5.5, stroke=0, fill=1)
    text("MileCheck", style(14, 16, bold=True), 12, x=M + 18)
    text("Your store's ads, next to live road reports.", style(25, 29, bold=True), 6)
    text(f"A TV in your store shows {dot} closures, crashes and cameras for {road}. Your own specials run along the bottom.", style(12.5, 17, DIM), 12)

    im = Image.open(f"images/boards/{pic}.webp").convert("RGB")
    im = im.crop((int(im.width * .03), int(im.height * .03), int(im.width * .97), int(im.height * .97)))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=88)
    buf.seek(0)
    iw = w * share
    ih = iw * im.height / im.width
    ix = M + (w - iw) / 2
    c.drawImage(ImageReader(buf), ix, y - ih, iw, ih)
    c.setStrokeColor(HexColor("#d8d3c5"))
    c.rect(ix, y - ih, iw, ih, stroke=1, fill=0)
    y -= ih + 5
    text(f"Demo board using live {dot} reports. The ad in the strip is a sample.", style(9, 12, "#6b665a"), 12)

    # The offer box: head and lines from the offer file.
    ps = [Paragraph(offer["pdf_head"], style(17, 21, GREEN, True))] + [Paragraph(t, style(11.5, 15.5)) for t in offer["pdf_lines"]]
    hs = [p.wrap(w - 28, 400)[1] for p in ps]
    bh = sum(hs) + 4 * (len(ps) - 1) + 22
    c.setFillColor(HexColor("#eef6f1"))
    c.setStrokeColor(HexColor(GREEN))
    c.roundRect(M, y - bh, w, bh, 6, stroke=1, fill=1)
    yy = y - 11
    for p, h in zip(ps, hs):
        p.drawOn(c, M + 14, yy - h)
        yy -= h + 4
    y -= bh + 12

    text("<b>What you send us:</b> up to three short lines, like \"Hot coffee and breakfast till 10\". Email new ones when your specials change.", style(11, 15), 4)
    text("<b>What you need:</b> a TV and Wi-Fi. The board runs in the TV's web browser, and we check that it works on yours first.", style(11, 15), 4)
    text("<b>Whose ads run:</b> only your store's. MileCheck sells no ads or sponsorships on store boards.", style(11, 15), 12)

    q = QrCodeWidget(PAGE)
    x0, y0, x1, y1 = q.getBounds()
    s = 74 / (x1 - x0)
    d = Drawing(74, 74, transform=[s, 0, 0, s, 0, 0])
    d.add(q)
    renderPDF.draw(d, c, M - 5, y - 74)
    c.linkURL(PAGE, (M, y - 74, M + 380, y), relative=0)
    top = y
    y -= 8
    text("Get a test board: scan the code", style(15, 19, bold=True), 2, x=M + 84)
    text(PAGE.replace("https://", ""), style(11, 15, GREEN), 0, x=M + 84)
    text("sales@milecheckapp.com", style(11, 15), 0, x=M + 84)
    y = top - 82
    text(f"You pay for the screen service and the space for your own ads. The road reports are public DOT information. This is not an official {dot} product and does not replace 511 or posted signs. Cameras courtesy of {dot}. MileCheck LLC, Sheridan, WY.", style(8.2, 10.5, "#6b665a"))
    c.showPage()
    c.save()
    return out.getvalue(), y


for slug, road, dot, pic in BOARDS:
    for share in (1, .95, .9, .85, .8, .75, .7):  # a longer offer gets a smaller picture
        pdf, left = page(slug, road, dot, pic, share)
        if left > 26:
            break
    assert left > 26, f"{slug}: the offer is too long for one page"
    with open(os.path.join(args.out, f"corridor-board-onepager-{slug}.pdf"), "wb") as f:
        f.write(pdf)
    print(f"{slug}: written, picture at {share:.0%} of the width, {left:.0f} points left")

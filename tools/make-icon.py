# Builds Lamis's LQ icon (option C: serif LQ in maroon on cream with a maroon frame) from Young Serif outlines.
# Run from the repo root:  python3 -m pip install fonttools brotli pillow && python3 tools/make-icon.py src/icons
import re, sys, os
from types import SimpleNamespace
def _glyphs(fontfile, text, track=0):
    f=TTFont(fontfile); gs=f.getGlyphSet(); cmap=f.getBestCmap(); upm=f["head"].unitsPerEm
    cap=f["OS/2"].sCapHeight or 0.7*upm; x=0; parts=[]
    for ch in text:
        g=cmap[ord(ch)]; parts.append((g,x)); x+=gs[g].width+track*upm
    return f,gs,parts,cap,upm
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.svgPathPen import SVGPathPen
from PIL import Image, ImageDraw, ImageFont
OUT=sys.argv[1]; os.makedirs(OUT, exist_ok=True)
M, C = "#7a1230", "#fbf6f0"   # the site's maroon (--m) and paper (--paper)
gen=SimpleNamespace(fonts={"serif":"src/fonts/young-serif-latin-400-normal.woff2"}, glyphs=_glyphs)
t=TTFont(gen.fonts["serif"]); t.flavor=None; t.save("/tmp/icon-serif.ttf")
def layout(S, w, h):
    f,gs,parts,cap,upm=gen.glyphs(gen.fonts["serif"],"LQ",-0.02)
    bp=BoundsPen(gs)
    for g,x in parts: gs[g].draw(TransformPen(bp,(1,0,0,1,x,0)))
    xmin,ymin,xmax,ymax=bp.bounds
    s=min(S*w/(xmax-xmin), S*h/cap)
    return f,gs,parts,cap,upm,s,(S-(xmax-xmin)*s)/2-xmin*s, S/2+cap*s/2
def svg(w=0.74, h=0.53, frame=20, rx=112):
    f,gs,parts,cap,upm,s,tx,ty=layout(512,w,h)
    pp=SVGPathPen(gs)
    for g,x in parts: gs[g].draw(TransformPen(pp,(s,0,0,-s,tx+x*s,ty)))
    d=re.sub(r"\d+\.\d+", lambda m: f"{float(m.group()):.1f}".rstrip("0").rstrip("."), pp.getCommands())
    i=frame/2
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="{rx}" fill="{C}"/>'
            f'<rect x="{i}" y="{i}" width="{512-frame}" height="{512-frame}" rx="{rx-i}" fill="none" stroke="{M}" stroke-width="{frame}"/>'
            f'<path fill="{M}" d="{d}"/></svg>\n')
def png(size, w, h, frame, rx, ss=8, square=False):
    S=size*ss; f,gs,parts,cap,upm,s,tx,ty=layout(S,w,h)
    im=Image.new("RGBA",(S,S),(0,0,0,0)); dr=ImageDraw.Draw(im)
    R=int(S*rx/512); fw=max(1,round(S*frame/512))
    if square: dr.rectangle([0,0,S-1,S-1],fill=C)
    dr.rounded_rectangle([0,0,S-1,S-1],radius=R,fill=C)
    if frame: dr.rounded_rectangle([0,0,S-1,S-1],radius=R,outline=M,width=fw)
    font=ImageFont.truetype("/tmp/icon-serif.ttf",size=round(s*upm))
    for ch,(g,x) in zip("LQ",parts): dr.text((tx+x*s,ty),ch,font=font,fill=M,anchor="ls")
    return im.resize((size,size),Image.LANCZOS)
# the SVG is what most browsers show in the tab, so it uses the tab layout too
open(f"{OUT}/icon.svg","w").write(svg(0.82,0.58,28,104))
# tab sizes: bigger letters and a frame about 1px wide, so LQ stays readable
small={n:png(n,0.84,0.60,512/n*1.0 if n<=32 else 24,96) for n in (16,32,48)}
small[48].save(f"{OUT}/favicon.ico", sizes=[(16,16),(32,32),(48,48)], append_images=[small[16],small[32]])
# home screen: a full square (the phone rounds the corners itself), with the frame following that rounding
png(180,0.74,0.53,22,115,square=True).save(f"{OUT}/apple-touch-icon.png")
for n in (192,512): png(n,0.74,0.53,20,112).save(f"{OUT}/icon-{n}.png")
print(sorted(os.listdir(OUT)))

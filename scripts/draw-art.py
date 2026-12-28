"""Draws the app icon with headless Chrome. Usage: python3 scripts/draw-art.py"""
import os
import subprocess
import tempfile
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', '')
TMP = tempfile.mkdtemp()
def gem(x,y,c,colour):
    """One cut gem, with the same faces as in src/games/block-fit/shapes.ts."""
    i,r=c*.24,c*.1
    face=lambda fill,*p:f'<polygon fill="{fill}" points="'+' '.join(f'{x+a:.1f},{y+b:.1f}' for a,b in p)+'"/>'
    clip=f'g{x}-{y}'
    return (f'<clipPath id="{clip}"><rect x="{x}" y="{y}" width="{c}" height="{c}" rx="{r}"/></clipPath><g clip-path="url(#{clip})"><rect x="{x}" y="{y}" width="{c}" height="{c}" fill="{colour}"/>'
        +face('rgba(255,255,255,.5)',(0,0),(c,0),(c-i,i),(i,i))+face('rgba(255,255,255,.2)',(0,0),(i,i),(i,c-i),(0,c))
        +face('rgba(26,8,64,.18)',(c,0),(c,c),(c-i,c-i),(c-i,i))+face('rgba(26,8,64,.35)',(0,c),(i,c-i),(c-i,c-i),(c,c))
        +face('rgba(255,255,255,.25)',(i,i),(c-i,i),(i,c-i))+'</g>')
def shot(name,w,h,body,transparent=False):
    f=os.path.join(TMP, name.replace('/', '_') + '.html')
    open(f,'w').write(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="display:block">{body}</svg>')
    subprocess.run(['google-chrome','--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars']+(['--default-background-color=00000000'] if transparent else [])+[f'--window-size={w},{h}',f'--screenshot={O}{name}.png','file://'+f],capture_output=True)
# icon: three gems in an L, and one empty place
def blocks(c,g,x0,y0,fill=None):
    cells=[(0,0,'#2f86f0'),(0,1,'#e5386d'),(1,1,'#f2cb2e')]
    at=lambda x,y:(x0+x*(c+g),y0+y*(c+g))
    r=lambda x,y,f:f'<rect x="{at(x,y)[0]}" y="{at(x,y)[1]}" width="{c}" height="{c}" rx="{c*.1}" fill="{f}"/>'
    if fill: return ''.join(r(x,y,fill) for x,y,_ in cells)
    return r(1,0,'#24155a')+''.join(gem(*at(x,y),c,k) for x,y,k in cells)
bg='<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1d7a"/><stop offset="1" stop-color="#150b3a"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#b)"/>'
shot('icon',1024,1024,bg+blocks(330,24,170,170))
shot('android-icon-background',1024,1024,bg)
shot('android-icon-foreground',1024,1024,blocks(220,16,284,284),True)
shot('android-icon-monochrome',1024,1024,blocks(220,16,284,284,'#ffffff'),True)
shot('splash-icon',512,512,blocks(230,18,17,17),True)
subprocess.run(['cp',O+'icon.png',O+'favicon.png'])

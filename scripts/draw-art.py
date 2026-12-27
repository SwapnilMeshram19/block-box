"""Draws the scene pictures and the app icon with headless Chrome. Usage: python3 scripts/draw-art.py"""
import os
import subprocess
import tempfile
O = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', '')
TMP = tempfile.mkdtemp()
# Sky from top to bottom, then the sun and the far, middle and near mountains.
# SCENE must match MOUNTAIN_DAWN in src/ui/scenes.ts. The app icon still has the first, softer colours.
SCENE=([(0,'#3a4bb0'),(.22,'#7a4db8'),(.42,'#d1568f'),(.62,'#fa8664'),(1,'#ffc27a')],'#ffe3a3','#c4508f','#8a45b0','#4b3fa6')
ICON=([(0,'#4f74c4'),(.35,'#93a9dc'),(.6,'#f6bfa6'),(1,'#ffe2b8')],'#fff6dc','#a99fce','#7078bd','#465099')
def mountain(w,h,sun=.13,colours=SCENE):
    sky,light,c1,c2,c3=colours
    stops=''.join(f'<stop offset="{at}" stop-color="{c}"/>' for at,c in sky)
    k=.55 if h>w else 1
    pts=lambda s:' '.join(f"{a*w:.1f},{(b if b==1 else .62+(b-.62)*k)*h:.1f}" for a,b in s)
    far=[(0,.62),(.18,.42),(.34,.58),(.55,.32),(.78,.60),(1,.44),(1,1),(0,1)]
    mid=[(0,.74),(.25,.56),(.45,.74),(.70,.50),(1,.72),(1,1),(0,1)]
    near=[(0,.90),(.20,.74),(.50,.90),(.82,.70),(1,.84),(1,1),(0,1)]
    return f'''<defs><linearGradient id="m" x1="0" y1="0" x2="0" y2="1">{stops}</linearGradient></defs>
<rect width="{w}" height="{h}" fill="url(#m)"/><circle cx="{.32*w}" cy="{(.38 if h<=w else .43)*h}" r="{sun*min(w,h)}" fill="{light}"/><polygon points="{pts(far)}" fill="{c1}"/><polygon points="{pts(mid)}" fill="{c2}"/><polygon points="{pts(near)}" fill="{c3}"/>'''
def shot(name,w,h,body,transparent=False):
    f=os.path.join(TMP, name.replace('/', '_') + '.html')
    open(f,'w').write(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" style="display:block">{body}</svg>')
    subprocess.run(['google-chrome','--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars']+(['--default-background-color=00000000'] if transparent else [])+[f'--window-size={w},{h}',f'--screenshot={O}{name}.png','file://'+f],capture_output=True)
shot('scenes/mountain',1080,1080,mountain(1080,1080))
shot('scenes/mountain-tall',1080,2340,mountain(1080,2340,.17))
# icon: three blocks (an L) as windows onto the scene
def blocks(c,g,x0,y0,fill=None):
    cells=[(0,0),(0,1),(1,1)]
    r=lambda x,y:f'<rect x="{x0+x*(c+g)}" y="{y0+y*(c+g)}" width="{c}" height="{c}" rx="{c*.18}"'
    empty=r(1,0)+' fill="#181b3a"/>'
    if fill: return ''.join(r(x,y)+f' fill="{fill}"/>' for x,y in cells)
    s=2*c+g
    return empty+f'<clipPath id="c">{"".join(r(x,y)+"/>" for x,y in cells)}</clipPath><g clip-path="url(#c)"><g transform="translate({x0} {y0})">{mountain(s,s,.17,ICON)}</g></g>'
bg='<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232b68"/><stop offset="1" stop-color="#12142e"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#b)"/>'
shot('icon',1024,1024,bg+blocks(330,24,170,170))
shot('android-icon-background',1024,1024,bg)
shot('android-icon-foreground',1024,1024,blocks(220,16,284,284),True)
shot('android-icon-monochrome',1024,1024,blocks(220,16,284,284,'#ffffff'),True)
shot('splash-icon',512,512,blocks(230,18,17,17),True)
subprocess.run(['cp',O+'icon.png',O+'favicon.png'])

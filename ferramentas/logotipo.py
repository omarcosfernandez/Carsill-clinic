# Vetoriza a palavra "Carsill" a partir do logótipo original (JPEG 1080 px).
import sys,numpy as np,potrace
from PIL import Image,ImageFilter
im=Image.open(sys.argv[1]).convert('RGB').crop((270,595,810,790)); im=im.resize((im.width*6,im.height*6),Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
a=np.asarray(im).astype(float); fundo=np.array([242,237,233.]); d=np.sqrt(((a-fundo)**2).sum(-1)); m=d>62
ys,xs=np.where(m); print(xs.min(),xs.max(),ys.min(),ys.max(),file=sys.stderr)
t=potrace.Bitmap(~m).trace(turdsize=400,alphamax=1.2,opttolerance=1.2); k=.1; x0,y0=xs.min(),ys.min()
f=lambda p:f"{(p.x-x0)*k:.1f} {(p.y-y0)*k:.1f}"; o=[]
for c in t:
    o.append('M'+f(c.start_point))
    for s in c.segments: o.append(('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else 'C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point))
    o.append('Z')
print(f"{(xs.max()-x0)*k:.0f} {(ys.max()-y0)*k:.0f}|"+''.join(o))

# Gera a mão 3D (malha compacta) a partir de um campo de distâncias.
import numpy as np, json, sys, base64
from skimage.measure import marching_cubes
H=float(sys.argv[1]) if len(sys.argv)>1 else .24
def rot(v,ax,a):
    c,s=np.cos(a),np.sin(a); x,y,z=v
    if ax=='z': return np.array([c*x-s*y,s*x+c*y,z])
    if ax=='x': return np.array([x,c*y-s*z,s*y+c*z])
D=np.pi/180
prims=[]; nails=[]; dedos=[]; nos=[]
def cone(a,b,ra,rb,k): prims.append((np.array(a,float),np.array(b,float),ra,rb,k))
def curva(pts,rs,n=30):
    # Catmull-Rom centrípeta simples por posição e raio
    P=np.c_[np.array(pts,float),rs]; P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
    for i in range(1,len(P)-2):
        for t in np.linspace(0,1,n//(len(P)-3)+1)[:-1]:
            a,b,c,d=P[i-1:i+3]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    out.append(P[-2]); return np.array(out)
def unha(d,nrm,tip,w): nails.append(dict(d=d,n=nrm,tip=tip,w=w))
def finger(m,ang,L,R,curl,nw):
    p=np.array(m,float); bend=0; pts=[p]
    for l,c in zip(L,curl):
        bend+=c; d=rot(rot(np.array([0,1,0.]),'x',-bend*D),'z',-ang*D); pts+= [p+d*l/2,p+d*l]; p=p+d*l
    nrm=rot(rot(np.array([0,0,1.]),'x',-bend*D),'z',-ang*D)
    nos.append([*pts[2],R[2],*d]); nos.append([*pts[4],R[4],*d])
    dedos.append(curva(pts,R)); unha(d,nrm,p+d*R[-1],nw)
#            MCP  meio  PIP  meio  DIP  meio ponta
finger((-2.35,9.2,.05),-7,(4.3,2.65,1.55),(.80,.76,.745,.675,.655,.62,.50),(2,7,6),1.0)
finger((-.62,9.8,.24),-2,(4.75,3.0,1.65),(.82,.78,.765,.69,.67,.63,.51),(1,8,7),1.05)
finger((1.12,9.45,.14),3.5,(4.35,2.8,1.65),(.79,.74,.725,.655,.635,.60,.485),(3,10,8),.98)
finger((2.68,8.6,-.12),11,(3.4,2.0,1.4),(.69,.64,.62,.555,.54,.51,.41),(5,13,9),.82)
def thumb():
    P=[(-1.9,2.4,-.5),(-3.1,4.3,-.75),(-4.15,6.0,-.85),(-4.85,7.4,-.85),(-5.3,8.7,-.80),(-5.58,9.6,-.78),(-5.8,10.45,-.82)]
    dedos.append(curva(P,(1.35,1.12,.92,.80,.785,.74,.58)))
    d=np.array(P[-1])-np.array(P[-3]); d/=np.linalg.norm(d); n=np.array([-.30,0,.95]); n-=d*(n@d); n/=np.linalg.norm(n)
    unha(d,n,np.array(P[-1])+d*.58,1.2); nos.append([*P[4],.785,*d])
thumb()
for x0,x1,y1,z1,r0,r1 in ((-1.4,-2.35,9.2,.0,1.12,.70),(-.5,-.62,9.8,.15,1.22,.74),(.5,1.12,9.45,.05,1.18,.70),(1.3,2.68,8.6,-.2,1.05,.62)):
    cone((x0,2.2,-.15),(x1,y1,z1),r0,r1,.9)
cone((-.85,-8,-.1),(-.85,1.6,-.1),1.6,1.12,1.0); cone((.85,-8,-.1),(.7,1.6,-.1),1.6,1.12,1.0)
def seg(P,a,b,ra,rb):
    ab=b-a; t=np.clip(((P-a)@ab)/(ab@ab),0,1); q=P-(a+ab*t[...,None]); return np.sqrt((q*q).sum(-1))-(ra+(rb-ra)*t)
def sm(out,d,k):
    h=np.clip(.5+.5*(out-d)/k,0,1); return out*(1-h)+d*h-k*h*(1-h)
def fsdf(P):
    P=np.asarray(P,float); out=None
    for a,b,ra,rb,k in prims:
        d=seg(P,a,b,ra,rb); out=d if out is None else sm(out,d,k)
    ds=[]
    for c in dedos:
        d=np.full(P.shape[:-1],1e9)
        for i in range(len(c)-1): d=np.minimum(d,seg(P,c[i,:3],c[i+1,:3],c[i,3],c[i+1,3]))
        ds.append(d)
    for i,d in enumerate(ds): out=sm(out,d,1.1 if i==4 else .55)
    return out
lo=np.array([-8.,-5.5,-3.4]);hi=np.array([6.2,20.5,3.])
# assenta cada unha na pele: mede a altura do dedo na cutícula e perto da ponta
for u in nails:
    d,n,w=u['d'],u['n'],u['w']
    def altura(back):
        p=u['tip']-d*back; hs=np.linspace(0,1.6,400); v=fsdf(p+n*hs[:,None]); return p+n*hs[np.argmax(v>0)]
    c,f_=altura(1.42*w),altura(.42*w)
    d2=f_-c; d2/=np.linalg.norm(d2); d2=d2*.8+d*.2; d2/=np.linalg.norm(d2); n2=n-d2*(n@d2); n2/=np.linalg.norm(n2)
    o=c+n2*.055*w; s_=np.cross(d2,n2); u.clear(); u.update(o=o.tolist(),d=d2.tolist(),n=n2.tolist(),s=s_.tolist(),w=w)
ax=[np.arange(lo[i],hi[i],H) for i in range(3)]
G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).astype(np.float32)
V=np.concatenate([fsdf(G[i:i+8]) for i in range(0,len(G),8)])
v,f,_,_=marching_cubes(V,0); v=v*H+lo
# suaviza triângulos finos: puxa para a superfície após relaxar
import collections
def grad(P,e=.03):
    g=np.stack([fsdf(P+np.eye(3)[i]*e)-fsdf(P-np.eye(3)[i]*e) for i in range(3)],-1); return g/np.linalg.norm(g,axis=1,keepdims=True)
e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.concatenate([e,e[:,::-1]])
bord=v[:,1]<lo[1]+H*.6
for it in range(6):
    s=np.zeros_like(v);c=np.zeros(len(v));np.add.at(s,e[:,0],v[e[:,1]]);np.add.at(c,e[:,0],1)
    nv=v*.4+.6*s/c[:,None]; nv[bord]=v[bord]; v=nv
    n=grad(v); v=v-n*fsdf(v)[:,None]*np.where(bord,0,1)[:,None]
# junta vértices muito próximos (menos triângulos)
key=np.round(v/(H*.62)).astype(int); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel()
m=inv.max()+1; nv=np.zeros((m,3));c=np.zeros(m);np.add.at(nv,inv,v);np.add.at(c,inv,1);v=nv/c[:,None]
f=inv[f]; f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
v=v-grad(v)*fsdf(v)[:,None]; n=grad(v)
fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); flip=(fn*n[f[:,0]]).sum(1)<0; f[flip]=f[flip][:,::-1]
# oclusão ambiente e sombra da luz principal, cozidas por vértice
rng=np.random.default_rng(1); ao=np.zeros(len(v)); S=40
for i in range(S):
    d=rng.normal(size=(len(v),3)); d/=np.linalg.norm(d,axis=1,keepdims=True); d=d+n; d/=np.linalg.norm(d,axis=1,keepdims=True)
    o=np.ones(len(v))
    for t in (.25,.6,1.2,2.2): o=np.minimum(o,np.clip(fsdf(v+n*.05+d*t)/(t*.45),0,1))
    ao+=o/S
L=np.array([-.55,.62,.56]);L/=np.linalg.norm(L); sh=np.ones(len(v)); t=.12
for i in range(34):
    d=fsdf(v+n*.06+L*t); sh=np.minimum(sh,np.clip(.5+5*d/t,0,1)); t+=.2
def oct(n):
    n=n/np.abs(n).sum(1,keepdims=True); x,y=n[:,0].copy(),n[:,1].copy(); neg=n[:,2]<0
    ox=np.where(neg,(1-np.abs(y))*np.where(x>=0,1,-1),x); oy=np.where(neg,(1-np.abs(x))*np.where(y>=0,1,-1),y); return ox,oy
ox,oy=oct(n); q=np.round((v-lo)/(hi-lo)*65535).astype('<u2')
att=np.stack([np.round((ox*.5+.5)*255),np.round((oy*.5+.5)*255),np.round(ao*255),np.round(sh*255)],1).clip(0,255).astype(np.uint8)
# ordena vértices por primeira utilização (comprime melhor)
f=f[np.lexsort((v[f[:,0],2],np.round(v[f[:,0],1]/H)))]
order=np.full(len(v),-1);k=0
for i in f.ravel():
    if order[i]<0: order[i]=k;k+=1
o=np.argsort(np.where(order<0,1<<30,order))[:k]; f=order[f]; q=q[o];att=att[o]
b=q.astype('<u2').tobytes()+att.tobytes()+f.astype('<u2').tobytes()
open('/tmp/mao.bin','wb').write(b)
json.dump(dict(nv=int(k),nt=len(f),lo=lo.tolist(),hi=hi.tolist(),unhas=nails,nos=[[round(float(x),3) for x in j] for j in nos]),open('/tmp/mao.json','w'))
import gzip; print(k,len(f),len(b),len(gzip.compress(b)))

"""Genera data.js y results.js a partir de las tomas de Tracker en ../tomas.
Uso: python3 -I fit.py   (desde site/analysis)
v_T = pendiente de x(t) para t >= 0.5 s. b = m*A/v_T. La toma 30.3 se excluye
(exportada con dt = 0.1 s, no concuerda con las otras).
A 45 y 60 se usan las tomas grabadas con tripode (45.4 y 60.4). Las anteriores
(45.1-45.3, 60.1-60.3) quedan en ../tomas como comparacion: b = 0.0255 y 0.0278."""
import json, math
import numpy as np
g=9.81; M=0.002; TH=[15,16,16]                     # tres mediciones de theta_c (nivel del iPhone)
THC=float(np.mean(TH)); U=float(np.std(TH,ddof=1)); T0=0.5
TAKES={30:['30.1','30.2'],45:['45.4'],60:['60.4']}
def A(a,thc=THC): t=math.radians(a); return g*(math.sin(t)-math.tan(math.radians(thc))*math.cos(t))
def load(k):
    r=[l.split()[:3] for l in open(f'../tomas/{k}.txt').read().splitlines()[2:]]
    d=np.array([[float(v) for v in l] for l in r if len(l)==3]); return d[:,0],d[:,1]-d[0,1]
def vel(t,x,h=3):                                   # pendiente local de 7 puntos
    return np.array([np.polyfit(t[max(0,i-h):i+h+1],x[max(0,i-h):i+h+1],1)[0] for i in range(len(t))])
def rnd(a,n=5): return [round(float(v),n) for v in a]
DATA={}; R={}
for a,keys in TAKES.items():
    T=[]; vts=[]; ends=[]
    for k in keys:
        t,x=load(k); v=vel(t,x)
        T.append(dict(id=k,t_s=rnd(t,3),x_exp_m=rnd(x),v_exp_ms=rnd(v)))
        s=t>=T0; vts.append(np.polyfit(t[s],x[s],1)[0])
        e=x>=x[-1]-0.2; ends.append(np.polyfit(t[e],x[e],1)[0])
    bs=[M*A(a)/v for v in vts]; b=float(np.mean(bs))
    ub_t=float(np.std(bs,ddof=1)) if len(bs)>1 else 0.0; ub_th=b*abs(A(a,THC-U)-A(a,THC+U))/2/A(a)
    tau=M/b; vT=A(a)*tau
    res=tot=0; fps=[]
    for q in T:
        t=np.array(q['t_s']); x=np.array(q['x_exp_m']); xm=vT*t-vT*tau*(1-np.exp(-t/tau))
        res+=((x-xm)**2).sum(); tot+=((x-x.mean())**2).sum(); fps.append(1/np.median(np.diff(t)))
    DATA[a]=dict(T[0],takes=T)
    R[a]=dict(vT=vT,b=b,ub=math.hypot(ub_t,ub_th),tau=tau,r2=1-res/tot,n=len(keys),
              fps=float(np.median(fps)),bEnd=float(np.mean([M*A(a)/v for v in ends])))
R['summary']=dict(b_mean=float(np.mean([R[a]['b'] for a in TAKES])),thc=THC,uthc=U)
open('../data.js','w').write('window.DATA='+json.dumps(DATA,separators=(',',':'))+';')
open('../results.js','w').write('window.RESULTS='+json.dumps(R)+';')
for k,v in R.items(): print(k,{a:round(b,4) for a,b in v.items()})

"""Ajuste de v_T, b y tau a partir de x(t) de Tracker. Uso: python3 -I fit.py  (desde site/analysis)
Modelo: x(t)=vT*t - vT*tau*(1-exp(-t/tau)), con tau=vT/A y A=g(sin(th)-mu*cos(th)).
v_T se obtiene de la pendiente de x(t) para t>=T0 (regimen estacionario, sin depender de v(t) ruidoso)."""
import csv, json, math
import numpy as np
g=9.81; M=0.002; THC=21.0; U_THC=1.0   # incertidumbre supuesta de theta_c: +-1 grado
T0=0.5; WIN=(0.3,1.0)                  # ventana principal y rango para medir sensibilidad
def A(th,thc): 
    mu=math.tan(math.radians(thc)); t=math.radians(th); return g*(math.sin(t)-mu*math.cos(t))
def slope(t,x,t0):
    s=t>=t0; p,cov=np.polyfit(t[s],x[s],1,cov=True); return p[0],math.sqrt(cov[0,0]),int(s.sum())
out={}
for a in (31,45,60):
    d=np.genfromtxt(f"../csv/{a}_limpio.csv",delimiter=",",names=True)
    t,x,v=d['t_s'],d['x_exp_m'],d['v_exp_ms']
    vT,se,n=slope(t,x,T0)
    sl=[slope(t,x,w)[0] for w in np.linspace(WIN[0],WIN[1],8)]
    spread=(max(sl)-min(sl))/2
    u_v=math.sqrt(se**2+spread**2)
    A0=A(a,THC); uA=(abs(A(a,THC+U_THC)-A0)+abs(A(a,THC-U_THC)-A0))/2
    b=M*A0/vT; ub=b*math.sqrt((u_v/vT)**2+(uA/A0)**2)
    tau=vT/A0
    xm=vT*t-vT*tau*(1-np.exp(-t/tau)); vm=vT*(1-np.exp(-t/tau))
    r2=1-((x-xm)**2).sum()/((x-x.mean())**2).sum()
    rmse_x=math.sqrt(((x-xm)**2).mean()); rmse_v=math.sqrt(((v[1:]-vm[1:])**2).mean())  # se omite v(0) (artefacto de Tracker)
    dt=float(np.median(np.diff(t)))
    out[a]=dict(vT=vT,u_vT=u_v,se=se,spread=spread,A=A0,uA=uA,b=b,ub=ub,tau=tau,r2=r2,rmse_x=rmse_x,rmse_v=rmse_v,fps=1/dt,n=n,v0=float(v[0]))
    print(a,{k:round(v,4) if isinstance(v,float) else v for k,v in out[a].items()})
bs=[out[a]['b'] for a in out]; ub=[out[a]['ub'] for a in out]
w=[1/u**2 for u in ub]; bm=sum(b*wi for b,wi in zip(bs,w))/sum(w)
chi2=sum(((b-bm)/u)**2 for b,u in zip(bs,ub))
print("b ponderado",bm,"chi2 (2 gl)",chi2)
out['summary']=dict(b_mean=bm,chi2=chi2)
open("../results.js","w").write("window.RESULTS="+json.dumps(out)+";")

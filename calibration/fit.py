import pandas as pd, numpy as np, json
from scipy.optimize import minimize
from sklearn.metrics import roc_auc_score
IDS=['structure','length','tone','punct','fw','wlen','read','phrase','shape','edit']
P0=pd.read_json('raw_pairs.json');rng=np.random.default_rng(0);msk=rng.random(len(P0))<.5;P=P0[msk];PT=P0[~msk];Cs=pd.read_json('raw_cases.json');order=json.load(open('order.json'))
order=[o for o in order if o!=['Casual text message','Enron business email']]
diff=P[(P.set=='enron')&(P.same==0)]
K=[1.0]
CAP=np.array([.3,.3,.3,.3,.3,.3,.3,.12,.3,.12])
def score(df,null,w,k=None):
    k=K[0] if k is None else k
    a=np.clip((df[IDS].values-null)/(1-null),0,1);x=(a@w)/w.sum();return 100*(1-(1-x)**k)
def total(df,null,w):
    t=np.minimum(99,np.floor(score(df,null,w)));return np.where(df.ident==1,100,t) if 'ident' in df else t
LEVELS=[('doctor',1,72,90),('doctor',0,28,50),('enron',0,0,12),('enron',1,5,30)]
def wts(theta):
    e=np.exp(theta-theta.max());return .03+.7*e/e.sum()
def loss(theta,null):
    w=wts(theta[:-1]);K[0]=1+np.clip(theta[-1],0,1.5);s=score(Cs,null,w);s=np.where(Cs.ident==1,100,np.minimum(99,s))
    L=np.sum(np.maximum(0,Cs.lo-s)**2+np.maximum(0,s-Cs.hi)**2)
    idx={n:i for i,n in enumerate(Cs.n)}
    L+=sum(np.maximum(0,s[idx[y]]+2-s[idx[x]])**2 for x,y in order)
    # discrimination on real pairs: hinge on same-vs-diff margin (doctor weighted higher)
    for st,lam in [('doctor',3.0),('enron',1.0)]:
        d=P[P.set==st];sp=score(d,null,w)
        L-=lam*30*(sp[d.same.values==1].mean()-sp[d.same.values==0].mean())/ (sp.std()+1e-6)
    for st,sm,lo,hi in LEVELS:
        d=P[(P.set==st)&(P.same==sm)];m=np.median(np.minimum(99,score(d,null,w)))
        L+=3*(max(0,lo-m)**2+max(0,m-hi)**2)
    L+=2000*np.sum(np.maximum(0,w-CAP)**2)
    return L+ .05*np.sum(theta[:-1]**2)
best=None
for q in [.5,.6,.7,.75,.8,.9]:
    null=diff[IDS].quantile(q).values
    r=minimize(loss,np.r_[np.zeros(len(IDS)),.3],args=(null,),method='Powell',options={'maxiter':20000,'xtol':1e-3,'ftol':1e-4})
    w=wts(r.x[:-1]);K[0]=1+np.clip(r.x[-1],0,1.5);kk=K[0];t=total(Cs,null,w)
    ok=int(((t>=Cs.lo)&(t<=Cs.hi)).sum())
    auc={st:roc_auc_score(PT[PT.set==st].same,score(PT[PT.set==st],null,w)) for st in ['doctor','enron']}
    lv=[int(np.median(np.minimum(99,score(PT[(PT.set==st)&(PT.same==sm)],null,w)))) for st,sm,_,_ in LEVELS]
    print('   held-out medians doctor same/diff, enron diff/same:',lv)
    print(f'q={q} loss={r.fun:.1f} ranges {ok}/{len(Cs)} held-out AUC doctor {auc["doctor"]:.3f} enron {auc["enron"]:.3f}')
    if best is None or (ok,-r.fun)>(best[0],-best[1]):best=(ok,r.fun,q,null,w,t,auc,kk)
ok,f,q,null,w,t,auc,kk=best;K[0]=kk;print('k',round(kk,3))
print('best q',q, 'weights',dict(zip(IDS,np.round(w/w.sum(),3))))
print('null',dict(zip(IDS,np.round(null,3))))
for n,lo,hi,x in zip(Cs.n,Cs.lo,Cs.hi,t):print(f"{'✓' if lo<=x<=hi else '✗'} {int(x):3d} [{lo}-{hi}] {n}")
levels=[[nm,int(np.median(np.where(True,np.minimum(99,np.floor(score(PT[(PT.set==st)&(PT.same==sm)],null,w))),0)))] for nm,st,sm in [['Same doctor, different patient','doctor',1],['Different doctors','doctor',0],['Same Enron writer','enron',1],['Different Enron writers','enron',0]]]
print(levels)
b=json.load(open('fwbase.json'))
json.dump({**b,'deltaScale':1,'k':kk,'q':q,'null':dict(zip(IDS,null.tolist())),'w':dict(zip(IDS,(w/w.sum()).tolist())),'auc':auc,'levels':levels},open('../params.json','w'))

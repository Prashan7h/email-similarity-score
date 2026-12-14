"""Build the paper's figures (black-and-white SVG) from the calibration data. Run from the repo root."""
import json, numpy as np, pandas as pd
from scipy.stats import rankdata
def roc_auc_score(y,s):
    y=np.asarray(y);r=rankdata(np.asarray(s));p=y.sum();n=len(y)-p;return (r[y==1].sum()-p*(p+1)/2)/(p*n)
def roc_curve(y,s):
    y=np.asarray(y);s=np.asarray(s);th=np.r_[np.inf,np.unique(s)[::-1]];P=y.sum();N=len(y)-P
    return np.array([((s>=t)&(y==0)).sum()/N for t in th]),np.array([((s>=t)&(y==1)).sum()/P for t in th]),th
R='results/'; O='paper/figs/'
IDS=['structure','length','tone','punct','fw','wlen','read','phrase','shape','edit']
NAME={'structure':'Structure','length':'Length &amp; rhythm','tone':'Tone','punct':'Punctuation &amp; casing','fw':'Function words','wlen':'Word length','read':'Readability','phrase':'Phrasing','shape':'Shape','edit':'Edits','content':'Content (unscored)'}
P=json.load(open('params.json')); null=np.array([P['null'][k] for k in IDS]); w=np.array([P['w'][k] for k in IDS]); k=P['k']
D=pd.read_json('calibration/raw_pairs.json'); rng=np.random.default_rng(0); msk=rng.random(len(D))<.5; T=D[~msk].copy()
def ess(df):
    a=np.clip((df[IDS].values-null)/(1-null),0,1); x=(a@w)/w.sum(); return np.minimum(99,np.floor(100*(1-(1-x)**k)))
T['ess']=ess(T)
FONT='font-family="Times New Roman, Times, serif"'
def svg(wd,ht,body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {wd} {ht}" width="{wd}" height="{ht}" {FONT} font-size="12"><rect width="100%" height="100%" fill="#fff"/>{body}</svg>'
def t(x,y,s,a='start',sz=12,extra=''): return f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{a}" font-size="{sz}" {extra}>{s}</text>'
def line(x1,y1,x2,y2,st='#000',sw=1,dash=''): return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{st}" stroke-width="{sw}" {"stroke-dasharray=%s"%chr(34)+dash+chr(34) if dash else ""}/>'
out={}

# Fig 2: per-measure AUC of raw similarity, held-out pairs
rows=[]
for m in IDS+['content']:
    rows.append((m,roc_auc_score(T[T.set=='doctor'].same,T[T.set=='doctor'][m]),roc_auc_score(T[T.set=='enron'].same,T[T.set=='enron'][m])))
rows.sort(key=lambda r:-r[1]); out['auc_measures']=rows
L,W,top,rh=150,330,30,20; H=top+rh*len(rows)+40; X=lambda v:L+(v-.4)/.6*W
b=''.join(line(X(v),top-6,X(v),top+rh*len(rows),'#ccc' if v!=.5 else '#888',1,'' if v!=.5 else '3,3')+t(X(v),top+rh*len(rows)+16,f'{v:.1f}','middle',11) for v in [.4,.5,.6,.7,.8,.9,1.0])
for i,(m,dd,ee) in enumerate(rows):
    y=top+i*rh+rh/2; b+=t(L-8,y+4,NAME[m],'end',11.5)+line(X(min(dd,ee)),y,X(max(dd,ee)),y,'#000',1)
    b+=f'<circle cx="{X(dd):.1f}" cy="{y:.1f}" r="4.5" fill="#000"/><circle cx="{X(ee):.1f}" cy="{y:.1f}" r="4.5" fill="#fff" stroke="#000" stroke-width="1.3"/>'
b+=t(L+W/2,H-6,'ROC AUC, same vs. different writer (held-out pairs)','middle',11.5)
b+=f'<circle cx="{L+10}" cy="12" r="4.5" fill="#000"/>'+t(L+20,16,'Doctor corpus',sz=11.5)+f'<circle cx="{L+130}" cy="12" r="4.5" fill="#fff" stroke="#000" stroke-width="1.3"/>'+t(L+140,16,'Enron corpus',sz=11.5)
open(O+'fig2_auc.svg','w').write(svg(L+W+20,H,b))

# Fig 3: chance baseline s0 and fitted weight per measure
order=sorted(IDS,key=lambda m:-P['w'][m]); L,top,rh=150,34,20; H=top+rh*len(order)+36; W1=200; gap=50; X1=lambda v:L+v*W1; X2=lambda v:L+W1+gap+v/.35*W1
b=t(L,16,'Strangers’ baseline s₀ (median raw similarity)',sz=11.5)+t(L+W1+gap,16,'Fitted weight w',sz=11.5)
for v in [0,.5,1]: b+=line(X1(v),top-6,X1(v),top+rh*len(order),'#ccc')+t(X1(v),top+rh*len(order)+16,f'{v:g}','middle',11)
for v in [0,.1,.2,.3]: b+=line(X2(v),top-6,X2(v),top+rh*len(order),'#ccc')+t(X2(v),top+rh*len(order)+16,f'{v:.1f}','middle',11)
for i,m in enumerate(order):
    y=top+i*rh+3; b+=t(L-8,y+11,NAME[m],'end',11.5)
    b+=f'<rect x="{X1(0)}" y="{y}" width="{X1(P["null"][m])-X1(0):.1f}" height="12" fill="#bbb"/>'
    b+=f'<rect x="{X2(0)}" y="{y}" width="{X2(P["w"][m])-X2(0):.1f}" height="12" fill="#000"/>'+t(X2(P['w'][m])+4,y+10,f'{P["w"][m]:.2f}',sz=10.5)
open(O+'fig3_weights.svg','w').write(svg(L+2*W1+gap+40,H,b))

# Fig 4: held-out ESS by pair type (strip + median)
G=[('Same doctor','doctor',1),('Different doctors','doctor',0),('Same Enron writer','enron',1),('Different Enron writers','enron',0)]
L,top,rh,W=150,14,46,360; H=top+rh*len(G)+34; X=lambda v:L+v/100*W; r2=np.random.default_rng(3); med={}
b=''.join(line(X(v),top,X(v),top+rh*len(G),'#ddd')+t(X(v),top+rh*len(G)+16,str(v),'middle',11) for v in range(0,101,20))
for i,(n,s,sm) in enumerate(G):
    v=T[(T.set==s)&(T.same==sm)].ess.values; y=top+i*rh+rh/2; med[n]=float(np.median(v)); b+=t(L-8,y+4,n,'end',11.5)
    b+=''.join(f'<circle cx="{X(x):.1f}" cy="{y+r2.uniform(-12,12):.1f}" r="1.6" fill="#000" fill-opacity=".28"/>' for x in v)
    q1,q3=np.percentile(v,[25,75]); b+=f'<rect x="{X(q1):.1f}" y="{y-15}" width="{X(q3)-X(q1):.1f}" height="30" fill="none" stroke="#000"/>'+line(X(med[n]),y-15,X(med[n]),y+15,'#000',2.5)+t(X(100)+6,y+4,f'{med[n]:.0f}',sz=11.5,extra='font-weight="bold"')
b+=t(L+W/2,H-4,'ESS (held-out pairs); box = interquartile range, bar = median','middle',11.5)
open(O+'fig4_levels.svg','w').write(svg(L+W+40,H,b)); out['medians']=med; out['n_heldout']={n:int(((T.set==s)&(T.same==sm)).sum()) for n,s,sm in G}

# Fig 5: ROC curves of the calibrated ESS
L,top,S=50,14,240; H=top+S+40; X=lambda v:L+v*S; Y=lambda v:top+(1-v)*S
b=f'<rect x="{L}" y="{top}" width="{S}" height="{S}" fill="none" stroke="#000"/>'+line(X(0),Y(0),X(1),Y(1),'#999',1,'3,3')
for v in [0,.5,1]: b+=t(X(v),top+S+15,f'{v:g}','middle',11)+t(L-6,Y(v)+4,f'{v:g}','end',11)
auc={}
for s,dash in [('doctor',''),('enron','6,4')]:
    d=T[T.set==s]; f,tp,_=roc_curve(d.same,d.ess); auc[s]=roc_auc_score(d.same,d.ess)
    b+=f'<polyline fill="none" stroke="#000" stroke-width="1.8" {"stroke-dasharray=%s"%chr(34)+dash+chr(34) if dash else ""} points="{" ".join(f"{X(a):.1f},{Y(c):.1f}" for a,c in zip(f,tp))}"/>'
b+=t(L+S/2,H-6,'False positive rate','middle',11.5)+f'<text transform="translate(14,{top+S/2}) rotate(-90)" text-anchor="middle" font-size="11.5">True positive rate</text>'
b+=line(L+S+16,top+20,L+S+40,top+20,'#000',1.8)+t(L+S+46,top+24,f'Doctor (AUC {auc["doctor"]:.2f})',sz=11.5)+line(L+S+16,top+42,L+S+40,top+42,'#000',1.8,'6,4')+t(L+S+46,top+46,f'Enron (AUC {auc["enron"]:.2f})',sz=11.5)
open(O+'fig5_roc.svg','w').write(svg(L+S+180,H,b)); out['auc']=auc

# Fig 6: degradation curves
M=json.load(open(R+'mono.json'))
def panel(ox,pts,x0,x1,xl,fmt):
    Wd,Hd,top=230,150,14; X=lambda v:ox+(v-x0)/(x1-x0)*Wd; Y=lambda v:top+(1-v/100)*Hd
    s=f'<rect x="{ox}" y="{top}" width="{Wd}" height="{Hd}" fill="none" stroke="#000"/>'
    for v in [0,50,100]: s+=line(ox,Y(v),ox+Wd,Y(v),'#ddd')+t(ox-5,Y(v)+4,str(v),'end',11)
    for v in np.linspace(x0,x1,5): s+=t(X(v),top+Hd+15,fmt(v),'middle',11)
    s+=f'<polyline fill="none" stroke="#000" stroke-width="1.8" points="{" ".join(f"{X(a):.1f},{Y(c):.1f}" for a,c in pts)}"/>'+''.join(f'<circle cx="{X(a):.1f}" cy="{Y(c):.1f}" r="3" fill="#000"/>' for a,c in pts)
    return s+t(ox+Wd/2,top+Hd+34,xl,'middle',11.5)
b=panel(40,M['words'],0,1,'Fraction of words replaced',lambda v:f'{v:.2g}')+panel(330,M['paras'],0,9,'Final paragraphs removed',lambda v:f'{v:.0f}')
b+=f'<text transform="translate(12,90) rotate(-90)" text-anchor="middle" font-size="11.5">ESS</text>'
open(O+'fig6_mono.svg','w').write(svg(580,215,b))

# Fig 7: hand-built test cases against expected ranges
V=json.load(open(R+'valid.json'))['cases']; L,top,rh,W=200,10,17,330; H=top+rh*len(V)+34; X=lambda v:L+v/100*W
b=''.join(line(X(v),top,X(v),top+rh*len(V),'#e3e3e3')+t(X(v),top+rh*len(V)+15,str(v),'middle',11) for v in range(0,101,20))
for i,c in enumerate(V):
    y=top+i*rh+rh/2; ok=c['lo']<=c['t']<=c['hi']; b+=t(L-8,y+4,c['n'],'end',11)
    b+=f'<rect x="{X(c["lo"])-1:.1f}" y="{y-4}" width="{max(2,X(c["hi"])-X(c["lo"])+2):.1f}" height="8" fill="#ccc"/>'
    b+=f'<circle cx="{X(c["t"]):.1f}" cy="{y}" r="3.8" fill="{"#000" if ok else "#fff"}" stroke="#000" stroke-width="1.4"/>'
b+=t(L+W/2,H-4,'ESS; grey = expected range, ● inside, ○ outside','middle',11.5)
open(O+'fig7_cases.svg','w').write(svg(L+W+20,H,b))
json.dump(out,open('results/figures.json','w'),indent=1); print(json.dumps(out,indent=1)[:1500])

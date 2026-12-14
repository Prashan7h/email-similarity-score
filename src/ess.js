// Email Similarity Score (ESS). MIT licence. Runs in the browser (global ESS) and in Node (require).
;(function(root){
// ---------- section parser: labels each block of an email with a role ----------
const ROLES=['Greeting','Acknowledgement','Purpose','Recap','Action lead','List','Next step','Invitation','Closing','Sign-off','Signature']
const CAT={
 greet:{hi:.45,dear:.25,hello:.15,hey:.05,other:.1},
 sign:{'best regards':.25,'kind regards':.2,regards:.1,'best wishes':.08,'warm regards':.07,thanks:.1,'many thanks':.05,best:.05,sincerely:.04,'take care':.04,other:.02},
 form:{bulleted:.6,numbered:.4},
 items:{1:.05,2:.15,3:.3,4:.25,5:.15,'6+':.1}
}
const bullet=/^\s*(?:[-*•]|\d+[.)])\s+/
const words=s=>s.match(/[a-z]+(?:['’][a-z]+)*/gi)||[]
const cues=[
 ['Greeting',/^(hi|hello|hey|dear|good morning|good afternoon|good evening|greetings)\b/i],
 ['Sign-off',/^(best(?: regards| wishes)?|warm(?:est)? regards|kind regards|regards|sincerely|cheers|take care|yours(?: sincerely)?|many thanks|thanks|thank you|with thanks|all the best)[,! .]*($|\n)/i],
 ['Action lead',/:\s*$/],
 ['Invitation',/feel free|reach out|let me know if|if you (?:have|need|notice)|any questions|do not hesitate|don't hesitate|please (?:contact|get in touch)|get in touch/i],
 ['Closing',/^(?:i |we )?(?:look(?:ing)? forward|have a (?:good|great|lovely)|see you|speak soon|talk soon|wishing you|i hope (?:you|this))/i],
 ['Acknowledgement',/^(?:thank|it was|great (?:to|speaking)|lovely|i appreciate|appreciate|nice (?:to|speaking)|i enjoyed|pleasure|good to)/i],
 ['Purpose',/summary|summari[sz]e|i(?:'m| am) writing|following (?:our|today|up)|wanted to|^here (?:is|are)|please find|attached|recap/i],
 ['Recap',/we (?:spoke|discussed|talked|covered|reviewed|agreed|went)|you mentioned|you told me|during (?:our|the)|you described/i],
 ['Next step',/follow[- ]?up (?:appointment|visit|call|meeting)|arrange a follow|schedule (?:a|an|another)|book (?:a|an|another)|catch up|meet again|next appointment|check in|reconnect|see you again/i]
]
function parse(text){
 let blocks=[],prev=''
 for(let line of text.replace(/\r/g,'').split('\n')){
  line=line.trim()
  if(!line){prev='';continue}
  let kind=bullet.test(line)?'list':'prose'
  if(kind===prev)blocks[blocks.length-1]+='\n'+line
  else blocks.push(line)
  prev=kind
 }
 const parts=blocks.map(s=>{
  let role='Body',a={}
  if(bullet.test(s)){role='List';let k=s.split('\n').length;a.form=/^\s*\d/.test(s)?'numbered':'bulleted';a.items=k>=6?'6+':String(k)}
  else for(const [r,re] of cues)if(re.test(s)){role=r;break}
  if(role==='Greeting'){let g=words(s)[0].toLowerCase();a.greet=CAT.greet[g]?g:'other'}
  if(role==='Sign-off'){let f=s.split('\n')[0].toLowerCase().replace(/[^a-z ]/g,'').trim();a.sign=CAT.sign[f]?f:'other'}
  return {role,a,w:words(s).length,text:s}
 })
 const last=parts[parts.length-1]
 if(parts.length>1&&last&&['Body','Closing'].includes(last.role)&&last.w<=3&&/^[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,2}$/.test(last.text.trim()))last.role='Signature'
 const prose=parts.filter(p=>!['Greeting','Sign-off','List','Signature'].includes(p.role)).map(p=>p.text).join('\n')
 const sents=prose.split(/[.!?]+(?:\s|$)|\n/).map(s=>words(s).length).filter(Boolean)
 const n=words(prose).length||1,per=re=>100*(prose.match(re)||[]).length/n
 const voice=[per(/\b\w+['’](?:s|re|ve|d|m|ll|t)\b/gi),per(/[?!]/g),n/(sents.length||1),per(/\b(?:please|thank|thanks|kindly|appreciate|would|could)\b/gi),parts.filter(p=>!['Greeting','Sign-off','Signature'].includes(p.role)).length,words(text).length]
 const has={}
 parts.forEach((p,i)=>{if(p.role!=='Body'&&!(p.role in has))has[p.role]=i})
 return {parts,voice,has}
}
const parseFn=parse
const W=s=>s.match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g)||[]
const lw=s=>W(s).map(x=>x.toLowerCase())
const sum=a=>a.reduce((x,y)=>x+y,0),mean=a=>a.length?sum(a)/a.length:0
const sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))

// ---------- information theory & distances ----------
const smooth=(c,eps=.5)=>{const n=sum(c)+eps*c.length;return c.map(x=>(x+eps)/n)}
const KL=(p,q)=>sum(p.map((x,i)=>x>0?x*Math.log2(x/q[i]):0))
const JS=(p,q)=>{const m=p.map((x,i)=>(x+q[i])/2);return Math.max(0,.5*KL(p,m)+.5*KL(q,m))}
const ecdf=(a,x)=>a.filter(v=>v<=x).length/(a.length||1)
function wasserstein(a,b,lo,hi,steps=400){let t=0;const h=(hi-lo)/steps;for(let i=0;i<steps;i++){const x=lo+(i+.5)*h;t+=Math.abs(ecdf(a,x)-ecdf(b,x))*h}return t}
function ks(a,b){const xs=[...a,...b].sort((x,y)=>x-y);let d=0;for(const x of xs)d=Math.max(d,Math.abs(ecdf(a,x)-ecdf(b,x)));return d}
function kde(a,xs){if(!a.length)return xs.map(()=>0);const h=Math.max(1.5,1.06*(sd(a)||3)*a.length**-.2);return xs.map(x=>mean(a.map(v=>Math.exp(-.5*((x-v)/h)**2)))/(h*2.5066))}
function dtw(a,b){const n=a.length,m=b.length,D=Array.from({length:n+1},()=>Array(m+1).fill(Infinity));D[0][0]=0
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.abs(a[i-1]-b[j-1])+Math.min(D[i-1][j],D[i][j-1],D[i-1][j-1]);return D[n][m]/(n+m)}
const cos=(u,v)=>{let d=0,a=0,b=0;for(const k in u){a+=u[k]**2;if(v[k])d+=u[k]*v[k]}for(const k in v)b+=v[k]**2;return a&&b?d/Math.sqrt(a*b):0}
// LZ77 compressed size in bits (greedy longest match, 3-gram hash chains): a compressor with no library,
// used for normalised compression distance. Literal = 9 bits, back-reference = 1 + 12 + 8 bits.
function lz77(s){const n=s.length,H=new Map();let i=0,bits=0
 const key=k=>s.charCodeAt(k)*65599*65599+s.charCodeAt(k+1)*65599+s.charCodeAt(k+2)
 const add=k=>{if(k+2<n){const h=key(k);let a=H.get(h);if(!a)H.set(h,a=[]);a.push(k)}}
 while(i<n){let best=0,cand=i+2<n?H.get(key(i)):null
  if(cand)for(let c=cand.length-1,t=0;c>=0&&t<64;c--,t++){const j=cand[c];if(i-j>4096)break;let l=0;while(i+l<n&&s[j+l]===s[i+l]&&l<255)l++;if(l>best)best=l}
  if(best>=3){bits+=21;for(let k=0;k<best;k++)add(i+k);i+=best}else{bits+=9;add(i);i++}}
 return bits}
// word-level Levenshtein with backtrace (for the diff view)
function editOps(a,b){const n=a.length,m=b.length,D=Array.from({length:n+1},(_,i)=>{const r=new Uint32Array(m+1);r[0]=i;return r});for(let j=0;j<=m;j++)D[0][j]=j
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+(a[i-1]===b[j-1]?0:1))
 const ops=[];let i=n,j=m;while(i||j){if(i&&j&&a[i-1]===b[j-1]&&D[i][j]===D[i-1][j-1]){ops.push(['=',a[--i]]);j--}else if(i&&j&&D[i][j]===D[i-1][j-1]+1){ops.push(['~',a[--i],b[--j]])}else if(i&&D[i][j]===D[i-1][j]+1)ops.push(['-',a[--i]]);else ops.push(['+',b[--j]])}
 return {dist:D[n][m],ops:ops.reverse()}}

// ---------- lexicons ----------
const FW='the a an and or but if of to in on at by for with from as is are was were be been it this that these those i you we they me us them my your our their not no so do did have has had will would can could should may might must just very also then than there here what which who when where how all any some more most other such only same too about into over after before again once please'.split(' ')
const LEX={
 formal:/\b(would|please|regards|kindly|therefore|however|regarding|discuss(?:ed)?|appointment|following|further|consider|recommend|sincerely|assist|ensure|outline)\b/gi,
 informal:/\b(hey|hi|thanks|gonna|wanna|yeah|ok|okay|cool|stuff|just|bit|lots|awesome|quick)\b|!|\b\w+['’](?:s|re|ve|d|m|ll|t)\b/gi,
 warm:/\b(lovely|glad|happy|hope|care|thank(?:s| you)?|appreciate|wonderful|pleased|great|enjoy(?:ed)?|kind|welcome|delighted|warm)\b/gi,
 hedge:/\b(might|may|perhaps|could|possibly|seem|suggest|try|maybe|likely|probably|somewhat|consider)\b/gi,
 certain:/\b(will|must|definitely|clearly|certainly|need|always|never|sure|absolutely|ensure)\b/gi,
 intens:/\b(really|very|so|absolutely|totally|super|amazing|honestly)\b/gi,
 caps:/\b(?!I\b|OK\b)[A-Z]{2,}\b/g,
 polite:/\b(please|thank|thanks|would you|could you|kindly|appreciate|sorry)\b/gi,
 pos:/\b(good|great|lovely|glad|happy|hope|better|improv\w*|reassur\w*|well|best|pleased|helpful|thank\w*|enjoy\w*|progress\w*|comfortable|forward)\b/gi,
 neg:/\b(difficult\w*|pain|problem\w*|concern\w*|worr\w*|bad|worse|harm|aggravat\w*|discomfort|issue\w*|slow|sorry|unfortunately|trouble)\b/gi
}
const rate=(t,re,n)=>100*(t.match(re)||[]).length/Math.max(1,n)
const IMP=/^(please |avoid|keep|try|maintain|call|send|let|make|take|drink|eat|use|book|aim|stop|start|cut|reduce|limit|note|jot|give|drop|feel free)/i
const sig=x=>1/(1+Math.exp(-x))
const TONE=['Formality','Warmth','Confidence','Directness','Energy','Politeness']
const PUNCT={',':/,/g,'.':/\./g,'!':/!/g,'?':/\?/g,':':/:/g,';':/;/g,'—':/[—–]|\s-\s/g,'( )':/\(/g,'“ ”':/["“”]/g,'’':/\b['’]\b/g,'• list':/^\s*(?:[-*•]|\d+[.)])\s/gm,'CAPS':/\b(?!I\b|OK\b)[A-Z]{2,}\b/g,'emoji':/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu}
const FWSET=new Set(FW)

function syll(w){w=w.toLowerCase().replace(/e$/,'');const m=w.match(/[aeiouy]+/g);return Math.max(1,m?m.length:1)}
function grams(s){const t=' '+s.toLowerCase().replace(/[^a-z ]/g,'').replace(/\s+/g,' ')+' ',g={};for(let i=0;i<t.length-2;i++){const k=t.slice(i,i+3);g[k]=(g[k]||0)+1}return g}
// content-free skeleton: function words kept, every other word becomes a length class, layout kept
function skeleton(text){return text.replace(/\r/g,'').replace(/[ \t]+/g,' ').replace(/[A-Za-z]+(?:['’][A-Za-z]+)*|\d+/g,w=>{
 if(/^\d/.test(w))return '#';const l=w.toLowerCase();if(FWSET.has(l))return w[0]===w[0].toUpperCase()&&w[0]!==w[0].toLowerCase()?l[0].toUpperCase()+l.slice(1):l
 const c=w.length<=4?'s':w.length<=7?'m':'l';return /^[A-Z]{2,}$/.test(w)?c.toUpperCase()+c.toUpperCase():/^[A-Z]/.test(w)?c.toUpperCase():c})}
// layout DNA: one symbol per line or sentence (G greeting, N name line, / blank, • bullet, a–d sentence length, : ? ! endings)
function dna(t){const out=[];let blank=false
 for(const l of t.replace(/\r/g,'').trim().split('\n')){const s=l.trim();if(!s){if(!blank)out.push('/');blank=true;continue}blank=false
  if(/^([-*•]|\d+[.)])\s/.test(s)){out.push('•');continue}
  const n=W(s).length
  if(n<=4&&/[,!]$/.test(s)){out.push('G');continue}
  if(n<=4&&!/[.?:]$/.test(s)){out.push('N');continue}
  for(const x of s.split(/(?<=[.!?:])\s+/)){const k=W(x).length;out.push((k<8?'a':k<16?'b':k<26?'c':'d')+(x.endsWith(':')?':':x.endsWith('?')?'?':x.endsWith('!')?'!':''))}}
 return out}
const isLen=c=>'abcd'.includes(c[0])
const dsub=(x,y)=>x===y?0:(x[0]===y[0]||isLen(x)&&isLen(y))?.5:1
function dnaSim(a,b){const D=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)D[0][j]=j
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)D[i][j]=Math.min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+dsub(a[i-1],b[j-1]))
 return {sim:1-D[a.length][b.length]/Math.max(1,a.length,b.length),cost:D[a.length][b.length]}}
const tokens=s=>s.match(/[A-Za-z]+(?:['’][A-Za-z]+)*|\d+|[^\sA-Za-z\d]|\n/g)||[]

function analyse(text){
 const lines=text.replace(/\r/g,'').split('\n')
 const sents=lines.flatMap(l=>l.trim()?l.split(/(?<=[.!?])\s+/):[]).map(s=>s.trim()).filter(s=>W(s).length)
 const paras=text.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean)
 const words=W(text),n=words.length,L=lw(text)
 const fwc=FW.map(f=>L.filter(x=>x===f).length)
 const pc=Object.values(PUNCT).map(re=>(text.match(re)||[]).length)
 const imper=sents.filter(s=>IMP.test(s.replace(/^\s*(?:[-*•]|\d+[.)])\s*/,''))).length/Math.max(1,sents.length)
 const toneIn={formal:rate(text,LEX.formal,n),informal:rate(text,LEX.informal,n),warm:rate(text,LEX.warm,n),certain:rate(text,LEX.certain,n),hedge:rate(text,LEX.hedge,n),imper:100*imper,you:rate(text,/\byou\b/gi,n),bang:rate(text,/!/g,n),intens:rate(text,LEX.intens,n),caps:rate(text,LEX.caps,n),polite:rate(text,LEX.polite,n)}
 const tone=[sig((toneIn.formal-toneIn.informal)/2.5),1-Math.exp(-toneIn.warm/2.5),sig((toneIn.certain-toneIn.hedge)/1.5),
  1-Math.exp(-2.5*imper-toneIn.you/12),1-Math.exp(-(toneIn.bang+toneIn.intens+toneIn.caps)/2),1-Math.exp(-toneIn.polite/2)]
 const arc=sents.map(s=>{const k=W(s).length;return ((s.match(LEX.pos)||[]).length-(s.match(LEX.neg)||[]).length)/Math.sqrt(k)})
 const roles=parseFn&&text.trim()?parseFn(text).parts.map(p=>p.role):[]
 const syl=sum(words.map(syll)),flesch=n&&sents.length?206.835-1.015*(n/sents.length)-84.6*(syl/n):0
 const content=new Set(L.filter(x=>x.length>3&&!FWSET.has(x)))
 const sk=skeleton(text.trim()),dn=dna(text)
 return {toneIn,text,sents,paras,n,sl:sents.map(s=>W(s).length),pw:paras.map(p=>W(p).length),wl:words.map(w=>w.length),fwc,pkeys:Object.keys(PUNCT),pc,tone,arc,roles,flesch,grams:sents.map(grams),content,sk,dn,tok:tokens(text)}
}

// ---------- structure alignment ----------
const NEAR=[['Purpose','Recap'],['Invitation','Closing'],['Acknowledgement','Purpose'],['Next step','Invitation'],['Action lead','List']]
const subc=(a,b)=>a===b?0:NEAR.some(([x,y])=>(x===a&&y===b)||(x===b&&y===a))?.5:1
function align(a,b){const n=a.length,m=b.length,D=Array.from({length:n+1},(_,i)=>Array.from({length:m+1},(_,j)=>i+j))
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++)D[i][j]=Math.min(D[i-1][j]+1,D[i][j-1]+1,D[i-1][j-1]+subc(a[i-1],b[j-1]))
 let i=n,j=m,path=[];while(i||j){if(i&&j&&D[i][j]===D[i-1][j-1]+subc(a[i-1],b[j-1]))path.push([--i,--j]);else if(i&&D[i][j]===D[i-1][j]+1)path.push([--i,-1]);else path.push([-1,--j])}
 return {path:path.reverse(),cost:D[n][m],sim:1-D[n][m]/Math.max(1,n,m)}}

// ---------- measures (raw similarity in [0,1]) ----------
function measures(a,b,C){
 const R={}
 // structure: alignment + presence (Jaccard) + order (Kendall tau)
 const al=align(a.roles,b.roles)
 const setA=new Set(a.roles.filter(x=>x!=='Body')),setB=new Set(b.roles.filter(x=>x!=='Body')),shared=[...setA].filter(x=>setB.has(x)),un=new Set([...setA,...setB])
 const jac=un.size?shared.length/un.size:1,posA=shared.map(x=>a.roles.indexOf(x)),posB=shared.map(x=>b.roles.indexOf(x))
 let con=0,dis=0;for(let i=0;i<shared.length;i++)for(let j=i+1;j<shared.length;j++){const z=Math.sign(posA[i]-posA[j])*Math.sign(posB[i]-posB[j]);if(z>0)con++;else if(z<0)dis++}
 const tau=con+dis?(con-dis)/(con+dis):(shared.length?1:0)
 R.structure={sim:.5*al.sim+.25*jac+.25*jac*(tau+1)/2,al,jac,tau,con,dis,shared,posA,posB,uni:un.size}
 // length & rhythm
 const hi=Math.max(40,...a.sl,...b.sl)+4,xs=Array.from({length:61},(_,i)=>hi*i/60)
 const bins=v=>{const c=Array(12).fill(0);v.forEach(x=>c[Math.min(11,Math.floor(x/4))]++);return c}
 const js=JS(smooth(bins(a.sl)),smooth(bins(b.sl))),emd=wasserstein(a.sl,b.sl,0,hi)
 const lenRatio=Math.min(a.n,b.n)/Math.max(a.n,b.n,1),paraRatio=Math.min(a.paras.length,b.paras.length)/Math.max(a.paras.length,b.paras.length,1)
 R.length={sim:.4*(1-Math.sqrt(js))+.2*Math.exp(-emd/8)+.25*lenRatio+.15*paraRatio,js,emd,xs,da:kde(a.sl,xs),db:kde(b.sl,xs),lenRatio,paraRatio}
 // tone
 const td=mean(a.tone.map((x,i)=>Math.abs(x-b.tone[i])))
 const rs=v=>Array.from({length:20},(_,i)=>{if(!v.length)return 0;const x=i/19*(v.length-1),j=Math.floor(x),f=x-j;return v[j]*(1-f)+(v[Math.min(v.length-1,j+1)]||0)*f})
 const ma=v=>v.map((_,i)=>mean(v.slice(Math.max(0,i-2),i+3)))
 const arA=ma(rs(a.arc)),arB=ma(rs(b.arc)),d=dtw(arA,arB)
 R.tone={sim:.75*(1-td)+.25*Math.exp(-d*2),td,dtw:d,arA,arB}
 // punctuation: mix (JS distance) + rate (weighted log ratio)
 const per=(c,t)=>c.map(x=>1000*x/Math.max(1,t.length))
 const pjs=JS(smooth(a.pc),smooth(b.pc)),ra=per(a.pc,a.text),rb=per(b.pc,b.text),tw=sum(ra)+sum(rb)||1
 const lr=sum(ra.map((x,i)=>(x+rb[i])/tw*Math.abs(Math.log((x+1)/(rb[i]+1)))))
 R.punct={sim:.5*(1-Math.sqrt(pjs))+.5*Math.exp(-lr),js:pjs,lr,ra,rb}
 // function words: JS distance + Burrows' Delta against a corpus baseline
 const fa=smooth(a.fwc),fb=smooth(b.fwc),fjs=JS(fa,fb)
 const rel=(c,n)=>c.map(x=>x/Math.max(1,n)),za=rel(a.fwc,a.n).map((x,i)=>(x-C.fwMu[i])/C.fwSd[i]),zb=rel(b.fwc,b.n).map((x,i)=>(x-C.fwMu[i])/C.fwSd[i])
 const delta=mean(za.map((x,i)=>Math.abs(x-zb[i])))
 R.fw={sim:.5*(1-Math.sqrt(fjs))+.5*Math.exp(-delta/C.deltaScale),js:fjs,delta,klab:KL(fa,fb),klba:KL(fb,fa),fa:a.fwc.map(x=>1000*x/Math.max(1,a.n)),fb:b.fwc.map(x=>1000*x/Math.max(1,b.n))}
 // word length
 const D=ks(a.wl,b.wl),we=wasserstein(a.wl,b.wl,1,16);R.wlen={sim:1-D,ks:D,emd:we}
 // readability
 const fd=Math.abs(a.flesch-b.flesch);R.read={sim:Math.exp(-fd/25),fd}
 // phrasing: BERTScore-style greedy soft alignment over character-trigram sentence vectors
 const M=a.grams.map(g=>b.grams.map(h=>cos(g,h)))
 const Rc=M.length&&M[0].length?mean(M.map(r=>Math.max(...r))):0,Pc=M.length&&M[0].length?mean(b.grams.map((_,j)=>Math.max(...M.map(r=>r[j])))):0,F=Rc+Pc?2*Rc*Pc/(Rc+Pc):0
 R.phrase={sim:F,M,P:Pc,Rc}
 // shape: normalised compression distance between content-free skeletons
 const cx=lz77(a.sk),cy=lz77(b.sk),cj=Math.min(lz77(a.sk+'\n\n'+b.sk),lz77(b.sk+'\n\n'+a.sk))
 const ncd=Math.max(cx,cy)?clamp((cj-Math.min(cx,cy))/Math.max(cx,cy)):1
 const ds=dnaSim(a.dn,b.dn)
 R.shape={sim:.6*ds.sim+.4*(1-ncd),ncd,cx,cy,cxy:cj,dna:ds.sim,dnaCost:ds.cost}
 // edits: word-level Levenshtein over tokens
 const eo=editOps(a.tok,b.tok),ed=eo.dist/Math.max(1,a.tok.length,b.tok.length)
 R.edit={sim:1-ed,dist:eo.dist,ops:eo.ops,na:a.tok.length,nb:b.tok.length}
 // content overlap (reported, not scored)
 const inter=[...a.content].filter(x=>b.content.has(x)).length,uni=new Set([...a.content,...b.content]).size
 R.content={sim:uni?inter/uni:0,inter,uni}
 return R
}

// ---------- calibration & aggregate ----------
const IDS=['structure','length','tone','punct','fw','wlen','read','phrase','shape','edit']
// chance correction: 0 = as alike as two random emails by different people, 1 = identical
const adj=(s,z)=>clamp((s-z)/(1-z))
function compare(ta,tb,C){
 const a=analyse(ta),b=analyse(tb)
 if(!a.n||!b.n)return {a,b,R:null,total:null}
 const R=measures(a,b,C)
 for(const k of IDS)R[k].adj=adj(R[k].sim,C.null[k])
 const wsum=sum(IDS.map(k=>C.w[k]))
 const lin=sum(IDS.map(k=>C.w[k]*R[k].adj))/wsum
 const identical=ta.trim()===tb.trim()
 const raw=100*(1-(1-lin)**(C.k||1))
 const total=identical?100:Math.min(99,Math.floor(raw))
 return {a,b,R,raw,total,identical}
}
const api={parse,analyse,measures,compare,IDS,FW,TONE,PUNCT,KL,JS,ecdf,smooth,skeleton,lz77,adj}
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ESS=api
})(this)

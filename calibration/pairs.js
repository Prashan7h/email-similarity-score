// compute raw measure similarities for same/different-writer pairs
const E=require('../src/ess.js'),fs=require('fs')
const {enron,doctor}=JSON.parse(fs.readFileSync(__dirname+'/corpus.json'))
// corpus baseline for Burrows' Delta: function-word relative frequencies over Enron
const rel=enron.map(r=>{const a=E.analyse(r.text);return a.fwc.map(x=>x/Math.max(1,a.n))})
const fwMu=E.FW.map((_,i)=>rel.reduce((s,v)=>s+v[i],0)/rel.length)
const fwSd=E.FW.map((_,i)=>Math.max(1e-4,Math.sqrt(rel.reduce((s,v)=>s+(v[i]-fwMu[i])**2,0)/rel.length)))
const C0={fwMu,fwSd,deltaScale:1,null:Object.fromEntries(E.IDS.map(k=>[k,0])),w:Object.fromEntries(E.IDS.map(k=>[k,1]))}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const pick=a=>a[Math.floor(rnd()*a.length)]
function pairs(rows,n,tag){const by={};rows.forEach(r=>(by[r.w]=by[r.w]||[]).push(r.text));const ws=Object.keys(by),out=[]
 for(let i=0;i<n;i++){const w=pick(ws),g=by[w];let x=pick(g),y=pick(g);while(y===x)y=pick(g);out.push({set:tag,same:1,a:x,b:y})
  let w2=pick(ws);while(w2===w)w2=pick(ws);out.push({set:tag,same:0,a:pick(g),b:pick(by[w2])})}return out}
const P=[...pairs(enron,700,'enron'),...pairs(doctor,300,'doctor')]
const res=P.map(p=>{const a=E.analyse(p.a),b=E.analyse(p.b),R=E.measures(a,b,C0);const o={set:p.set,same:p.same};for(const k of [...E.IDS,'content'])o[k]=R[k].sim;o.delta=R.fw.delta;return o})
fs.writeFileSync(__dirname+'/raw_pairs.json',JSON.stringify(res));fs.writeFileSync(__dirname+'/fwbase.json',JSON.stringify({fwMu,fwSd}))
console.log(res.length)

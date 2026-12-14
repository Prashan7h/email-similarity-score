const E=require('../src/ess.js'),cases=require('./cases.js'),fs=require('fs')
const C=JSON.parse(fs.readFileSync((process.argv[2]||__dirname+'/../params.json')))
const out={};let pass=0
for(const [n,a,b,lo,hi] of cases){const r=E.compare(a,b,C),t=r.total,ok=t>=lo&&t<=hi;pass+=ok;out[n]=t
 console.log(`${ok?'✓':'✗'} ${String(t).padStart(3)}  [${lo}-${hi}]  ${n.padEnd(32)} ${r.R?E.IDS.map(k=>k.slice(0,4)+'='+Math.round(100*r.R[k].adj)).join(' '):''}`)}
let op=0;for(const [x,y] of cases.order){const ok=out[x]>out[y];op+=ok;if(!ok)console.log('order ✗',x,'>',y)}
console.log(`${pass}/${cases.length} ranges, ${op}/${cases.order.length} orderings`)

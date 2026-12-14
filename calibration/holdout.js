// held-out perturbation suite: same edits applied to other doctors' emails (not used in fitting)
const E=require('../src/ess.js'),fs=require('fs'),{doctor}=JSON.parse(fs.readFileSync(__dirname+'/corpus.json'))
const C=JSON.parse(fs.readFileSync((process.argv[2]||__dirname+'/../params.json')))
const by={};doctor.forEach(r=>(by[r.w]=by[r.w]||[]).push(r.text))
const P={
 'One typo':[t=>t.replace(/(\w)(\w)(\w+)\./,'$2$1$3.'),96,99],
 'Name changed':[t=>t.replace(/^(\w+) (\w+),/,'$1 Alexandra,'),94,99],
 'Same doctor, other patient':[null,75,96],
 'Section dropped':[t=>{const p=t.split('\n\n');p.splice(2,1);return p.join('\n\n')},65,92],
 'Two sections swapped':[t=>{const p=t.split('\n\n');[p[1],p[3]]=[p[3],p[1]];return p.join('\n\n')},65,94],
 'Paragraphs merged':[t=>t.replace(/\n+/g,' '),30,72],
 'Other doctor':[null,15,65],
}
const res={};let pass=0,tot=0
for(const [d,g] of Object.entries(by)){const x=g[0]
 for(const [n,[f,lo,hi]] of Object.entries(P)){let y
  if(n==='Same doctor, other patient')y=g[1];else if(n==='Other doctor'){const o=Object.keys(by).find(k=>k!==d);y=by[o][1]}else y=f(x)
  const t=E.compare(x,y,C).total;(res[n]=res[n]||[]).push(t);const ok=t>=lo&&t<=hi;pass+=ok;tot++}}
for(const [n,v] of Object.entries(res))console.log(n.padEnd(28),'['+P[n][1]+'-'+P[n][2]+']',v.join(' '))
console.log(`held-out: ${pass}/${tot} in range`);fs.writeFileSync(__dirname+'/../results/holdout.json',JSON.stringify({pass,tot,res}))

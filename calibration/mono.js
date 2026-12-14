const E=require('../src/ess.js'),{TEXT}=require('./cases.js'),fs=require('fs'),C=JSON.parse(fs.readFileSync(__dirname+'/../params.json'))
const J=TEXT.JAMES;let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
const fill='ocean marble quickly yellow seven garden laptop violin purple distant'.split(' ')
const out={words:[],paras:[]}
for(const f of [0,.02,.05,.1,.2,.3,.5,.7,1]){let s=[];for(let r=0;r<5;r++){const t=J.replace(/[A-Za-z]+/g,w=>rnd()<f?fill[Math.floor(rnd()*fill.length)]:w);s.push(E.compare(J,t,C).total)}out.words.push([f,s.reduce((a,b)=>a+b)/5])}
const P=J.split('\n\n');for(let k=0;k<P.length;k++)out.paras.push([k,E.compare(J,P.slice(0,P.length-k).join('\n\n'),C).total])
console.log('replace fraction of words → mean ESS:',out.words.map(([f,s])=>f+':'+s.toFixed(0)).join('  '))
console.log('drop last k paragraphs → ESS:',out.paras.map(([k,s])=>k+':'+s).join('  '))
const mono=a=>a.every((x,i)=>!i||x[1]<=a[i-1][1]);console.log('monotone:',mono(out.words),mono(out.paras))
fs.writeFileSync(__dirname+'/../results/mono.json',JSON.stringify(out))

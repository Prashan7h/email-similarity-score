const E=require('../src/ess.js'),cases=require('./cases.js'),fs=require('fs'),C=JSON.parse(fs.readFileSync(__dirname+'/../params.json'))
const cs=cases.map(([n,a,b,lo,hi])=>({n,lo,hi,t:E.compare(a,b,C).total}))
const H=JSON.parse(fs.readFileSync(__dirname+'/../results/holdout.json')),M=JSON.parse(fs.readFileSync(__dirname+'/../results/mono.json'))
fs.writeFileSync(__dirname+'/../results/valid.json',JSON.stringify({cases:cs,pass:cs.filter(c=>c.t>=c.lo&&c.t<=c.hi).length,auc:C.auc,hold:`${H.pass}/${H.tot}`,mono:M,levels:C.levels}))

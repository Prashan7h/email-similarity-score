// raw (uncalibrated) measure similarities for the hand-built test cases, used by fit.py
const E=require('../src/ess.js'),cases=require('./cases.js'),fs=require('fs'),C=JSON.parse(fs.readFileSync(__dirname+'/fwbase.json'))
const C0={...C,deltaScale:1}
const out=cases.map(([n,a,b,lo,hi])=>{const x=E.analyse(a),y=E.analyse(b),o={n,lo,hi,ident:+(a.trim()===b.trim())};if(x.n&&y.n){const R=E.measures(x,y,C0);for(const k of E.IDS)o[k]=R[k].sim}else for(const k of E.IDS)o[k]=0;return o})
fs.writeFileSync(__dirname+'/raw_cases.json',JSON.stringify(out));console.log(out.length,'cases')

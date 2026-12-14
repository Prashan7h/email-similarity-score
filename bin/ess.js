#!/usr/bin/env node
// Usage: ess a.txt b.txt [--json]
const fs=require('fs'),path=require('path'),ESS=require('../src/ess.js')
const C=require('../params.json')
const args=process.argv.slice(2),json=args.includes('--json'),files=args.filter(a=>a!=='--json')
if(files.length!==2){console.error('usage: ess <emailA.txt> <emailB.txt> [--json]');process.exit(2)}
const [a,b]=files.map(f=>fs.readFileSync(f,'utf8'))
const r=ESS.compare(a,b,C)
if(!r.R){console.error('one of the emails has no words');process.exit(1)}
const out={ess:r.total,identical:r.identical,measures:Object.fromEntries(ESS.IDS.map(k=>[k,{raw:+r.R[k].sim.toFixed(3),adjusted:+r.R[k].adj.toFixed(3),weight:+C.w[k].toFixed(3)}]))}
if(json){console.log(JSON.stringify(out,null,2));process.exit(0)}
console.log(`ESS ${r.total}/100${r.identical?' (identical)':''}\n`)
for(const k of ESS.IDS){const m=out.measures[k];console.log(`${k.padEnd(10)} ${'█'.repeat(Math.round(m.adjusted*20)).padEnd(20,'·')} ${String(Math.round(100*m.adjusted)).padStart(3)}   weight ${(100*m.weight).toFixed(0)}%`)}

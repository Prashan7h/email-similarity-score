// Inline the scorer, fitted parameters and validation results into one self-contained demo page.
const fs=require('fs'),p=require('path'),root=p.join(__dirname,'..')
const P=JSON.parse(fs.readFileSync(p.join(root,'params.json')))
const cal={fwMu:P.fwMu.map(x=>+x.toFixed(6)),fwSd:P.fwSd.map(x=>+x.toFixed(6)),deltaScale:P.deltaScale,k:P.k,null:P.null,w:P.w}
const html=fs.readFileSync(p.join(root,'demo/page.html'),'utf8')
 .replace('/*LEARN*/',()=>fs.readFileSync(p.join(root,'src/ess.js'),'utf8'))
 .replace('/*CALIB*/null',()=>JSON.stringify(cal))
 .replace('/*VALID*/null',()=>fs.readFileSync(p.join(root,'results/valid.json'),'utf8'))
fs.writeFileSync(p.join(root,'demo/index.html'),html);console.log('demo/index.html',html.length,'bytes')

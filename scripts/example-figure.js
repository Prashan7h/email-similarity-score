// Per-measure breakdown for the README's worked example (black-and-white SVG).
const fs=require('fs'),E=require('../src/ess.js'),C=require('../params.json'),T=require('../test/texts.js')
const NAME={structure:'Structure',shape:'Shape',edit:'Edits',punct:'Punctuation & casing',phrase:'Phrasing',length:'Length & rhythm',tone:'Tone',fw:'Function words',wlen:'Word length',read:'Readability'}
const order=Object.keys(NAME)
const pairs=[['Similar: same template, other patient',T.SARAH,'#000'],['Dissimilar: same advice, different style',T.DEAR,'#9a9a9a']]
const res=pairs.map(([n,b,c])=>({n,c,r:E.compare(T.JAMES,b,C)}))
const L=160,W=340,top=52,rh=30,bh=10,H=top+rh*order.length+40,X=v=>L+v*W
const esc=s=>s.replace(/&/g,'&amp;')
let g=''
for(const v of [0,.25,.5,.75,1])g+=`<line x1="${X(v)}" y1="${top-6}" x2="${X(v)}" y2="${top+rh*order.length}" stroke="#e2e2e2"/><text x="${X(v)}" y="${top+rh*order.length+16}" text-anchor="middle" font-size="11">${v*100}</text>`
res.forEach((p,j)=>{g+=`<rect x="${L}" y="${6+j*17}" width="12" height="10" fill="${p.c}"/><text x="${L+18}" y="${15+j*17}" font-size="11.5">${p.n} — ESS ${p.r.total}</text>`})
order.forEach((k,i)=>{const y=top+i*rh;g+=`<text x="${L-8}" y="${y+bh+5}" text-anchor="end" font-size="11.5">${esc(NAME[k])}</text><text x="${L-8}" y="${y+bh+18}" text-anchor="end" font-size="10" fill="#777">weight ${Math.round(100*C.w[k])}%</text>`
 res.forEach((p,j)=>{const v=p.r.R[k].adj,yy=y+j*(bh+2)+2;g+=`<rect x="${L}" y="${yy}" width="${Math.max(1,v*W).toFixed(1)}" height="${bh}" fill="${p.c}"/><text x="${X(v)+4}" y="${yy+9}" font-size="10">${Math.round(100*v)}</text>`})})
g+=`<text x="${L+W/2}" y="${H-6}" text-anchor="middle" font-size="11.5">Score per measure after chance correction (0 = strangers, 100 = identical)</text>`
fs.writeFileSync(__dirname+'/../paper/figs/fig8_example.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L+W+40} ${H}" width="${L+W+40}" height="${H}" font-family="Times New Roman, Times, serif" font-size="12"><rect width="100%" height="100%" fill="#fff"/>${g}</svg>`)
console.log(res.map(p=>p.n+' '+p.r.total).join(' | '))

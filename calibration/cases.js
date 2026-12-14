// Hand-built test pairs with expected ESS ranges: [name, emailA, emailB, low, high]
const fs=require('fs'),{JAMES,SARAH,DEAR,SHOUT,CASUAL,LEGAL,CODE,LOREM,NEWS,OKAFOR,OTHERDOC}=require('../test/texts.js')
// one public Enron email, used only when the calibration corpus is present locally
const corpus=__dirname+'/corpus.json',enronMid=fs.existsSync(corpus)?JSON.parse(fs.readFileSync(corpus)).enron.find(r=>r.text.length>500&&r.text.length<900).text:null
const paras=JAMES.split('\n\n')
const sw=(arr,i,j)=>{const c=[...arr];[c[i],c[j]]=[c[j],c[i]];return c}
module.exports=[
 ['Exact copy',JAMES,JAMES,100,100],
 ['Copy with trailing spaces',JAMES,JAMES+'\n\n  ',100,100],
 ['One typo',JAMES,JAMES.replace('lovely','lovley'),96,99],
 ['Patient name changed',JAMES,JAMES.replace('Hi James','Hi Thomas'),95,99],
 ['Sign-off word changed',JAMES,JAMES.replace('Best regards','Kind regards'),94,99],
 ['Same template, other patient',JAMES,SARAH,80,95],
 ['Template, no greeting name',JAMES,SHOUT.replace(/[\s\S]*/,'')||SARAH.replace('Hi Sarah,\n\n',''),70,92],
 ['List removed',JAMES,paras.filter((p,i)=>i!==5&&i!==4).join('\n\n'),65,88],
 ['Two sections swapped',JAMES,sw(paras,3,6).join('\n\n'),70,92],
 ['Sections shuffled',JAMES,[paras[0],paras[6],paras[4],paras[5],paras[2],paras[3],paras[1],paras[7],paras[8],paras[9]].join('\n\n'),55,85],
 ['Paragraphs merged into one',JAMES,paras.join(' ').replace(/\n/g,' '),35,70],
 ['First half only',JAMES,paras.slice(0,4).join('\n\n'),35,70],
 ['Whole email twice',JAMES,JAMES+'\n\n'+JAMES,40,80],
 ['ALL CAPS version',JAMES,JAMES.toUpperCase(),30,70],
 ['Shouty cut-down version',SARAH.replace('Hi Sarah,\n\n','\n\n'),SHOUT,25,50],
 ['Same advice, different style',JAMES,DEAR,25,55],
 ['Another doctor template',JAMES,OTHERDOC,30,65],
 ['Two other doctors',OKAFOR,OTHERDOC,25,65],
 ['Casual text message',JAMES,CASUAL,0,20],
 ['Enron business email',JAMES,enronMid,0,15],
 ['Marketing email',JAMES,NEWS,0,10],
 ['Legal clause',JAMES,LEGAL,0,10],
 ['Lorem ipsum',JAMES,LOREM,0,8],
 ['Code snippet',JAMES,CODE,0,5],
 ['One word',JAMES,'Thanks',0,5],
].filter(c=>c[2]!==null)
// orderings the score must respect (a > b)
module.exports.order=[['Exact copy','One typo'],['One typo','Same template, other patient'],['Same template, other patient','Two sections swapped'],['Two sections swapped','Sections shuffled'],['Same template, other patient','List removed'],['Sections shuffled','Same advice, different style'],['Same advice, different style','Casual text message']]
module.exports.TEXT={JAMES,SARAH,DEAR,SHOUT,CASUAL}

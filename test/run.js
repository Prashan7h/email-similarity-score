// Property tests for ESS. Run: npm test
const assert=require('assert'),ESS=require('../src/ess.js'),C=require('../params.json'),TEXT=require('./texts.js')
let n=0;const t=(name,f)=>{f();n++;console.log('✓',name)}
const s=(a,b)=>ESS.compare(a,b,C).total
t('identical text scores exactly 100',()=>assert.strictEqual(s(TEXT.JAMES,TEXT.JAMES),100))
t('whitespace at the ends is ignored',()=>assert.strictEqual(s(TEXT.JAMES,'  '+TEXT.JAMES+'\n\n'),100))
t('any real change scores below 100',()=>assert(s(TEXT.JAMES,TEXT.JAMES.replace('lovely','lovley'))<100))
t('symmetric to within one point',()=>assert(Math.abs(s(TEXT.JAMES,TEXT.SARAH)-s(TEXT.SARAH,TEXT.JAMES))<=1))
t('same template beats a different style',()=>assert(s(TEXT.JAMES,TEXT.SARAH)>s(TEXT.JAMES,TEXT.DEAR)))
t('unrelated text scores under 10',()=>assert(s(TEXT.JAMES,TEXT.CASUAL)<10))
t('empty input gives no score',()=>assert.strictEqual(ESS.compare('',TEXT.JAMES,C).total,null))
t('scores fall as more words are replaced',()=>{let prev=101;for(const f of [0,.1,.3,.6,1]){let k=0;const x=TEXT.JAMES.replace(/[a-z]+/g,w=>(k++%10)<f*10?'zebra':w);const v=s(TEXT.JAMES,x);assert(v<=prev,`${f}: ${v} > ${prev}`);prev=v}})
t('scores fall as paragraphs are dropped',()=>{const P=TEXT.JAMES.split('\n\n');let prev=101;for(let k=0;k<P.length-1;k++){const v=s(TEXT.JAMES,P.slice(0,P.length-k).join('\n\n'));assert(v<=prev);prev=v}})
console.log(`\n${n} tests passed`)

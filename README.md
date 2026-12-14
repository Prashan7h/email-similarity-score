# Email Similarity Score (ESS)

A calibrated 0–100 score for how alike two emails are in **style** rather than topic. It combines ten classical, interpretable measures. No model, no server, no dependencies: it runs in a browser.

**[Paper (PDF)](paper/ess-paper.pdf)** · [Paper (HTML)](paper/index.html) · [Interactive demo](demo/index.html) · by Prashanth Shankar

<p align="center"><img src="paper/figs/fig4_levels.svg" width="620" alt="Held-out ESS by pair type"></p>
<p align="center"><sub>Held-out pairs. Each dot is one pair of emails; the box is the interquartile range and the bar the median.<br>Two emails from the same doctor score a median of 69; two Enron strangers score 7.</sub></p>

## What the score means

| Score | Meaning |
|---|---|
| **100** | Identical text (exact copy). Nothing else reaches 100. |
| 95–99 | Tiny edits: a typo, a changed name or sign-off |
| ~70–95 | Same template or house style, different content |
| ~25–50 | Same topic, clearly different writer or style |
| ~0–10 | As alike as two random emails by strangers |

## Key results

All results below are on held-out pairs that were not used for fitting.

| Result | Value |
|---|---|
| AUC, same vs. different writer: templated clinical emails | **0.95** |
| AUC, single Enron emails | 0.67 |
| Median ESS: same doctor / different doctors | 69 / 46 |
| Median ESS: same Enron writer / different Enron writers | 14 / 7 |
| Hand-built test cases in their expected range | 23 / 25 |
| Held-out perturbations in range | 46 / 56 |
| Score falls as an email is progressively damaged | yes, both sweeps |

<p align="center"><img src="paper/figs/fig5_roc.svg" width="440" alt="ROC curves"></p>
<p align="center"><sub>ROC of the calibrated score. It separates writers well when they have a house style (doctor corpus) and modestly for single business emails (Enron).</sub></p>

### What each measure contributes

<p align="center"><img src="paper/figs/fig2_auc.svg" width="520" alt="Per-measure AUC"></p>
<p align="center"><sub>How well each raw measure alone tells same-writer pairs from different-writer pairs. ● doctor corpus, ○ Enron. Structure, phrasing, shape and punctuation carry the signal; word length and readability are near chance.</sub></p>

<p align="center"><img src="paper/figs/fig3_weights.svg" width="620" alt="Strangers' baselines and fitted weights"></p>
<p align="center"><sub>Left: how similar two strangers' emails already look on each measure (the baseline subtracted by chance correction). Right: the fitted weights.</sub></p>

### Behaviour under damage and on test cases

<p align="center"><img src="paper/figs/fig6_mono.svg" width="600" alt="Degradation curves"></p>
<p align="center"><sub>Replacing more and more words (left) or removing trailing paragraphs (right) never raises the score.</sub></p>

<p align="center"><img src="paper/figs/fig7_cases.svg" width="560" alt="Hand-built test cases"></p>
<p align="center"><sub>25 hand-built pairs with ranges fixed before fitting. Grey = expected range; ● inside, ○ outside. Only exact copies reach 100.</sub></p>

## How it works

<p align="center"><img src="docs/pipeline.svg" width="680" alt="Pipeline"></p>

Each email is analysed once: words, sentences, paragraphs and tokens. A rule-based parser labels each block with a section role (Greeting, Recap, List, Sign-off, …). Two content-free views are also built: a **layout DNA** string, with one symbol per line or sentence, and a **skeleton** in which every content word is replaced by s, m or l according to its length.

### The ten measures

Each returns a raw similarity $s_m \in [0,1]$. JS is the Jensen–Shannon divergence in bits:

```math
\mathrm{KL}(p\,\|\,q)=\sum_i p_i\log_2\frac{p_i}{q_i},\qquad
\mathrm{JS}(p,q)=\tfrac12\mathrm{KL}(p\,\|\,m)+\tfrac12\mathrm{KL}(q\,\|\,m),\quad m=\tfrac12(p+q)
```

**Structure.** Needleman–Wunsch alignment cost $D$ of the section-role sequences, the Jaccard index $J$ of the role sets, and Kendall's $\tau$ on the order of shared sections:

```math
s_{\text{str}}=\tfrac12\Big(1-\frac{D}{\max(|r^A|,|r^B|)}\Big)+\tfrac14 J+\tfrac14 J\,\frac{\tau+1}{2},\qquad \tau=\frac{n_c-n_d}{n_c+n_d}
```

**Shape.** Edit distance between layout DNA strings, plus the normalised compression distance between skeletons. $C(\cdot)$ is the size under an LZ77 coder:

```math
s_{\text{shape}}=0.6\Big(1-\frac{\mathrm{ED}(d_A,d_B)}{\max(|d_A|,|d_B|)}\Big)+0.4\,(1-\mathrm{NCD}),\qquad
\mathrm{NCD}=\frac{C(k_Ak_B)-\min(C(k_A),C(k_B))}{\max(C(k_A),C(k_B))}
```

**Edits.** Token-level Levenshtein distance:

```math
s_{\text{edit}}=1-\frac{\mathrm{Lev}(t_A,t_B)}{\max(|t_A|,|t_B|)}
```

**Punctuation & casing.** 13 mark types, including ALL-CAPS words and emoji. The mix is compared by JS divergence and the rates per 1,000 characters by a weighted log ratio:

```math
s_{\text{punct}}=\tfrac12\Big(1-\sqrt{\mathrm{JS}(\hat c_A,\hat c_B)}\Big)+\tfrac12 e^{-\Delta},\qquad
\Delta=\sum_i\frac{\rho^A_i+\rho^B_i}{\sum_j(\rho^A_j+\rho^B_j)}\left|\ln\frac{\rho^A_i+1}{\rho^B_i+1}\right|
```

**Phrasing.** BERTScore-style greedy matching of sentences, each a bag of character trigrams, with $M_{ij}=\cos(g^A_i,g^B_j)$:

```math
R=\frac1{n_A}\sum_i\max_j M_{ij},\qquad P=\frac1{n_B}\sum_j\max_i M_{ij},\qquad s_{\text{phrase}}=\frac{2PR}{P+R}
```

**Length & rhythm.** Sentence-length histograms, the Wasserstein-1 distance, and word and paragraph count ratios:

```math
s_{\text{len}}=0.4\Big(1-\sqrt{\mathrm{JS}(h_A,h_B)}\Big)+0.2\,e^{-W_1/8}+0.25\,\frac{\min(n_A,n_B)}{\max(n_A,n_B)}+0.15\,\frac{\min(p_A,p_B)}{\max(p_A,p_B)}
```

**Tone.** Six lexicon-based axes: formality, warmth, confidence, directness, energy and politeness. The sentence-by-sentence mood arc is compared by dynamic time warping:

```math
s_{\text{tone}}=0.75\Big(1-\tfrac16\textstyle\sum_k|v^A_k-v^B_k|\Big)+0.25\,e^{-2\,\mathrm{DTW}(a_A,a_B)}
```

**Function words.** 86 function words. The mix is compared by JS divergence and the rates by Burrows' Delta, using z-scores against an Enron baseline:

```math
s_{\text{fw}}=\tfrac12\Big(1-\sqrt{\mathrm{JS}(\hat f_A,\hat f_B)}\Big)+\tfrac12 e^{-\Delta_B},\qquad
\Delta_B=\frac1{|F|}\sum_{i\in F}\left|z^A_i-z^B_i\right|,\quad z_i=\frac{f_i-\mu_i}{\sigma_i}
```

**Word length** (Kolmogorov–Smirnov) and **readability** (Flesch reading ease $\phi$):

```math
s_{\text{wlen}}=1-\sup_x|F_A(x)-F_B(x)|,\qquad s_{\text{read}}=e^{-|\phi_A-\phi_B|/25}
```

A content-word Jaccard index is reported but **not** scored, so topic overlap alone cannot raise ESS.

### Calibration and the final score

Raw similarities are not comparable across measures: two strangers already share 86% on word length but only 8% on edits. Each measure is therefore chance-corrected against $s^0_m$, the median similarity of emails by different Enron writers. The corrected scores are then combined with fitted weights and a concave link $g(u)=1-(1-u)^k$:

```math
\hat s_m=\max\Big(0,\ \frac{s_m-s^0_m}{1-s^0_m}\Big),\qquad \bar s=\sum_m w_m\hat s_m
```

```math
\mathrm{ESS}(A,B)=\begin{cases}100 & \text{if } A=B \text{ (after trimming whitespace)}\\[2pt] \min\big(99,\ \lfloor 100\,(1-(1-\bar s)^k)\rfloor\big) & \text{otherwise}\end{cases}
```

The weights $w = 0.03 + 0.7\,\mathrm{softmax}(\theta)$ and $k = 1.32$ were fitted by Powell's method on 1,000 training pairs. The objective rewards separating same-writer pairs from different-writer pairs, keeps the hand-built cases in range and their orderings intact, and caps the content-sensitive measures. Fitted values are in [`params.json`](params.json).

| Measure | Weight | Strangers' baseline $s^0$ |
|---|---:|---:|
| Shape | 0.31 | 0.24 |
| Structure | 0.23 | 0.20 |
| Edits | 0.17 | 0.08 |
| Punctuation & casing | 0.08 | 0.55 |
| Phrasing | 0.07 | 0.15 |
| Length & rhythm | 0.03 | 0.63 |
| Tone | 0.03 | 0.76 |
| Function words | 0.03 | 0.58 |
| Word length | 0.03 | 0.86 |
| Readability | 0.03 | 0.58 |

## Worked example

Email A is a doctor's follow-up note:

```text
Hi James,

It was lovely speaking with you earlier today. Thank you for taking the time to walk me through your concerns.

I just wanted to share a quick summary of what we discussed and outline the next steps.

We spoke about your recent difficulties with sleep, particularly around falling asleep and waking up during the night. ...

As discussed, I would suggest the following:

- Maintain a consistent bedtime throughout the week.
- Avoid caffeine in the late afternoon and evening.
- Keep a simple sleep diary for the next two weeks.

I would also like to schedule a follow-up appointment in two weeks ...

Best regards,
Dr. Rivera
```

We compare it with five versions of email B. The full texts are in [`test/texts.js`](test/texts.js).

| Email B | What changed | ESS |
|---|---|---:|
| The same email | nothing | **100** |
| Same email, one typo | `lovely` → `lovley` | **99** |
| **Similar:** same template, another patient (Sarah, knee pain) | content only | **95** |
| **Dissimilar:** same advice in a different style ("Dear James, … Let's catch up in a fortnight") | style and structure | **28** |
| **Very dissimilar:** a casual text ("hey james!! quick one — sleep stuff …") | everything | **0** |

<p align="center"><img src="paper/figs/fig8_example.svg" width="560" alt="Per-measure breakdown for the similar and dissimilar pairs"></p>
<p align="center"><sub>Per-measure scores for the similar pair (black) and the dissimilar pair (grey). The dissimilar email covers the same advice, so word length and rhythm still match, but structure, layout, edits, punctuation and tone all diverge.</sub></p>

The detailed numbers behind the similar pair:

| Measure | Raw $s_m$ | After correction $\hat s_m$ | Weight |
|---|---:|---:|---:|
| Structure | 1.00 | 1.00 | 0.23 |
| Shape | 0.93 | 0.91 | 0.31 |
| Edits | 0.83 | 0.81 | 0.17 |
| Punctuation & casing | 0.99 | 0.98 | 0.08 |
| Phrasing | 0.80 | 0.76 | 0.07 |
| Length & rhythm | 0.93 | 0.82 | 0.03 |
| Tone | 0.99 | 0.96 | 0.03 |
| Function words | 0.93 | 0.83 | 0.03 |
| Word length | 0.98 | 0.82 | 0.03 |
| Readability | 0.89 | 0.73 | 0.03 |
| **Weighted mean $\bar s$ → ESS** | | **0.90 → 95** | |

## The demo page

[`demo/index.html`](demo/index.html) is one self-contained file. Paste two emails, or load a similar or dissimilar example pair, and everything recomputes live in the browser:

- **Overall score**, with the aggregation equation filled in with the current numbers.
- **Breakdown bars:** each measure after chance correction, with a tick at its raw value.
- **One card per measure**, each with its own visual and its equations filled in with live values:
  - Structure: section alignment and a Kendall's τ slope chart.
  - Shape: layout-DNA strips and the compressor's skeleton.
  - Edits: a word-level diff.
  - Punctuation & casing: rates per mark.
  - Phrasing: a sentence-similarity heatmap.
  - Length & rhythm: sentence-length density curves.
  - Tone: a six-axis radar and the mood arc.
  - Function words, word length and readability: their own charts.
- **Validation section:** test cases, held-out AUCs, degradation curves and medians.

## Use it

```sh
node bin/ess.js a.txt b.txt          # add --json for machine-readable output
```

```js
const ESS = require('./src/ess.js'), params = require('./params.json')
ESS.compare(textA, textB, params).total   // 0–100
```

In the browser, include `src/ess.js` and call `ESS.compare`.

```sh
npm test         # property tests + hand-built cases
npm run build    # rebuild demo/index.html
```

## Repository

```
src/ess.js        the scorer (parser + 10 measures + calibration), ~230 lines
params.json       fitted baselines, weights, k, function-word baseline
bin/ess.js        command-line tool
test/             property tests and example emails (all invented)
paper/            paper (HTML + PDF) and figures
results/          validation outputs used in the paper
calibration/      fitting and validation scripts (the data is not included)
scripts/          figure and demo builders
demo/             interactive page
```

The calibration data is not redistributed. It is a public Enron sample plus a synthetic clinical-email set. The scripts in `calibration/` document exactly how the parameters were fitted.

## Limitations

- ESS measures stylistic resemblance; it does not prove authorship.
- It is strongest on templated, multi-paragraph emails.
- It assumes English.
- Single-email authorship on Enron is weak (AUC 0.67).

§6 of the paper covers these limits in full.

## License

MIT © Prashanth Shankar

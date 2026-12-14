# Email Similarity Score (ESS)

A calibrated 0–100 score for how alike two emails are in **style** rather than topic. It combines ten classical, interpretable measures. No model, no server, no dependencies.

**[Paper (PDF)](paper/ess-paper.pdf)** · [Paper (HTML)](paper/index.html) · [Interactive demo](demo/index.html)

<p align="center"><img src="paper/figs/fig4_levels.svg" width="560" alt="Held-out ESS by pair type"></p>

## What the score means

| Score | Meaning |
|---|---|
| **100** | Identical text (exact copy). Nothing else reaches 100. |
| 95–99 | Tiny edits: a typo, a changed name or sign-off |
| ~70–95 | Same template or house style, different content |
| ~25–50 | Same topic, clearly different writer or style |
| ~0–10 | As alike as two random emails by strangers |

## How it works

Each measure gives a raw similarity sₘ in [0, 1]. The measures are:

| Measure | Method |
|---|---|
| Structure | Needleman–Wunsch alignment of section roles + Jaccard + Kendall's τ on order |
| Shape | Layout-sequence edit distance + normalised compression distance (LZ77) on a content-free skeleton |
| Edits | Token-level Levenshtein |
| Punctuation & casing | Jensen–Shannon distance on the mix + weighted log-ratio of rates |
| Phrasing | BERTScore-style greedy F1 over character-trigram sentence vectors |
| Length & rhythm | JS on sentence-length histograms + Wasserstein-1 + size ratios |
| Tone | Six lexicon axes + DTW on the sentence valence arc |
| Function words | JS + Burrows' Delta |
| Word length | Kolmogorov–Smirnov |
| Readability | Flesch reading-ease difference |

Each measure is then **chance-corrected**. 0 is the median similarity of two emails by different writers, and 1 is identity:

```
ŝ = max(0, (s − s₀) / (1 − s₀))
ESS = 100                              if the texts are identical
      min(99, ⌊100 · (1 − (1 − Σ w·ŝ)^k)⌋)   otherwise
```

The weights `w` and the exponent `k` are fitted on 2,000 real email pairs (see `params.json`). The paper gives every equation.

## Results (held-out)

| | |
|---|---|
| AUC, same vs. different writer: templated clinical emails | **0.95** |
| AUC, single Enron emails | 0.67 |
| Hand-built test cases in expected range | 23 / 25 |
| Held-out perturbations in range | 46 / 56 |
| Monotone under progressive corruption | yes |

## Use it

```sh
node bin/ess.js a.txt b.txt          # add --json for machine-readable output
```

```js
const ESS = require('./src/ess.js'), params = require('./params.json')
ESS.compare(textA, textB, params).total   // 0–100
```

In the browser, include `src/ess.js` and call `ESS.compare`. The demo page is a single self-contained file.

```sh
npm test         # property tests + hand-built cases
npm run build    # rebuild demo/index.html
```

## Repository

```
src/ess.js        the scorer (parser + 10 measures + calibration), ~230 lines
params.json       fitted nulls, weights, k, function-word baseline
bin/ess.js        command-line tool
test/             property tests and example emails (all invented)
paper/            paper (HTML + PDF) and figures
results/          validation outputs used in the paper
calibration/      fitting and validation scripts (the data is not included)
demo/             interactive page
```

The calibration data is not redistributed. It is a public Enron sample plus a synthetic clinical-email set. The scripts in `calibration/` document exactly how the parameters were fitted.

## Limitations

ESS measures stylistic resemblance; it does not prove authorship. It is strongest on templated, multi-paragraph emails and assumes English. See §6 of the paper.

## License

MIT

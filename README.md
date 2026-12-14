# Email Similarity Score (ESS)

A calibrated 0–100 score for how alike two emails are in **style** rather than topic. It combines ten classical, interpretable measures. No model, no server, no dependencies: it runs in a browser.

**[Paper (PDF)](paper/ess-paper.pdf)** · [Paper (HTML)](paper/index.html) · [Interactive demo](demo/index.html) (open the file locally; it is fully self-contained)

<p align="center"><img src="docs/demo.png" width="760" alt="The ESS demo page comparing two emails"></p>

## Example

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

We compare it with three emails (full texts in [`test/texts.js`](test/texts.js)):

| Email B | What changed | ESS |
|---|---|---:|
| The same email | nothing | **100** |
| Same email, one typo | `lovely` → `lovley` | **99** |
| **Similar:** same template, another patient (Sarah, knee pain) | content only | **95** |
| **Dissimilar:** same advice, written in a different style ("Dear James, … Let's catch up in a fortnight") | style and structure | **28** |
| **Very dissimilar:** a casual text ("hey james!! quick one — sleep stuff …") | everything | **0** |

Each score comes with a breakdown. Bars show the score after chance correction; weights are fitted:

```text
$ node bin/ess.js james.txt sarah.txt            $ node bin/ess.js james.txt dear-james.txt
ESS 95/100                                       ESS 28/100

structure  ████████████████████ 100  w 23%       structure  ████████············  38  w 23%
shape      ██████████████████··  91  w 31%       shape      ████················  20  w 31%
edit       ████████████████····  81  w 17%       edit       █···················   3  w 17%
punct      ████████████████████  98  w  8%       punct      ····················   0  w  8%
phrase     ███████████████·····  76  w  7%       phrase     █████···············  26  w  7%
length     █████████████████···  83  w  3%       length     ███████████·········  55  w  3%
tone       ███████████████████·  96  w  3%       tone       ····················   0  w  3%
fw         █████████████████···  83  w  3%       fw         █···················   5  w  3%
wlen       █████████████████···  83  w  3%       wlen       ███████████████·····  73  w  3%
read       ███████████████·····  73  w  3%       read       █████████···········  46  w  3%
```

## The demo page

[`demo/index.html`](demo/index.html) is one self-contained file. Paste two emails (or load a similar or dissimilar example pair) and everything recomputes live in the browser:

- **Overall score** with the full aggregation equation filled in with the current numbers.
- **Breakdown bars:** each measure after chance correction, with a tick at its raw value.
- **One card per measure**, each with its own visual and its LaTeX equation:
  - Structure: section-by-section alignment and a Kendall's τ slope chart of section order.
  - Shape: the "layout DNA" strips and the content-free skeleton fed to the compressor.
  - Edits: a word-level diff.
  - Punctuation & casing: mark-by-mark rates.
  - Phrasing: a sentence-to-sentence similarity heatmap.
  - Length & rhythm: sentence-length density curves.
  - Tone: a six-axis radar with its inputs, plus the mood arc.
  - Function words, word length and readability: distributions and markers.
- **Validation section:** the 25 hand-built test cases, held-out AUCs, degradation curves and held-out medians.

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

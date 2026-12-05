# Tests for the questionnaire v2

The site is a single `index.html`; the tests take the code out of it (between the `/*@@VQ-...@@*/` markers) or run the page in a browser (Playwright).

```bash
node tests/quiz-v2/run.js        # engine: the three personas, invariants, replay and back, simulation of 1,200 users
node tests/quiz-v2/results.js    # scores and results of the three personas, against the document (12.2)
node tests/quiz-v2/gx.js         # the double forms ("אוהב/ת"): every form, man / woman / not said
node tests/quiz-v2/site.js       # degrees and routes (needs the page)
node tests/quiz-v2/ui.js         # the screens: the personas answered through the page at 1280 and 360, keyboard, back, "3 more"; takes about 2 minutes
node tests/quiz-v2/ui.js --shots DIR   # the same, and a screenshot of the main screens in DIR
node tests/quiz-v2/planner.js   # the bagrut planner: grades in place, recommendations in sechem points, one tap to the plan, an honest "even 800"
node tests/quiz-v2/guide.js     # the guides of the steps: every step in my situation, with my numbers, finishing a step says what is next
node tests/quiz-v2/advisor.js   # the advisor of the road: my grades and scores against the target, the ways to get closer compared, per stage (fictitious people)
node tests/quiz-v2/profile.js    # the questionnaire and the profile: the start from the subjects, the soft step down, what the first screen knows, the hints
```

A bench of fictitious people (not a pass/fail test of the page, a look at the quality of the results):

```bash
node tools/quiz-bench.js         # 17 people answer by what the text of an answer says to them; the worlds, directions and occupations each gets, and which occupations keep coming up
node tools/quiz-bench.js --v     # the same, with every question and the answer chosen
```

# <picture><source media="(prefers-color-scheme: dark)" srcset="docs/logo-on-dark.svg"><img src="docs/logo-on-light.svg" alt="" width="34" height="34" align="absmiddle"></picture> Experiment Decision Desk

<!-- release -->
**Review a release decision.** Conversion improves by five percentage points in the example. A rise in the adverse outcome rate still blocks the rollout.

[Read the full project overview](docs/project-overview.md) · [Checkout lift](docs/workspace.jpg) · [Guardrail regression](docs/guardrail-regression.jpg) · [Allocation check](docs/allocation-check.jpg)

[![Checkout lift](docs/workspace.jpg)](docs/workspace.jpg)

The first example clears the release checks. The result sits beside the sample size, conversion change and adverse-event measure.

| Guardrail regression | Allocation check |
| --- | --- |
| [![Guardrail regression](docs/guardrail-regression.jpg)](docs/guardrail-regression.jpg) | [![Allocation check](docs/allocation-check.jpg)](docs/allocation-check.jpg) |
| Conversion increases by five percentage points. The adverse event rate rises by 5.32 points, which exceeds the permitted increase. | An unexpected split between variants changes the recommendation to Investigate. A promising conversion result cannot clear a questionable assignment process. |

**Try it locally**  
Select Guardrail regression. Compare the confidence interval with the policy margins. Edit the policy to invalidate the old recommendation, then recalculate before exporting a decision note.

A local-first analytics demo for deciding whether an A/B test warrants a release, more data, or investigation.

## Why use it?

The desk keeps the conversion result, uncertainty, data quality, and safety metric in one place. A team can see why a seemingly positive result is not a release recommendation, and export the reasoning for review.

| Problem | What the desk does |
| --- | --- |
| A lift is shown without uncertainty | Shows the absolute difference and a 95% confidence interval |
| Treatment and control counts look suspicious | Tests the observed allocation against the planned split |
| Better conversion hides a worse guardrail | Checks that potential harm stays within the chosen limit |
| Duplicate or invalid records distort rates | Quarantines them and withholds a release recommendation |
| Segment charts invite unplanned cherry-picking | Labels segment results descriptive; decisions use overall results |

## Try it

Open `index.html` in a browser. No server, installation, API keys or network requests are needed. Choose **Checkout lift** first, then **Guardrail regression** and **Allocation mismatch** to see why higher conversion is not always a reason to ship. **Export decision note** produces a local text file. `node --test` runs the engine tests.

## Use case and problem

A product team tests a new checkout experience. The treatment converts better, but the release decision also depends on whether the sample split is credible and whether the new checkout causes more support issues. The desk turns a CSV into a recommendation with the underlying counts and uncertainty.

## Workflow

1. Load a synthetic scenario or import a CSV. Invalid records are quarantined and prevent a release recommendation.
2. Set the planned allocation, minimum sample size per arm, minimum worthwhile lift and maximum increase in a negative guardrail.
3. Read assignment health, overall conversion and guardrail intervals. Inspect the counts by variant and descriptive segments.
4. Export the decision note. A human still owns the final decision.

## Data and methods

CSV requires `user_id,variant,converted,guardrail`; optional fields are `segment,assigned_date`. Use one row per randomized user, A/B assignment, 0/1 outcomes, and a common fixed outcome window. Optional dates must be YYYY-MM-DD. All examples are synthetic. Files are read locally; no upload occurs.

Absolute differences are in percentage points. Intervals use the Newcombe combination of Wilson score intervals. Sample-ratio mismatch uses a Pearson chi-square statistic for a planned two-way split; the approximation is withheld unless both expected counts are at least five. The app flags SRM at p < .01. Release recommendations use the overall population, not segment winners. The minimum sample count is a user-entered floor, not a substitute for a power calculation.

A ship recommendation requires the whole conversion interval to clear the practical lift threshold and the upper guardrail interval to be within tolerance. Analyze at a pre-planned checkpoint; ordinary fixed-horizon intervals are not valid for arbitrary repeated peeking. This is not a production experimentation platform.

`engine.js` is the standalone tested engine embedded in `index.html`. `funnel.sql` is an equivalent SQLite aggregation example; the offline browser demo does not require SQLite.

## Future scope

Add a power calculator, imported experiment plans with locked thresholds, delayed outcome-maturity checks, event-level attribution and safe sequential inference where repeated looks are required.

<details>
<summary>Archive · Previous interface and walkthrough</summary>

![Checkout lift: a ship candidate with a healthy allocation and guardrail](docs/checkout-lift.png)

![Guardrail regression: improved conversion, but the recommendation is do not ship](docs/guardrail-regression.png)

Both images are static previews rendered from the project's synthetic data. Open `index.html` to switch scenarios, adjust the decision policy, load a local CSV or export a decision note.

</details>

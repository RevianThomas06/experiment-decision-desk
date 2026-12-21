# Experiment Decision Desk

[Repository guide](../README.md) · [All projects](https://github.com/RevianThomas06/data-analytics-portfolio)

**Would you ship a change that converts better?**

I built a review screen that checks assignment balance and compares confidence intervals with release thresholds. It shows how much room is left before an adverse outcome blocks release. Changing the policy invalidates the old decision until the reviewer recalculates.

A/B testing · Statistics · Confidence intervals · JavaScript

## Should a team release a change if conversion rises but another important metric gets worse?

Testing whether higher conversion justifies a release.

## Project tour

Application screenshots.

### Checkout lift

The first example clears the release checks. The result sits beside the sample size, conversion change and adverse-event measure.

[![Checkout lift](workspace.jpg)](workspace.jpg)

### Guardrail regression

Conversion increases by five percentage points. The adverse event rate rises by 5.32 points, which exceeds the permitted increase.

[![Guardrail regression](guardrail-regression.jpg)](guardrail-regression.jpg)

### Allocation check

An unexpected split between variants changes the recommendation to Investigate. A promising conversion result cannot clear a questionable assignment process.

[![Allocation check](allocation-check.jpg)](allocation-check.jpg)

## Before looking at the outcome

I designed the review around a policy a product team can agree on in advance. The reviewer enters the expected allocation, minimum sample size, smallest worthwhile conversion lift and maximum acceptable increase in an adverse event such as a support issue.

## From CSV to confidence intervals

The importer expects one row per assigned user and binary outcome fields. The desk surfaces rejected records, checks the variant split and compares conversion and guardrail rates. It combines Wilson intervals using the Newcombe method to express uncertainty in percentage-point differences.

## Reading the recommendation

The checkout example shows why the team needs more than a conversion chart. A five-point lift looks promising, yet the guardrail increase is well beyond the example policy. The interface displays the margin to the threshold. If the assignment split looks unreliable, the review turns to the data quality issue first.

## Making the decision reproducible

Editing a rule invalidates the previous decision until the reviewer recalculates. The exported note records the thresholds and evidence together. Segment views help generate follow-up questions. They do not provide independent confirmation of an effect after repeated exploration.

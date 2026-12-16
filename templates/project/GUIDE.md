# Guide: {Project name}

> **Version:** v1 · **Date:** YYYY-MM-DD · **Status:** draft, waiting for the owner's approval
> There is only one current guide: this one. Nothing gets built until the owner approves it.

## 1. Idea and audience
**What it is:** {a paragraph a non-technical person understands}
**Who it is for:** {1–3 audiences, most important first}
**What it is NOT:** {the limits; this section prevents most scope creep}

## 2. Goal and how we will know it works
| Measure | How it is checked | Minimum |
|---|---|---|
| {e.g. orders taken correctly} | {automated test / CI / manual check with a named person} | {e.g. 90%} |
| Cost | — | {e.g. €0} |

Every measure must say *how* it is checked. "Users like it" is not a measure.

## 3. How it works
{Architecture, data, tools, security rules. Enough detail that a fresh agent can build it without guessing.}

## 4. Phases
| Phase | What it includes | Done when… | Status |
|---|---|---|---|
| 0 · Decide | Owner answers the open questions (section 5) | Guide approved | pending |
| 1 · {name} | … | {a checkable condition} | pending |

Each phase has its checklist in `HARNESS.md`. A phase is not done until its checklist is ticked and verified.

## 5. Open questions (the owner decides)
1. {question} Proposal: {what the agent recommends and why}

## 6. Risks
- {risk} → {what we do about it}

## 7. Review before building
{An independent review (another agent, fresh context) looks for gaps, contradictions and security holes. Findings and fixes go here, then the version goes up.}

## Version history
- v1 (YYYY-MM-DD): first version.

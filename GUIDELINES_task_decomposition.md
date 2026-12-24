# Agent Task Decomposition Rules

## Purpose

These rules govern how work is scoped and decomposed for agents in the trading kanban pipeline. They exist to keep individual tasks inside each agent's iteration budget, preserve reviewability, and avoid silent partial failures on large remediation or review jobs.

## Chunking Rule

Any task that touches **more than 20 strategies**, **more than 20 tickers**, or **more than 20 distinct data assets** must be decomposed into child tasks covering **at most 20 items each**.

This applies especially to:

- **Backfill tasks** (data backfills, regime backfills, signal backfills)
- **QA review tasks** (reproducibility checks, regression checks, code reviews over many strategies)
- **Batch remediation** (fixing a class of bug across many strategies or assets)

## Rationale

Each agent has a **90-tool-call iteration budget** per task. Large backfills and QA reviews require discovery, per-item validation, comparison, and logging. A single task covering 50+ strategies routinely exhausts the budget before finishing or reporting clearly. Chunking to 20 strategies keeps enough headroom for:

- Initial discovery and planning
- Per-item execution and validation
- Final summary and `kanban_complete` handoff

It also keeps diffs and reports small enough for a human or downstream agent to review in one screen.

## Decomposition Pattern

1. **Parent task** names the overall goal and lists the full set of affected strategies/assets.
2. **Child tasks** are created with `parents=[parent_task_id]` and an explicit assignee.
3. Each child task body states:
   - The chunk of strategies/assets it covers (e.g., "strategies 01–20")
   - The success criteria for that chunk
   - How it relates to the parent goal
4. The parent task is marked `done` only when all children are `done`.

## Exceptions

A task may exceed the 20-item limit only if **all** of the following are true:

- The work is mechanically identical across all items (same code path, no per-item validation needed).
- The agent can verify completion with a single aggregate check.
- The risk of partial failure is low and the failure mode is easy to detect.

If in doubt, chunk it.

## Examples

| Bad (too large) | Good (chunked) |
|-----------------|----------------|
| Backfill HMM regime labels for all 45 strategies | 3 child tasks: strategies 01–20, 21–40, 41–45 |
| QA review all 38 signal builders | 2 child tasks: builders 01–20, 21–38 |
| Fix delisted-ticker handling for 60 tickers | 3 child tasks: tickers A–T, U–AN, AO–BZ |

## Enforcement

This rule is documented here for now. Automated enforcement (chunk-size checks at task creation) is out of scope and may be added later.

## Related

- `kanban_task_types.yaml` — task type specs for qr_risk workflow
- `README_IDEMPOTENCY.md` — idempotency patterns for handlers
- `system_prompt.md` in each profile — iteration budget and no-approval policy

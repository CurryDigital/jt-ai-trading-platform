# RETIRED — 2026-10-10 (kanban t_65d96f4a)

This legacy checkout (`/home/ubuntu/trading-platform`) is formally RETIRED.

- The live codebase is `/home/ubuntu/.hermes/profiles/qr_etl/home/trading-platform`.
- `agents/etl/bronze/ibkr/ingest_account.py` in THIS tree is known-broken:
  its tag-keyed dict (`:59-81`) collapses per-currency account rows (last row
  wins) and would re-introduce the HKD-as-USD bug fixed by t_65d96f4a.
- Verified unreferenced: no cron job, systemd unit, or pipeline manifest
  entry points at this path.
- Do NOT run anything from this tree. Kept on disk for history only.

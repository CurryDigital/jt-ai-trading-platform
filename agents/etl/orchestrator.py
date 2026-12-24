#!/usr/bin/env python3
"""
Master ETL Orchestrator — Streamlined Pipeline
================================================
Only runs working data sources after DB cleanup:
  - yFinance (prices, commodity futures)
  - Binance (crypto OHLCV, funding rates)
  - FMP (institutional holdings only — other endpoints 403)

SKIPPED sources (tables dropped, gateway/code issues):
  - IBKR (gateway unreachable)
  - FRED (needs API key)
  - Coinbase (needs JWT auth)
  - HKEX (scraper broken)
  - FMP prices/quotes/earnings/ratings (403 plan limit)
"""
import sys, os, subprocess, json
from datetime import datetime

# ---------------------------------------------------------------------------
# CONFIG
# ---------------------------------------------------------------------------
SHADOW_BASE = os.path.expanduser('~/.hermes/profiles/qr_etl/home/trading-platform/agents/etl')
REAL_BASE   = os.path.expanduser('~/trading-platform/agents/etl')
PYTHON      = '/home/ubuntu/.hermes/etl-venv/bin/python3'
ENV         = {**os.environ, 'PYTHONPATH': os.path.expanduser('~/.hermes/profiles/qr_etl/home/trading-platform/agents/etl/shared/scripts')}

# ---------------------------------------------------------------------------
# PIPELINE DEFINITION
# ---------------------------------------------------------------------------
BRONZE = [
    ('yfinance', 'bronze/yfinance/ingest_yfinance.py'),
    ('binance',  'bronze/binance/ingest_binance.py'),
    ('fmp_holdings', 'bronze/fmp/ingest_fmp.py'),   # only institutional holdings active
]

SILVER = [
    ('clean_prices',    'silver/clean_prices.py'),
    ('clean_earnings',  'silver/clean_earnings.py'),
    ('tech_indicators', 'silver/compute_technical_indicators.py'),
    ('market_indices',  'silver/sync_market_indices.py'),
    ('asset_registry',  'silver/clean_asset_registry.py'),
]

GOLD = [
    ('equity_kpis',          'gold/equity/build_equity_kpis.py'),
    ('stock_metrics',        'gold/equity/build_stock_metrics.py'),
    ('stock_metrics_hist',   'gold/equity/build_stock_metrics_history.py'),
    ('earnings_signals',     'gold/equity/build_earnings_signals.py'),
    ('market_metrics',       'gold/market/build_market_metrics.py'),
    ('commodity_metrics',    'gold/commodity/build_commodity_metrics.py'),
]

CONSUMPTION = [
    ('market_overview',       'consumption/market/market_overview.py'),
    ('stocks_overview',       'consumption/command/command_stocks_overview.py'),
    ('research_signals',      'consumption/lab/lab_research_signals.py'),
    ('strategy_scores',       'consumption/lab/lab_strategy_scores.py'),
    ('performance_results',   'consumption/performance/performance_strategy_results.py'),
]

# ---------------------------------------------------------------------------
# HELPERS
# ---------------------------------------------------------------------------
def run_script(label: str, rel_path: str) -> dict:
    """Run a single ETL script and capture result."""
    # Prefer shadow path (where Python loads from)
    shadow_path = os.path.join(SHADOW_BASE, rel_path)
    real_path   = os.path.join(REAL_BASE, rel_path)
    target      = shadow_path if os.path.exists(shadow_path) else real_path

    if not os.path.exists(target):
        return {'label': label, 'status': 'MISSING', 'path': target, 'stdout': '', 'stderr': '', 'rc': -1}

    proc = subprocess.run(
        [PYTHON, target],
        capture_output=True, text=True, env=ENV, cwd=REAL_BASE, timeout=300
    )
    status = 'OK' if proc.returncode == 0 else 'FAIL'
    return {
        'label': label,
        'status': status,
        'path': target,
        'stdout': proc.stdout[-500:] if len(proc.stdout) > 500 else proc.stdout,
        'stderr': proc.stderr[-500:] if len(proc.stderr) > 500 else proc.stderr,
        'rc': proc.returncode,
    }

# ---------------------------------------------------------------------------
# ORCHESTRATOR
# ---------------------------------------------------------------------------
def main():
    start = datetime.utcnow()
    report = {'start': start.isoformat(), 'stages': {}}

    for stage_name, scripts in [('bronze', BRONZE), ('silver', SILVER), ('gold', GOLD), ('consumption', CONSUMPTION)]:
        print(f"\n{'='*60}\n  STAGE: {stage_name.upper()}\n{'='*60}")
        stage_results = []
        for label, rel_path in scripts:
            print(f"  → {label} ...", end=' ', flush=True)
            res = run_script(label, rel_path)
            stage_results.append(res)
            print(f"[{res['status']}]")
            if res['status'] != 'OK' and res['stderr']:
                print(f"    ⚠️  {res['stderr'][:200]}")
        if stage_name == 'consumption':
            # Append pipeline feed build (shadow path only)
            label, rel_path = 'pipeline_feed', 'consumption/pipeline/build_pipeline_feed.py'
            print(f"  → {label} ...", end=' ', flush=True)
            res = run_script(label, rel_path)
            stage_results.append(res)
            print(f"[{res['status']}]")
            if res['status'] != 'OK' and res['stderr']:
                print(f"    ⚠️  {res['stderr'][:200]}")
        report['stages'][stage_name] = stage_results

    end = datetime.utcnow()
    report['end'] = end.isoformat()
    report['duration_sec'] = (end - start).total_seconds()

    # Summary
    print(f"\n{'='*60}\n  SUMMARY\n{'='*60}")
    total = sum(len(v) for v in report['stages'].values())
    ok    = sum(1 for stage in report['stages'].values() for r in stage if r['status'] == 'OK')
    fail  = sum(1 for stage in report['stages'].values() for r in stage if r['status'] == 'FAIL')
    miss  = sum(1 for stage in report['stages'].values() for r in stage if r['status'] == 'MISSING')
    print(f"  Total scripts: {total}")
    print(f"  OK:     {ok}")
    print(f"  FAIL:   {fail}")
    print(f"  MISSING:{miss}")
    print(f"  Duration: {report['duration_sec']:.1f}s")

    # Write report
    report_path = os.path.expanduser('~/trading-platform/agents/etl/pipeline_report.json')
    with open(report_path, 'w') as f:
        json.dump(report, f, indent=2, default=str)
    print(f"\n  Report saved: {report_path}")

if __name__ == '__main__':
    main()

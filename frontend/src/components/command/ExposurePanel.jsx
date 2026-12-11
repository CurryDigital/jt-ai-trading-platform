// Command center — ROW 1B EXPOSURE & RISK.

import React, { useState } from 'react';
import { fmtKCcy } from '../../utils';
import { Panel, EnvChip, Stat, HBar } from './shared';

// Allocation with view switcher: Strategy | Market | Asset type. Rows are
// precomputed by the caller per view; the bar/legend rendering is shared.
const ALLOC_VIEW_DEFS = [['strategy', 'Strategy'], ['market', 'Market'], ['asset', 'Asset type']];
export const AllocBlock = ({ views, total, defCcy, notes = {} }) => {
  const [view, setView] = useState('strategy');
  const rows = views?.[view] || [];
  return (
    <div>
      <div className="flex items-center gap-0.5 p-0.5 rounded bg-white/[0.04] border border-white/[0.06] w-fit mb-2.5" role="tablist" aria-label="Allocation view">
        {ALLOC_VIEW_DEFS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
            className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${view === k ? 'bg-white/[0.12] text-white' : 'text-slate-500 hover:text-slate-300'}`}>
            {l}
          </button>
        ))}
      </div>
      <AllocBars rows={rows} total={total} defCcy={defCcy} label={notes[view] || `share of gross open market value, by ${view}`} />
    </div>
  );
};

// Strategy allocation: one stacked 100% bar with a colored segment per
// strategy, legend below. Top five plus a single "Other" roll-up.
export const ALLOC_PALETTE = ['#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#f472b6', '#64748b'];

export const AllocBars = ({ rows, total, defCcy, label = 'strategy' }) => {
  if (!rows || rows.length === 0 || !total) return null;
  const top = rows.slice(0, 5);
  const restSum = rows.slice(5).reduce((s, r) => s + r.value, 0);
  const items = restSum > 0 ? [...top, { name: `Other · ${rows.length - 5} more`, value: restSum }] : top;
  return (
    <div>
      <div className="flex h-3 w-full rounded-full overflow-hidden" role="img"
        aria-label={items.map(a => `${a.name} ${(a.value / total * 100).toFixed(0)}%`).join(', ')}>
        {items.map((a, i) => (
          <div key={a.name} className="h-full border-r border-[#0c1018] last:border-r-0"
            style={{ width: `${Math.max(0.75, a.value / total * 100)}%`, background: ALLOC_PALETTE[i % ALLOC_PALETTE.length], opacity: 0.85 }}
            title={`${a.name}: ${fmtKCcy(a.value, defCcy)} of ${fmtKCcy(total, defCcy)} gross open market value (${(a.value / total * 100).toFixed(1)}%)`} />
        ))}
      </div>
      <div className="mt-2.5 space-y-1">
        {items.map((a, i) => (
          <div key={a.name} className="flex items-center gap-2.5"
            title={`${a.name}: ${fmtKCcy(a.value, defCcy)} (${(a.value / total * 100).toFixed(1)}%)`}>
            <span className="w-2 h-2 rounded-sm flex-none" style={{ background: ALLOC_PALETTE[i % ALLOC_PALETTE.length] }} />
            <span className="flex-1 min-w-0 text-[11px] leading-tight text-slate-300 truncate">{a.name}</span>
            <span className="flex-none font-mono text-[11px] text-slate-400">{fmtKCcy(a.value, defCcy)}</span>
            <span className="flex-none font-mono text-[11px] font-bold text-slate-200 w-[36px] text-right">{(a.value / total * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
      <div className="mt-2 text-[11px] text-slate-500">{label}</div>
    </div>
  );
};

// dd: null when no honest drawdown exists; otherwise
// { value, label, sub, tip } — label/tip name the series basis (realized P&L
// curve vs genuine equity history) and the window.
export const ExposurePanel = ({ env, stats, alloc, dd, util, conc }) => (
  <Panel title={<>Exposure &amp; Risk <EnvChip env={env} /></>}>
    <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 px-4 py-3">
      {stats.map(s => <Stat key={s.label} {...s} />)}
      {dd != null && (
        <Stat label={dd.label} value={dd.value} valueCl={dd.valueCl || 'text-slate-100'} tip={dd.tip} sub={dd.sub} />
      )}
      {conc && (
        <Stat label="Concentration" value={conc.top1 != null ? `${conc.top1.toFixed(0)}% / ${conc.top3?.toFixed(0) ?? '—'}%` : '—'}
          tip={`Top position ${conc.top1Name || ''} = ${conc.top1?.toFixed(1) ?? '—'}% of gross open market value; top 3 = ${conc.top3?.toFixed(1) ?? '—'}%`}
          sub="top 1 / top 3 of gross MV" />
      )}
    </div>
    {util && util.length > 0 && (
      <div className="px-4 py-2.5 border-t border-white/[0.05]">
        <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-1.5">Risk utilization · capital caps</div>
        <div className="space-y-1">
          {util.map(u => (
            <div key={u.strategy_id} className="flex items-center gap-2 text-[12px]" title="gold.risk_limits per-strategy capital cap — /api/execution/limits">
              <span className="flex-1 text-slate-400 truncate">{u.name}</span>
              <span className="font-mono text-slate-300">{u.used_pct != null ? `${u.used_pct.toFixed(1)}%` : '—'} used</span>
              <span className="font-mono text-slate-500">of {u.capital_cap_pct}%</span>
            </div>
          ))}
        </div>
      </div>
    )}
    <div className="px-4 py-3 border-t border-white/[0.05]">
      <div className="text-[11px] uppercase tracking-wider text-slate-400 mb-2">Allocation</div>
      {alloc}
    </div>
  </Panel>
);

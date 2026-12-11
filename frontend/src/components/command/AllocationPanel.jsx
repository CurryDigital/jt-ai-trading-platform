// Command center — ROW 1C ALLOCATION. Three vertically stacked donut views:
// by Strategy, by Market (inferred from ticker), by Asset type. One donut +
// legend per view; colors shared via ALLOC_PALETTE.

import React from 'react';
import { fmtK, fmtKCcy } from '../../utils';
import { Panel, EnvChip, HBar } from './shared';
import { ALLOC_PALETTE } from './ExposurePanel';

// Donut: SVG ring, segments via pathLength=100 stroke-dasharray, starting at
// 12 o'clock. Center shows the gross total.
const Donut = ({ items, total, defCcy, size = 104 }) => {
  const r = 40, sw = 15;
  let acc = 0;
  return (
    <svg viewBox="0 0 104 104" style={{ width: size, height: size }} className="flex-none" role="img"
      aria-label={items.map(a => `${a.name} ${(a.value / total * 100).toFixed(0)}%`).join(', ')}>
      <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={sw} />
      {items.map((a, i) => {
        const pct = Math.max(0.5, a.value / total * 100);
        const el = (
          <circle key={a.name} cx="52" cy="52" r={r} fill="none"
            stroke={ALLOC_PALETTE[i % ALLOC_PALETTE.length]} strokeWidth={sw}
            strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={25 - acc}
            pathLength={100} opacity={0.88}>
            <title>{`${a.name}: ${fmtKCcy(a.value, defCcy)} (${(a.value / total * 100).toFixed(1)}%)`}</title>
          </circle>
        );
        acc += pct;
        return el;
      })}
      <text x="52" y="50" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="700"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace">{fmtK(total)}</text>
      <text x="52" y="62" textAnchor="middle" fill="rgba(148,163,184,0.8)" fontSize="8">gross MV</text>
    </svg>
  );
};

// One donut view: ring on top, compact legend underneath. Three of these sit
// side-by-side in the Allocation box.
const AllocSection = ({ title, tip, rows, total, defCcy, note }) => {
  if (!rows || rows.length === 0 || !total) return null;
  const top = rows.slice(0, 5);
  const restSum = rows.slice(5).reduce((s, r) => s + r.value, 0);
  const items = restSum > 0 ? [...top, { name: `Other · ${rows.length - 5} more`, value: restSum }] : top;
  return (
    <div className="min-w-0" title={tip}>
      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1.5 text-center">{title}</div>
      <div className="flex justify-center"><Donut items={items} total={total} defCcy={defCcy} size={86} /></div>
      <div className="mt-2 space-y-0.5">
        {items.map((a, i) => (
          <div key={a.name} className="flex items-center gap-1.5"
            title={`${a.name}: ${fmtKCcy(a.value, defCcy)} (${(a.value / total * 100).toFixed(1)}%)`}>
            <span className="w-1.5 h-1.5 rounded-sm flex-none" style={{ background: ALLOC_PALETTE[i % ALLOC_PALETTE.length] }} />
            <span className="flex-1 min-w-0 text-[10px] leading-tight text-slate-300 truncate">{a.name}</span>
            <span className="flex-none font-mono text-[10px] font-bold text-slate-200">{(a.value / total * 100).toFixed(0)}%</span>
          </div>
        ))}
      </div>
      {note && <div className="mt-1 text-[9px] text-slate-500 text-center">{note}</div>}
    </div>
  );
};

export const AllocationPanel = ({ env, views, total, defCcy, mixed, notes = {}, uatNode }) => (
  <Panel title={<>Allocation <EnvChip env={env} /></>} action={
    <span className="text-[11px] text-slate-500" title="Share of gross open market value — current open positions (a snapshot; the window toggle does not apply)">gross open MV · snapshot</span>
  }>
    {uatNode || (
      mixed ? <div className="px-4 py-3 text-[13px] text-slate-500">Mixed-currency book — allocation withheld; currencies are never netted.</div>
      : !total ? <div className="px-4 py-3 text-[13px] text-slate-500">Book flat — no open market value.</div>
      : !views ? <div className="px-4 py-3 text-[13px] text-slate-500">Loading…</div>
      : (
        <div className="grid grid-cols-3 gap-3 px-3 py-3">
          <AllocSection title="Strategy" tip="Gross open market value share per strategy" rows={views.strategy} total={total} defCcy={defCcy} />
          <AllocSection title="Market" tip="Gross open market value share per market" rows={views.market} total={total} defCcy={defCcy}
            note={notes.market} />
          <AllocSection title="Asset type" tip="Gross open market value share per asset type" rows={views.asset} total={total} defCcy={defCcy}
            note={notes.asset} />
        </div>
      )
    )}
  </Panel>
);

// UAT fallback: per-currency gross MV (never netted).
export const UatCcyAlloc = ({ rows }) => {
  if (!rows || rows.length === 0) return null;
  const total = rows.reduce((s, [, v]) => s + v, 0);
  return (
    <div className="px-4 py-3 space-y-1.5">
      {rows.map(([c, v]) => (
        <div key={c} className="flex items-center gap-2" title="Per-currency gross open market value — currencies are never netted">
          <span className="w-[64px] flex-none text-[12px] font-mono text-slate-300">{c}</span>
          <span className="flex-1"><HBar pct={total > 0 ? v / total * 100 : 0} /></span>
          <span className="flex-none font-mono text-[11px] text-slate-300">{fmtKCcy(v, c)}</span>
        </div>
      ))}
      <div className="text-[11px] text-slate-500">gross open market value per currency — never netted across currencies</div>
    </div>
  );
};

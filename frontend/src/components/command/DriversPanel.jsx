// Command center — ROW 2B UNREALIZED P&L DRIVERS. Ranked horizontal bars
// over OPEN positions — mark-to-market contribution, never labeled daily
// attribution. Mixed-currency books render per-currency segments and are
// never netted.

import React, { useMemo } from 'react';
import { fmtKCcy } from '../../utils';
import { Panel, EnvChip, NoData } from './shared';
import { sK, sCcy } from './format';
import { driverSegments, rankDrivers } from './aggregate';

// Tornado row: losers extend left from the center axis (rose), winners right
// (emerald); P&L value sits at the bar's outer tip. Bar width scales to the
// largest |unrealized| in the segment.
const DriverRow = ({ d, maxAbs, defCcy }) => {
  const pct = Math.max(4, Math.abs(d.unreal) / maxAbs * 100);
  const tip = `${d.symbol}${d.strategy ? ` · ${d.strategy}` : ''} · MV ${d.mv != null ? fmtKCcy(d.mv, d.ccy || defCcy) : '—'} · unrealized ${sCcy(d.unreal, d.ccy || defCcy)}`;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_112px_minmax(0,1fr)] items-center gap-1.5 py-1" title={tip}>
      <div className="flex items-center justify-end gap-1.5 min-w-0">
        {d.unreal < 0 && (
          <>
            <span className="flex-none font-mono text-[12px] font-bold text-rose-400">{sK(d.unreal)}</span>
            <div className="h-4 rounded-l-md bg-gradient-to-l from-rose-500/80 to-rose-500/40" style={{ width: `${pct}%` }} />
          </>
        )}
      </div>
      <div className="min-w-0 text-center px-1">
        <div className="font-mono text-[12px] font-bold text-white truncate">{d.symbol}</div>
        <div className="text-[10px] text-slate-500 truncate">{d.strategy || '—'}</div>
      </div>
      <div className="flex items-center gap-1.5 min-w-0">
        {d.unreal >= 0 && (
          <>
            <div className="h-4 rounded-r-md bg-gradient-to-r from-emerald-500/80 to-emerald-500/40" style={{ width: `${pct}%` }} />
            <span className="flex-none font-mono text-[12px] font-bold text-emerald-400">{sK(d.unreal)}</span>
          </>
        )}
      </div>
    </div>
  );
};

export const DriversPanel = ({ env, rows, win = 'all', defCcy, noDataText }) => {
  const content = useMemo(() => driverSegments(rows, defCcy), [rows, defCcy]);

  const renderSeg = (seg) => {
    const { pos, neg, maxAbs } = rankDrivers(seg.rows);
    const all = [...pos, ...neg].sort((a, b) => b.unreal - a.unreal);
    return (
      <div key={seg.ccy}>
        {seg.label && <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">{seg.label}</div>}
        {all.length > 0 ? (
          <div>
            <div className="grid grid-cols-[minmax(0,1fr)_112px_minmax(0,1fr)] gap-1.5 pb-1 text-[10px] uppercase tracking-wider">
              <span className="text-right text-rose-400/80">← losers</span>
              <span />
              <span className="text-emerald-400/80">winners →</span>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/[0.12]" />
              {all.map(d => <DriverRow key={d.key} d={d} maxAbs={maxAbs} defCcy={defCcy} />)}
            </div>
          </div>
        ) : <NoData>All open marks are flat.</NoData>}
      </div>
    );
  };

  return (
    <Panel title={<>Open Positions — Winners &amp; Losers <EnvChip env={env} /></>} action={
      <span className="text-[11px] text-slate-500" title="Your open positions ranked by unrealized (mark-to-market) P&L — which holdings are making or losing you money right now. This is NOT daily attribution — no daily per-instrument P&L series is served.">{win !== 'all' ? 'live snapshot · window applies to realized only' : "who's making / losing money right now ⓘ"}</span>
    }>
      <div className="px-4 py-3">
        {noDataText ? <span className="text-[13px] text-slate-500">{noDataText}</span>
          : content.loading ? <span className="text-[13px] text-slate-500">Loading…</span>
          : content.empty ? <span className="text-[13px] text-slate-500">No marked open positions — nothing to rank.</span>
          : content.mixed ? (
            <div className="space-y-4">
              <div className="text-[12px] text-slate-400">Mixed-currency book — segments are reported separately and never netted.</div>
              {content.mixed.map(seg => renderSeg({ ...seg, label: `${seg.ccy} segment` }))}
            </div>
          ) : renderSeg(content.single)}
      </div>
    </Panel>
  );
};

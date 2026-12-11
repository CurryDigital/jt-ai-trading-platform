// Command center — ROW 1A PERFORMANCE. Primary P&L focal at 30px; realized /
// unrealized / day separated where supported; curve visible; period + env +
// currency labels on every figure.

import React from 'react';
import { Panel, EnvChip, Stat } from './shared';
import { EquityCurve } from './EquityCurve';

const BigStat = ({ label, value, valueCl = 'text-slate-100', tip }) => (
  <div className="min-w-0" title={tip}>
    <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
    <div className={`font-mono text-[20px] font-bold leading-tight mt-0.5 truncate ${valueCl}`} style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</div>
  </div>
);

export const PerfPanel = ({ env, curve, curveNote, curveEmpty, focal, focalCl, focalSub, keyStats = [], secondaries }) => {
  // Curve is green when the book is up over the displayed window, red when down.
  const last = curve && curve.length ? curve[curve.length - 1].equity : null;
  const curveColor = last == null ? '#94a3b8' : last >= 0 ? '#34d399' : '#f87171';
  return (
  <Panel title={<>Performance <EnvChip env={env} /></>} action={
    <span className="text-[11px] text-slate-500">{curveNote}</span>
  }>
    <div className="px-4 pt-3 pb-1">
      <div className="text-[11px] uppercase tracking-wider text-slate-400">{focal.label}</div>
      <div className={`font-mono text-[30px] font-bold leading-none mt-1 ${focalCl}`} style={{ fontVariantNumeric: 'tabular-nums' }} title={focal.tip}>
        {focal.value}
      </div>
      {focalSub && <div className="text-[12px] text-slate-400 mt-1.5">{focalSub}</div>}
    </div>
    {keyStats.length > 0 && (
      <div className="grid grid-cols-3 gap-3 px-4 py-2.5 border-t border-white/[0.05]">
        {keyStats.map(s => <BigStat key={s.label} {...s} />)}
      </div>
    )}
    <div className="grid grid-cols-3 gap-3 px-4 py-2.5 border-t border-white/[0.05]">
      {secondaries.map(s => <Stat key={s.label} {...s} />)}
    </div>
    <div className="border-t border-white/[0.05] pt-1.5">
      <EquityCurve data={curve} color={curveColor} height={170} emptyLabel={curveEmpty} />
    </div>
  </Panel>
  );
};

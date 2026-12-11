// Command center — shared presentational primitives. Component-only exports
// (plus one string constant) for react-refresh/only-export-components.

import React from 'react';
import { fmtAge } from '../../utils';
import { tsTip } from './format';
import { ENV_META } from './meta';

export const selectCl = 'bg-[#0a0d12] border border-white/[0.10] rounded px-2 py-1 text-[12px] text-slate-300';

export const LinkBtn = ({ children, onClick }) => (
  <button onClick={onClick} className="text-[12px] font-semibold text-blue-400 hover:text-blue-300">{children}</button>
);

// Panel — section headings are primary readability targets: 13px bold,
// high-contrast slate-200 (v7.1 readability pass).
export const Panel = ({ title, action, children, className = '' }) => (
  <div className={`qr-surface overflow-hidden h-full flex flex-col ${className}`}>
    <div className="flex-none flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.02]">
      <span className="text-[13px] font-bold uppercase tracking-wider text-slate-100 flex items-center gap-2">{title}</span>
      {action}
    </div>
    <div className="flex-1 min-h-0 flex flex-col">{children}</div>
  </div>
);

export const EnvChip = ({ env }) => (
  <span className="qr-chip qr-chip-slate" title={ENV_META[env].tip}>{ENV_META[env].badge}</span>
);

// Honest no-data state: an environment that lacks supported data says so
// explicitly — another environment's data is never relabeled into the gap.
export const NoData = ({ children }) => (
  <div className="px-4 py-3 text-[13px] text-slate-500">{children}</div>
);

export const AsOf = ({ ts }) => {
  if (!ts) return null;
  return <span className="font-mono text-[11px] text-slate-500 normal-case tracking-normal" title={`Payload as_of ${tsTip(ts)}`}>upd {fmtAge(ts)}</span>;
};

// Compact secondary stat: readable 11px slate-400 label, 18px value.
export const Stat = ({ label, value, valueCl = 'text-slate-100', sub, tip }) => (
  <div className="min-w-0" title={tip}>
    <div className="text-[11px] uppercase tracking-wider text-slate-400">{label}</div>
    <div className={`font-mono text-[18px] font-bold leading-tight mt-0.5 truncate ${valueCl}`} style={{ fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    {sub != null && <div className="text-[11px] text-slate-500 leading-snug mt-0.5">{sub}</div>}
  </div>
);

// Thin horizontal share bar (neutral slate; magnitude is the message).
export const HBar = ({ pct }) => (
  <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden w-full">
    <div className="h-full rounded-full bg-gradient-to-r from-slate-500/70 to-slate-300/90" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
  </div>
);

// Bilateral bar with a center zero-line: positive fills right (emerald),
// negative fills left (rose). Scale: max = the |pct| that spans a half-track.
export const HBiv = ({ pct, max = 100 }) => {
  const w = Math.min(50, Math.abs(pct) / max * 50);
  return (
    <div className="relative h-1.5 rounded-full bg-white/[0.07] overflow-hidden w-full">
      <div className="absolute inset-y-0 left-1/2 w-px bg-white/20" />
      <div className={`absolute inset-y-0 ${pct >= 0 ? 'bg-emerald-400/80' : 'bg-rose-400/80'}`}
        style={pct >= 0 ? { left: '50%', width: `${w}%` } : { right: '50%', width: `${w}%` }} />
    </div>
  );
};

export const PageBtn = ({ disabled, onClick, children }) => (
  <button disabled={disabled} onClick={onClick}
    className="px-2.5 py-1 text-[12px] font-semibold rounded border border-white/[0.10] text-slate-300 hover:bg-white/[0.06] disabled:opacity-40 disabled:hover:bg-transparent disabled:cursor-default">
    {children}
  </button>
);

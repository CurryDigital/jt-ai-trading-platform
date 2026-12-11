// Command center — ROW 2A STRATEGY PERFORMANCE. One compact row per
// strategy, split ACTIVE (open holdings) vs HISTORICAL (closed ledger only).
// Realized P&L comes from the authoritative full-ledger aggregate
// (/api/execution/strategy-pnl) — never from a truncated trades page.
// Contribution is a percentage ONLY when the book unrealized total is a
// meaningful positive base; otherwise the signed currency contribution shows.

import React, { useMemo } from 'react';
import { fmtKCcy, pnlCl } from '../../utils';
import { Panel, EnvChip, NoData, HBiv, LinkBtn } from './shared';
import { sK, sCcy, WIN_LABEL } from './format';
import { buildStrategyRows, contribution } from './aggregate';

const StratRow = ({ g, defCcy, totalUn, onSelectStrategy }) => {
  const contrib = g.unN > 0 ? contribution(g.unreal, totalUn) : { mode: 'none' };
  return (
    <tr className="border-t border-white/[0.05] text-[13px] leading-5 hover:bg-white/[0.02]">
      <td className="px-4 py-1.5 max-w-[220px] truncate" title={g.name ? `${g.name} — open strategy detail` : 'No strategy attribution for these rows'}>
        {g.id ? (
          <button onClick={() => onSelectStrategy?.(g.id)}
            className="text-[12px] font-bold text-slate-200 hover:text-blue-300 hover:underline underline-offset-2 decoration-blue-400/50 transition-colors truncate max-w-full text-left" title={`${g.name} — open strategy detail`}>
            {g.name}
          </button>
        ) : (
          <span className="text-[12px] font-bold text-slate-200">{g.name || 'Unattributed'}</span>
        )}
      </td>
      <td className="px-3 py-1.5 text-right font-mono text-slate-300">{g.open}</td>
      <td className="px-3 py-1.5 text-right font-mono text-slate-300">{g.mvN > 0 ? fmtKCcy(g.mv, defCcy) : '—'}</td>
      <td className={`px-3 py-1.5 text-right font-mono font-bold ${g.unN > 0 ? pnlCl(g.unreal) : 'text-slate-600'}`}>{g.unN > 0 ? sK(g.unreal) : '—'}</td>
      <td className={`px-3 py-1.5 text-right font-mono ${g.realized != null ? pnlCl(g.realized) : 'text-slate-600'}`}
        title={g.closed != null ? `${g.closed} closed trades · all-time realized (full-ledger aggregate)${g.ytdRealized != null ? ` · YTD ${sK(g.ytdRealized)}` : ''}` : 'No closed trades for this strategy in the ledger'}>
        {g.realized != null ? sK(g.realized) : '—'}
      </td>
      <td className="px-3 py-1.5 w-[110px]">
        {contrib.mode === 'pct' ? (
          <span className="flex items-center gap-1.5" title="Unrealized contribution: strategy unrealized ÷ book unrealized (open positions)">
            <span className="w-[72px]"><HBiv pct={contrib.pct} max={100} /></span>
            <span className={`font-mono text-[11px] ${pnlCl(contrib.pct)}`}>{contrib.pct >= 0 ? '+' : ''}{contrib.pct.toFixed(0)}%</span>
          </span>
        ) : contrib.mode === 'amount' ? (
          <span className={`font-mono text-[11px] ${pnlCl(contrib.amount)}`}
            title="Book unrealized total is zero, negative, or near zero — a percentage would mislead; showing the signed currency contribution instead">
            {sCcy(contrib.amount, defCcy)}
          </span>
        ) : <span className="text-slate-600">—</span>}
      </td>
    </tr>
  );
};

const SectionHead = ({ label, count }) => (
  <tr className="bg-white/[0.02]">
    <td colSpan={6} className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
      {label} <span className="font-mono font-normal">{count}</span>
    </td>
  </tr>
);

export const StrategyPanel = ({ env, rows, stratPnl, bookCumPnl, win = 'all', onWin, riskBy, defCcy, navigateToTab, onSelectStrategy, noDataText }) => {
  const groups = useMemo(() => {
    if (!rows && !stratPnl) return null;
    return buildStrategyRows({ posRows: rows || [], stratPnl, riskBy });
  }, [rows, stratPnl, riskBy]);

  // Reconciliation: Σ per-strategy realized (full-ledger aggregate) must tie
  // to the book-level cumulative realized P&L from book-overview.

  if (noDataText) return <Panel title={<>P&amp;L by Strategy <EnvChip env={env} /></>}><NoData>{noDataText}</NoData></Panel>;
  if (!groups) return <Panel title={<>P&amp;L by Strategy <EnvChip env={env} /></>}><NoData>Loading…</NoData></Panel>;

  const ACTIVE_CAP = 10, HIST_CAP = 5;
  const active = groups.active.slice(0, ACTIVE_CAP);
  const hist = groups.historical.slice(0, HIST_CAP);
  const restActive = groups.active.length - active.length;
  const restHist = groups.historical.length - hist.length;
  const restRows = [...groups.active.slice(ACTIVE_CAP), ...groups.historical.slice(HIST_CAP)];
  const restUn = restRows.reduce((s, g) => s + g.unreal, 0);
  const restRe = restRows.reduce((s, g) => s + (g.realized ?? 0), 0);
  const restN = restActive + restHist;

  return (
    <Panel title={<>P&amp;L by Strategy <EnvChip env={env} /></>} action={
      <span className="flex items-center gap-3">
        {win !== 'all' && (
          <span className="text-[11px] font-bold text-blue-300" title="Window set by the global toggle in the header — realized column shows closed trades in this window">window {WIN_LABEL[win]}</span>
        )}
        <LinkBtn onClick={() => navigateToTab('strategies')}>Strategies →</LinkBtn>
      </span>
    }>
      {groups.active.length === 0 && groups.historical.length === 0 ? (
        <NoData>Book flat — no open positions to attribute.</NoData>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead>
              <tr className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider bg-white/[0.02]">
                <th className="text-left px-4 py-1.5">Strategy</th>
                <th className="text-right px-3 py-1.5">Open</th>
                <th className="text-right px-3 py-1.5" title="Sum of market value over the strategy's open positions">Mkt value</th>
                <th className="text-right px-3 py-1.5" title="Sum of unrealized P&L over open positions">Unrealized</th>
                <th className="text-right px-3 py-1.5" title={win === 'all' ? 'Cumulative realized P&L — full closed-ledger aggregate per strategy' : `Realized P&L over the selected window (${WIN_LABEL[win]}) — closed trades by exit date`}>Realized · {win === 'all' ? 'cum' : WIN_LABEL[win]}</th>
                <th className="text-left px-4 py-1.5" title="Strategy share of book unrealized P&L — percentage only when the book total is a meaningful positive base; signed currency amount otherwise">Contrib</th>
              </tr>
            </thead>
            <tbody>
              {active.length > 0 && <SectionHead label="Holding now — strategies with open positions" count={groups.active.length} />}
              {active.map(g => <StratRow key={g.key} g={g} defCcy={defCcy} totalUn={groups.totalUn} onSelectStrategy={onSelectStrategy} />)}
              {hist.length > 0 && <SectionHead label="Closed — past strategies, no open positions" count={groups.historical.length} />}
              {hist.map(g => <StratRow key={g.key} g={g} defCcy={defCcy} totalUn={groups.totalUn} onSelectStrategy={onSelectStrategy} />)}
            </tbody>
          </table>
          {restN > 0 && (
            <div className="px-4 py-2 border-t border-white/[0.05] text-[11px] text-slate-500">
              +{restN} more strateg{restN === 1 ? 'y' : 'ies'} · unrealized Σ <span className={`font-mono ${pnlCl(restUn)}`}>{sK(restUn)}</span> · realized Σ <span className={`font-mono ${pnlCl(restRe)}`}>{sK(restRe)}</span>
            </div>
          )}
        </div>
      )}
    </Panel>
  );
};

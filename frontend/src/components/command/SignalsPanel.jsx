// Command center — ROW 1C SIGNALS: what to buy now. Top strategy-backed BUY
// candidates across markets, with the current price and 3M / YTD price moves
// (frontend-derived from silver.unified_prices chart data — labeled as such).
// SIM/PAPER only: UAT/LIVE books are not mapped to the signal universe.

import React, { useMemo } from 'react';
import { fmtK, pnlCl } from '../../utils';
import { Panel, EnvChip, NoData, LinkBtn } from './shared';
import { tsTip } from './format';
import { ENV_META, MARKET_LABEL, SCORE_TIP } from './meta';

export const SignalsPanel = ({ env, picks, positions, orders, alerts, navigateToTab }) => {
  const held = useMemo(() => new Set((positions || []).map(p => p.symbol)), [positions]);
  const pending = useMemo(() => new Set((orders || []).map(o => o.ticker)), [orders]);
  const alertN = Array.isArray(alerts) ? alerts.length : 0;

  return (
    <Panel title={<>Signals — What to Buy <EnvChip env={env} /></>} action={
      <LinkBtn onClick={() => navigateToTab('research')}>Signals →</LinkBtn>
    }>
      {alertN > 0 && (
        <button onClick={() => navigateToTab('settings')}
          className="w-full text-left px-4 py-2 text-[12px] font-semibold text-rose-300 bg-rose-500/[0.07] border-b border-rose-500/20 hover:bg-rose-500/[0.12] transition-colors"
          title="Open risk alerts need attention — go to Settings › Alerts">
          ⚠ {alertN} open risk alert{alertN === 1 ? '' : 's'} — review in Settings › Alerts
        </button>
      )}
      {(env === 'uat' || env === 'live') ? (
        <NoData>
          No signal attribution for the {ENV_META[env].badge} book — the signal universe (consumption.signal_setups) is not mapped to this environment. SIM and PAPER show their signal-driven candidates.
        </NoData>
      ) : picks == null ? (
        <NoData>Loading…</NoData>
      ) : picks.length === 0 ? (
        <NoData>No active BUY candidates across asset classes.</NoData>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider border-b border-white/[0.06]">
                <th className="text-left pl-3 pr-1 py-1.5">Ticker</th>
                <th className="text-right px-1.5 py-1.5" title={SCORE_TIP}>Score</th>
                <th className="text-right px-1.5 py-1.5">Price</th>
                <th className="text-right px-1 py-1.5">1D</th>
                <th className="text-right px-1 py-1.5">3M</th>
                <th className="text-right pl-1 pr-3 py-1.5">YTD</th>
              </tr>
            </thead>
            <tbody>
              {picks.map((p, i) => {
                const isHeld = held.has(p.ticker);
                const hasPending = pending.has(p.ticker);
                return (
                  <tr key={`${p.market}-${p.ticker}`} className="border-t border-white/[0.04] hover:bg-white/[0.02] transition-colors"
                    title={`#${i + 1} · ${p.name || MARKET_LABEL[p.market] || p.market}${p.strategyName ? ` · ${p.strategyName}` : ''} — BUY backed by ${p.backing || 1} strateg${(p.backing || 1) === 1 ? 'y' : 'ies'}${p.reason ? ` — ${p.reason}` : ''}${p.signalDate ? ` · signal ${tsTip(p.signalDate)}` : ''}`}>
                    <td className="pl-3 pr-1 py-1.5">
                      <span className="font-mono text-[12px] font-bold text-white">{p.ticker}</span>
                      {p.backing > 1 && <span className="ml-1 text-[9px] font-bold text-emerald-300" title={`${p.backing} strategies back this signal`}>×{p.backing}</span>}
                      {isHeld && <span className="ml-1 text-[9px] font-bold text-slate-500" title="Already held in this book">held</span>}
                      {!isHeld && hasPending && <span className="ml-1 text-[9px] font-bold text-slate-500" title="A working order exists for this ticker">pending</span>}
                    </td>
                    <td className="px-1.5 py-1.5 text-right">
                      <span className="font-mono text-[12px] font-bold text-slate-100">{p.potential != null ? p.potential.toFixed(0) : '—'}</span>
                      <span className="block h-0.5 mt-0.5 rounded bg-white/[0.06] overflow-hidden">
                        <span className="block h-full bg-emerald-400/70" style={{ width: `${Math.max(0, Math.min(100, p.potential ?? 0))}%` }} />
                      </span>
                    </td>
                    <td className="px-1.5 py-1.5 text-right font-mono text-[11px] text-slate-300">{p.price != null ? fmtK(p.price) : '—'}</td>
                    <td className={`px-1 py-1.5 text-right font-mono text-[10px] whitespace-nowrap ${p.changePct != null ? pnlCl(p.changePct) : 'text-slate-600'}`}>{p.changePct != null ? `${p.changePct >= 0 ? '+' : ''}${p.changePct.toFixed(1)}%` : '—'}</td>
                    <td className={`px-1 py-1.5 text-right font-mono text-[10px] whitespace-nowrap ${p.m3Pct != null ? pnlCl(p.m3Pct) : 'text-slate-600'}`}>{p.m3Pct != null ? `${p.m3Pct >= 0 ? '+' : ''}${p.m3Pct.toFixed(1)}%` : '—'}</td>
                    <td className={`pl-1 pr-3 py-1.5 text-right font-mono text-[10px] whitespace-nowrap ${p.ytdPct != null ? pnlCl(p.ytdPct) : 'text-slate-600'}`}>{p.ytdPct != null ? `${p.ytdPct >= 0 ? '+' : ''}${p.ytdPct.toFixed(1)}%` : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
};

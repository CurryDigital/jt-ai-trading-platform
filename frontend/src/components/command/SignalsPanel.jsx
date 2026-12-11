// Command center — ROW 1C SIGNALS: what to buy now. Top strategy-backed BUY
// candidates across markets, with the current price and 3M / YTD price moves
// (frontend-derived from silver.unified_prices chart data — labeled as such).
// SIM/PAPER only: UAT/LIVE books are not mapped to the signal universe.

import React, { useMemo } from 'react';
import { fmtK, fmtPct, pnlCl } from '../../utils';
import { Panel, EnvChip, NoData, LinkBtn } from './shared';
import { tsTip } from './format';
import { ENV_META, MARKET_LABEL, SCORE_TIP } from './meta';

const Chg = ({ label, v }) => (
  <span className="flex items-baseline gap-1" title={`${label} price change — derived from daily closes (silver.unified_prices)`}>
    <span className="text-[10px] uppercase tracking-wider text-slate-500">{label}</span>
    <span className={`font-mono text-[11px] font-bold ${v != null ? pnlCl(v) : 'text-slate-600'}`}>
      {v != null ? fmtPct(v) : '—'}
    </span>
  </span>
);

export const SignalsPanel = ({ env, picks, positions, orders, alerts, navigateToTab }) => {
  const held = useMemo(() => new Set((positions || []).map(p => p.symbol)), [positions]);
  const pending = useMemo(() => new Set((orders || []).map(o => o.ticker)), [orders]);
  const alertN = Array.isArray(alerts) ? alerts.length : 0;

  return (
    <Panel title={<>Signals — What to Buy <EnvChip env={env} /></>} action={
      <span className="flex items-center gap-3">
        <span className="text-[11px] text-slate-500" title={SCORE_TIP}>strategy-backed buy candidates ⓘ</span>
        <LinkBtn onClick={() => navigateToTab('research')}>Signals →</LinkBtn>
      </span>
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
        <div className="divide-y divide-white/[0.05]">
          {picks.map((p, i) => {
            const isHeld = held.has(p.ticker);
            const hasPending = pending.has(p.ticker);
            return (
              <div key={`${p.market}-${p.ticker}`} className="px-4 py-2.5 hover:bg-white/[0.02] transition-colors"
                title={`${p.reason || ''}${p.signalDate ? ` · signal ${tsTip(p.signalDate)}` : ''}`}>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-slate-500 w-4 flex-none">#{i + 1}</span>
                  <span className="font-mono text-[14px] font-black text-white truncate">{p.ticker}</span>
                  <span className="flex-none text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300"
                    title={`BUY signal backed by ${p.backing || 1} strateg${(p.backing || 1) === 1 ? 'y' : 'ies'}${p.strategyName ? ` — led by ${p.strategyName}` : ''}`}>
                    Buy{p.backing > 1 ? ` · ${p.backing} strats` : ''}
                  </span>
                  {(isHeld || hasPending) && (
                    <span className="qr-chip qr-chip-slate" title={isHeld ? 'Already held in this book' : 'A working order exists for this ticker'}>
                      {isHeld ? 'held' : 'pending'}
                    </span>
                  )}
                  <span className="flex-1" />
                  <span className="flex items-baseline gap-1 flex-none" title={SCORE_TIP}>
                    <span className="font-mono text-[14px] font-bold text-slate-100">{p.potential != null ? p.potential.toFixed(0) : '—'}</span>
                    <span className="text-[10px] text-slate-500">/100</span>
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1 pl-6">
                  <span className="text-[11px] text-slate-400 truncate">{p.name || MARKET_LABEL[p.market] || p.market}{p.strategyName ? ` · ${p.strategyName}` : ''}</span>
                </div>
                <div className="flex items-center gap-x-3 gap-y-0.5 flex-wrap mt-1 pl-6">
                  <span className="font-mono text-[12px] font-bold text-slate-200" title="Latest served price">
                    {p.price != null ? fmtK(p.price) : '—'}
                  </span>
                  <Chg label="1D" v={p.changePct} />
                  <Chg label="3M" v={p.m3Pct} />
                  <Chg label="YTD" v={p.ytdPct} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
  );
};

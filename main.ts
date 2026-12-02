// Scalp bot for the btc-race-4h-20261201-1000 race: cbBTC on 1-minute bars, long only,
// $1,000 USDC start. Two legs, one position at a time (caps allow a single open
// position), both decided on a bar's close and filled at the next bar's open:
//
//   CORE (momentum ride, $300): buy when the close is 18 bps above the close
//   5 bars ago — a short burst that, on the 24 h dev window, tends to run on —
//   and ride it: take profit at +70 bps, stop at -20 bps, or give up after
//   90 bars. The ride is where the money comes from: the dev window trends
//   up, and a 70 bp winner pays for several small losers.
//
//   FILLER (dip scalp, $100): when flat and the core is quiet, buy a dip of
//   12 bps below the 5-bar EMA — small mean-reversion ticks that recur all
//   day — and flip it fast: take profit at +20 bps, stop at -15 bps, or out
//   after 10 bars. The filler is not there to make money; it keeps the bot
//   trading near one round trip per 12 bars so the race's 20-trade bar is
//   reachable in a normal 4-hour block, at a small cost the core funds.
//
// Sizing is small on purpose: a $300 buy moves its own price ~4 bps against
// the ~$750k pool depth, a $100 buy ~1 bp, so a full round trip costs about
// 15-19 bps instead of the ~26 bps a $1,000 all-in trade pays. Every trade
// still clears the $100 minimum buy.
//
// Deterministic: decisions are pure functions of the bars seen (float64 EMA);
// no clock, no network, no files, no randomness. Position state (entry price,
// which leg, bars held) is learned only from the harness's own fill reports,
// so a rejected order can never leave the bot believing it holds something.

import { runBars, type BarsState, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const MAX_SLIPPAGE_BPS = 100; // 1% past the close the order was decided on
const MIN_BUY = 100_000_000n; // $100 in USDC raw units (6 decimals)
const PRICE_SCALE = 100000; // 10^5: bar prices are in 1e-5 USDC

// Core leg.
const CORE_LOOK = 5;
const CORE_RISE_BPS = 18; // close 18 bps above the close 5 bars ago
const CORE_SIZE = 300_000_000n; // $300
const CORE_TP_BPS = 70;
const CORE_SL_BPS = 20;
const CORE_MAX_HOLD = 90;

// Filler leg.
const FILL_EMA_BARS = 5;
const FILL_DIP_BPS = 12; // close 12 bps below the 5-bar EMA
const FILL_SIZE = 100_000_000n; // $100
const FILL_TP_BPS = 20;
const FILL_SL_BPS = 15;
const FILL_MAX_HOLD = 10;

const closes: number[] = [];
let ema5: number | null = null;
/** Fill price of the open position, in USDC, or null when flat. */
let entryPx: number | null = null;
/** Bars held of the open position. */
let held = 0;
/** Which leg opened the position. */
let leg: 'core' | 'fill' | null = null;

function emaAlpha(n: number): number {
  return 2 / (n + 1);
}

await runBars({
  onBatch(state: BarsState, batch) {
    const bar = batch.bars.find((b) => b.symbol === SYMBOL);
    if (bar !== undefined) {
      const c = Number(bar.c) / PRICE_SCALE;
      closes.push(c);
      const a = emaAlpha(FILL_EMA_BARS);
      ema5 = ema5 === null ? c : a * c + (1 - a) * ema5;
    }
    // Learn position state only from fills the harness reports.
    for (const f of batch.fills) {
      if (f.symbol !== SYMBOL || f.status !== 'filled') continue;
      if (f.side === 'buy') {
        entryPx = Number(f.price) / PRICE_SCALE;
        held = 0;
        // Core buys are $300, filler buys $100: the fill's notional tells them apart.
        leg = BigInt(f.notional_quote_units) >= 200_000_000n ? 'core' : 'fill';
      } else {
        entryPx = null;
        held = 0;
        leg = null;
      }
    }
    if (state.warmingUp || bar === undefined) return [];
    const heldPos = state.positions.get(SYMBOL);
    const close = Number(bar.c) / PRICE_SCALE;
    const orders: (SellInput | BuyInput)[] = [];

    if (heldPos !== undefined) {
      // Holding: exit by the open leg's rules; never open a second position.
      if (entryPx !== null && leg !== null) {
        const tp = leg === 'core' ? CORE_TP_BPS : FILL_TP_BPS;
        const sl = leg === 'core' ? CORE_SL_BPS : FILL_SL_BPS;
        const maxHold = leg === 'core' ? CORE_MAX_HOLD : FILL_MAX_HOLD;
        if (
          close >= entryPx * (1 + tp / 10000) ||
          close <= entryPx * (1 - sl / 10000) ||
          held >= maxHold
        ) {
          orders.push({ side: 'sell', symbol: SYMBOL, qty: heldPos.qty, max_slippage_bps: MAX_SLIPPAGE_BPS });
          return orders;
        }
        held++;
      }
      return orders;
    }

    // Flat: core momentum first, filler dip second.
    const n = closes.length;
    if (n > CORE_LOOK) {
      const rise = closes[n - 1] / closes[n - 1 - CORE_LOOK] - 1;
      if (rise * 10000 >= CORE_RISE_BPS) {
        let size = CORE_SIZE;
        if (size > state.cash) size = state.cash;
        const room = state.weightRoom(SYMBOL);
        if (size > room) size = room;
        if (size >= MIN_BUY) {
          orders.push({ side: 'buy', symbol: SYMBOL, notional_quote_units: size, max_slippage_bps: MAX_SLIPPAGE_BPS });
          return orders;
        }
      }
    }
    if (ema5 !== null && close < ema5 * (1 - FILL_DIP_BPS / 10000)) {
      let size = FILL_SIZE;
      if (size > state.cash) size = state.cash;
      const room = state.weightRoom(SYMBOL);
      if (size > room) size = room;
      if (size >= MIN_BUY) {
        orders.push({ side: 'buy', symbol: SYMBOL, notional_quote_units: size, max_slippage_bps: MAX_SLIPPAGE_BPS });
      }
    }
    return orders;
  },
});

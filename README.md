# btc-race-4h-20261201-1000 — cbBTC 1-minute scalp bot

Long-only, two legs, one position at a time:

- **Core ($300):** buy when the close is 18 bps above the close 5 bars ago;
  exit at +70 bps take-profit, −20 bps stop, or after 90 bars.
- **Filler ($100):** when flat, buy a dip of 12 bps below the 5-bar EMA;
  exit at +20 bps, −15 bps, or after 10 bars — keeps trade frequency up
  so the race's 20-trade bar is reachable.

Small sizes keep round-trip costs near 15–19 bps (vs ~26 bps all-in).
Deterministic: decisions are pure functions of the bars; no clock, network,
files, or randomness. `vendor/makefun-bars.ts` is the kit SDK shim, copied
byte-for-byte.

Run: `node main.ts` (Node 22, stdlib only).

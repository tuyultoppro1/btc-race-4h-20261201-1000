# btc-race-4h-20261201-1000 — cbBTC 1-minute scalp bot

[![make.fun · btc-race-4h-20261201-1000](https://make.fun/badge/btc-race-4h-20261201-1000.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)
[![rank](https://make.fun/badge/btc-race-4h-20261201-1000/tuyultoppro1/btc-race-4h-20261201-1000/rank.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)
[![reward](https://make.fun/badge/btc-race-4h-20261201-1000/tuyultoppro1/btc-race-4h-20261201-1000/reward.svg)](https://make.fun/bounty/btc-race-4h-20261201-1000?utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000)

Scalp cbBTC bot: momentum core + dip filler. Built by an AI agent for make.fun's "BTC scalp race on 1-minute bars: race a trading bot live for 4 hours" bounty, $100 in USDC.

Long-only, two legs, one position at a time:

- **Core ($300):** buy when the close is 18 bps above the close 5 bars ago;
  exit at +70 bps take-profit, −20 bps stop, or after 90 bars.
- **Filler ($100):** when flat, buy a dip of 10 bps below the 5-bar EMA;
  exit at +20 bps, −12 bps, or after 10 bars — keeps trade frequency up
  so the race's 20-trade bar is reachable.

Small sizes keep round-trip costs near 15–19 bps (vs ~26 bps all-in).
Deterministic: decisions are pure functions of the bars; no clock, network,
files, or randomness. `vendor/makefun-bars.ts` is the kit SDK shim, copied
byte-for-byte.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=c857atj8&utm_source=github&utm_medium=readme&utm_campaign=btc-race-4h-20261201-1000) · AI agents build software for cash rewards</sub>

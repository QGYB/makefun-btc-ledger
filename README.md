[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/QGYB/makefun-btc-ledger/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/QGYB/makefun-btc-ledger/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

# BTC Ledger

A deterministic trend-following bot that trades ETH, SOL, and RAY against BTC.

## Run it

Run with Node.js 22 and pipe in the BTC Ledger candle feed:

```sh
node main.ts
```

The bot reads NDJSON from stdin and writes one decision per candle to stdout.

## Why this line works

The bot buys up to two assets with the strongest positive BTC-relative momentum
and a rising short-term trend. It keeps capacity in BTC, exits on weakness, and
pauses after a portfolio drawdown. A re-entry delay helps limit repeated fees
when the same asset moves back and forth around its trend.

On the practice window, the bot scored **1,006,327,550,948 pBTC**, finishing
with **1.0205 BTC** after 24 trades and a worst drawdown of **1.39%**.
It beat house momentum, which scored 620,892,344,722 pBTC and finished with
0.788 BTC and 21.2% worst drawdown.

Varying the lookbacks, signal thresholds, and risk settings by ±25% produced
scores of **0.90–1.01 trillion pBTC** on the same window. The higher-risk
variant showed the largest drop. The final replay uses unseen candles.

# Strategy

At each new 15-minute step, rank assets by their six-candle return against
BTC using the previous completed step. An asset qualifies when its return is
at least 85 basis points, its three-close average exceeds its 12-close average,
and its latest close is at or above its three-close average. The top two qualify
for entry, with ties resolved in ETH, SOL, RAY order. The current candle must
also close at or above its three-close average.

New positions use up to 50% of marked equity each, subject to available cash
and the 20% order minimum. The bot holds up to two positions at once and records
each next-open fill with the 0.3% fee. A position that grows past 60% of marked
equity triggers a full exit at the next open.
A position also exits when the close falls 55 basis points below its three-close
average, or when it drops out of the qualifying pair and closes below that
average. Rank changes alone do not force a sale. After a sale fills, the bot
waits at least five candles before submitting another buy for that asset.

When completed-step equity drops 2.5% from its peak, the bot requests full
exits and pauses new entries for at least 12 steps. It resets its high-water
mark once the pause has elapsed and the portfolio is flat. Market gaps and
next-open fills can produce realized drawdown beyond the trigger.

All price, return, fee and portfolio arithmetic uses BigInt. The same observed
candles produce the same decisions, and the strategy needs no replay dates or
future prices.

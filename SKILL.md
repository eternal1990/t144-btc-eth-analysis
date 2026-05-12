---
name: t144-btc-eth-analysis
description: Use when monitoring BTC/ETH or another Binance symbol with the T-144 4H sentinel: fetch public Binance OHLCV data, compute EMA21/MA55/MA144/ATR/volume ratios, identify T-144 signals, and produce a concise read-only market brief without executing trades.
---

# T-144 BTC/ETH Analysis

## Safety Boundary

This skill is read-only. It fetches public Binance market data, computes indicators, and helps write a market brief. Do not request secrets, send Telegram messages, place trades, move funds, or broadcast on-chain transactions from this skill.

## Quick Start

Run the data layer from the package root:

```bash
npm install
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

The script prints JSON only. Interpret the JSON in the agent response or in the caller's own delivery mechanism.

## Data Contract

The script returns:

- `symbol`, `base`, `quote`, `exchange`, `timeframe`
- `current`: latest 4H candle values
- `indicators`: EMA21, MA55, MA144, ATR14, 20-period average volume, completed-candle volume ratio, distance from EMA21/MA144
- `signals`: detected T-144 signals
- `klines_summary`: recent closes and completed-candle volume ratios

Volume ratio is calculated from the previous completed 4H candle to avoid over-reading the unfinished current candle.

## Signal Meanings

- `EXTREME_DEVIATION`: price is more than 6 ATR away from MA144.
- `BULLISH_RESONANCE_STRONG`: recent moving-average compression, bullish breakout, and completed-candle volume ratio above 1.5.
- `BULLISH_RESONANCE_WEAK`: recent moving-average compression and bullish breakout, but volume confirmation is weak.
- `2B_EARLY_ENTRY`: sweep below recent lows, close back above the swept level, near MA144, and green current candle.

## Briefing Rules

When producing a report:

- State BTC and ETH separately when both are requested.
- Keep the output grounded in the JSON fields; do not invent support, resistance, or trade levels.
- Use `ALLOW`, `WATCH`, or `BLOCK` as a risk posture, not as a trading instruction.
- Mention that signals are informational if the user asks whether to trade.

Default posture:

- `ALLOW`: price above EMA21 and MA144, trend improving, and volume confirmation is present.
- `WATCH`: mixed structure, range behavior, weak volume, or price between MA144 and EMA21.
- `BLOCK`: price below MA144, strong downside volume, or clear extreme deviation risk.

For scheduled usage, see `examples/cron.example.md` and configure delivery outside the repository.

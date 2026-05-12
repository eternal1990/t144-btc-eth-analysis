# T-144 BTC/ETH Analysis

T-144 BTC/ETH Analysis 是一个已脱敏的 GitHub 包，用于只读 4H 市场哨兵分析。它拉取 Binance public OHLCV 数据，计算 EMA21、MA55、MA144、ATR14、20 周期量比，并输出 JSON 供 agent 解读。

T-144 BTC/ETH Analysis is a sanitized GitHub package for a read-only 4H market sentinel. It fetches public Binance OHLCV data, computes EMA21, MA55, MA144, ATR14, 20-period volume ratio, and emits JSON for an agent to interpret.

本仓库不包含 secrets、Telegram targets、cron IDs、wallet data 或本机私有路径。

This repository does not include secrets, Telegram targets, cron IDs, wallet data, or private local paths.

## Install

安装依赖：

Install dependencies:

```bash
npm install
```

## Usage

运行 BTC / ETH 4H 数据采集：

Run BTC / ETH 4H data collection:

```bash
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

快捷命令：

Shortcuts:

```bash
npm run sample:btc
npm run sample:eth
```

## Output Shape

脚本只输出 JSON，不发送消息、不执行交易、不修改仓位。

The script only prints JSON. It does not send messages, execute trades, or manage positions.

```json
{
  "timestamp": "2026-05-12T18:30:07.848Z",
  "exchange": "binance",
  "symbol": "BTC/USDT",
  "base": "BTC",
  "quote": "USDT",
  "timeframe": "4h",
  "current": {
    "time": "2026-05-12T16:00:00.000Z",
    "price": 80499.99,
    "open": 80336.01,
    "high": 80593.06,
    "low": 79843.59,
    "volume": 2174.35777
  },
  "indicators": {
    "ema21": 80913.64,
    "ma55": 80692.78,
    "ma144": 78491.45,
    "atr": 736.47,
    "avgVol20": 1938.94,
    "volRatio": 1.65,
    "pctFromMA144": 2.56,
    "pctFromEMA21": -0.51
  },
  "signals": [],
  "klines_summary": {
    "last5_closes": [81058.8, 80865.4, 80784.87, 80336.01, 80499.99],
    "last5_completed_vol_ratios": [0.67, 1.04, 0.98, 1.06, 1.65]
  },
  "clustered": false
}
```

## Signals

- `EXTREME_DEVIATION`: 价格距离 MA144 超过 6 ATR；price is more than 6 ATR away from MA144.
- `BULLISH_RESONANCE_STRONG`: 近期均线密集后多头突破，且已完成 K 线量能确认；recent moving-average compression, bullish breakout, and completed-candle volume confirmation.
- `BULLISH_RESONANCE_WEAK`: 近期均线密集后多头突破，但量能确认不足；recent moving-average compression and bullish breakout without strong volume.
- `2B_EARLY_ENTRY`: 跌破近期低点后收回，并靠近 MA144；sweep and reclaim near MA144.

## Verification

发布前建议运行：

Recommended checks before publishing:

```bash
npm run check
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

## Notes

本包仅用于信息分析。它不下单、不发消息、不管理仓位。cron 和 delivery target 应在仓库外部配置。

This package is informational only. It does not place trades, send messages, or manage positions. Configure cron and delivery targets outside the repository.

# T-144 防线协议 / T-144 Protocol

## 中文版本

**T-144 防线协议 (T-144 Protocol)** 是一套基于 4 小时 (4H) 级别、以 144 周期均线为绝对防御底线的量化监控策略。它摒弃频繁短线交易，像哨兵一样在后台过滤噪音，只在“极度危险”或“确定性极高”的战机出现时发出预警。

这个 GitHub 包是该协议的已脱敏、只读数据层实现：它拉取 Binance public OHLCV 数据，计算 EMA21、MA55、MA144、ATR14、20 周期量比，并输出 JSON 供 agent 或上层调度系统解读。

本仓库不包含私有配置、本机身份标识、wallet data 或本机私有路径。本包不下单、不发消息、不管理仓位；所有输出仅供信息分析。

### 核心战术参数

监控级别：

- `4h` K 线图

三维防线：

- `EMA21`：先锋线，敏锐反映短期成本拐头
- `MA55`：中军线，中期波段支撑/阻力
- `MA144`：终极底线，长线多空分水岭与防守基准

过滤指标：

- `ATR14`：动态波动标尺，用真实波动幅度驯服牛市狂热
- `VMA20`：共识确认标尺，用 20 周期平均成交量识别资金是否真正下场

### 四大核心监控模块

系统实时滚动拉取数据，并按优先级识别以下状态：

1. `EXTREME_DEVIATION`：动态风控警报

当前价格与 `MA144` 的距离超过 4H 常规波动 `ATR14` 的 6 倍。它用于识别“人性之极”：无论是向上狂暴拉升还是向下瀑布杀跌，一旦偏离底线超过动态极限，市场都可能面临均线引力带来的剧烈回归风险。

2. `clustered`：火药桶蓄势

回溯最近 10 根 K 线，如果 `EMA21`、`MA55`、`MA144` 的极值离散度被压缩在 2.5% 以内，说明长中短期资金在狭窄空间内完成充分换手，市场成本高度收敛。这不是直接交易信号，而是进入高战备状态。

3. `BULLISH_RESONANCE_STRONG` / `BULLISH_RESONANCE_WEAK`：爆量共振

该模块识别均线密集后的右侧突破。核心条件是近期出现过均线密集，当前价格站上三条均线，`EMA21` 向上发散，并由已完成 K 线的量能确认。如果量比超过 1.5，记为强共振；如果没有量能确认，记为弱共振。

4. `2B_EARLY_ENTRY`：左侧 2B 潜伏

当前 K 线最低点击穿过去 10 根 K 线前低，但实体收盘重新站回前低之上，并且价格贴近 `MA144` 核心防线。它用于识别假跌破后的流动性清扫和回收结构。

### 底层交易哲学

- 不预测，只跟随：不猜顶底，只在均线密集后的破局点等待方向。
- 由防守决定进攻：任何风险姿态都必须依托 `MA144` 这条防守基准，先知道代价，再谈仓位。
- 动态适应：用 `ATR14` 替代死板百分比，让风控在狂暴牛市和沉闷震荡市中都保留弹性。

### 安装

```bash
npm install
```

### 用法

```bash
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

快捷命令：

```bash
npm run sample:btc
npm run sample:eth
```

### 输出结构

脚本只输出 JSON：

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

### 验证

```bash
npm run check
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

## English Version

**T-144 Protocol** is a 4-hour quantitative monitoring framework that treats the 144-period moving average as the absolute defensive line. It avoids frequent short-term trading and works like a background sentinel: filter noise, monitor structure, and alert only when risk becomes extreme or when a high-conviction setup appears.

This GitHub package is a sanitized, read-only data-layer implementation of the protocol. It fetches public Binance OHLCV data, computes EMA21, MA55, MA144, ATR14, and 20-period volume ratio, then emits JSON for an agent or scheduler to interpret.

This repository does not include private configuration, local identifiers, wallet data, or private local paths. It does not place trades, send messages, or manage positions. All outputs are informational only.

### Tactical Parameters

Timeframe:

- `4h` candles

Three defensive lines:

- `EMA21`: the scout line, sensitive to short-term cost-basis turns
- `MA55`: the middle line, used for medium-term swing support or resistance
- `MA144`: the final defensive line, used as the long-term bull/bear boundary and risk baseline

Filters:

- `ATR14`: dynamic volatility gauge for adapting to different market regimes
- `VMA20`: 20-period average volume for confirming whether real participation is present

### Four Monitoring Modules

The system continuously fetches market data and evaluates the following states:

1. `EXTREME_DEVIATION`: dynamic risk alert

Triggered when the distance between current price and `MA144` is greater than 6 times the current 4H `ATR14`. It identifies an extreme market state: either a violent upside move or a panic selloff that has moved too far away from the defensive baseline.

2. `clustered`: compressed moving-average structure

Triggered when the dispersion between `EMA21`, `MA55`, and `MA144` is compressed within 2.5% during the latest 10 candles. This marks a cost-basis convergence zone, often seen before larger directional moves. It is not a direct trade signal; it is a readiness state.

3. `BULLISH_RESONANCE_STRONG` / `BULLISH_RESONANCE_WEAK`: breakout resonance

This module detects a right-side breakout after moving-average compression. The setup requires recent clustering, price above all three moving averages, an upward `EMA21`, and completed-candle volume confirmation. If volume ratio is above 1.5, the signal is strong; otherwise it is weak.

4. `2B_EARLY_ENTRY`: left-side 2B reclaim

Triggered when the current candle sweeps below the previous 10-candle low, closes back above that level, forms a green candle, and remains near `MA144`. It is designed to identify false breakdowns and liquidity sweeps near the main defensive line.

### Trading Philosophy

- Follow, do not predict: avoid guessing tops and bottoms; wait for direction after compression.
- Defense defines offense: every risk posture must reference `MA144` as the defensive baseline.
- Adapt dynamically: use `ATR14` instead of fixed percentages so risk logic adjusts across high-volatility and low-volatility regimes.

### Install

```bash
npm install
```

### Usage

```bash
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

Shortcuts:

```bash
npm run sample:btc
npm run sample:eth
```

### Output Shape

The script prints JSON only:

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

### Verification

```bash
npm run check
node scripts/t144_data.js BTC/USDT
node scripts/t144_data.js ETH/USDT
```

#!/usr/bin/env node
'use strict';

const ccxt = require('ccxt');
const { SMA, EMA, ATR } = require('technicalindicators');

const DEFAULT_SYMBOL = 'BTC/USDT';
const EXCHANGE_ID = 'binance';
const TIMEFRAME = '4h';
const LIMIT = 200;
const WINDOW = 20;

function normalizeSymbol(input) {
  const symbol = (input || DEFAULT_SYMBOL).trim().toUpperCase();
  if (!/^[A-Z0-9]+\/[A-Z0-9]+(?::[A-Z0-9]+)?$/.test(symbol)) {
    throw new Error(`Invalid symbol "${input}". Expected format like BTC/USDT or ETH/USDT.`);
  }
  return symbol;
}

function finiteNumber(value, label) {
  if (!Number.isFinite(value)) {
    throw new Error(`Indicator ${label} is not finite. Try increasing the OHLCV limit.`);
  }
  return value;
}

function alignKlines(ohlcv, indicators) {
  const { ema21, ma55, ma144, atr14, avgVol20 } = indicators;
  if (ohlcv.length < LIMIT || ma144.length < WINDOW || atr14.length < WINDOW) {
    throw new Error(`Not enough OHLCV data. Need ${LIMIT} candles with at least ${WINDOW} aligned candles.`);
  }

  const aligned = [];
  for (let offset = WINDOW - 1; offset >= 0; offset -= 1) {
    const candle = ohlcv[ohlcv.length - 1 - offset];
    const item = {
      time: new Date(candle[0]).toISOString(),
      open: candle[1],
      high: candle[2],
      low: candle[3],
      close: candle[4],
      volume: candle[5],
      ema21: finiteNumber(ema21[ema21.length - 1 - offset], 'ema21'),
      ma55: finiteNumber(ma55[ma55.length - 1 - offset], 'ma55'),
      ma144: finiteNumber(ma144[ma144.length - 1 - offset], 'ma144'),
      atr: finiteNumber(atr14[atr14.length - 1 - offset], 'atr14'),
      avgVol20: finiteNumber(avgVol20[avgVol20.length - 1 - offset], 'avgVol20')
    };
    aligned.push(item);
  }
  return aligned;
}

function detectSignals(klines) {
  const current = klines[klines.length - 1];
  const previous = klines[klines.length - 2];
  const lastClosed = previous;
  const signals = [];

  const distMA144 = Math.abs(current.close - current.ma144);
  if (distMA144 > current.atr * 6) {
    signals.push('EXTREME_DEVIATION');
  }

  const clustered = klines.slice(-10).some((kline) => {
    const maxMA = Math.max(kline.ema21, kline.ma55, kline.ma144);
    const minMA = Math.min(kline.ema21, kline.ma55, kline.ma144);
    return minMA > 0 && (maxMA - minMA) / minMA < 0.025;
  });

  const bullishBreakout =
    current.close > current.ema21 &&
    current.close > current.ma55 &&
    current.close > current.ma144 &&
    current.ema21 > previous.ema21;

  const volSurge = lastClosed.volume > lastClosed.avgVol20 * 1.5;
  if (clustered && bullishBreakout) {
    signals.push(volSurge ? 'BULLISH_RESONANCE_STRONG' : 'BULLISH_RESONANCE_WEAK');
  }

  const past10Lows = klines.slice(-11, -1).map((kline) => kline.low);
  const minLow = Math.min(...past10Lows);
  const nearMA144 = Math.abs(current.close - current.ma144) / current.ma144 < 0.02;
  if (current.low < minLow && current.close > minLow && nearMA144 && current.close > current.open) {
    signals.push('2B_EARLY_ENTRY');
  }

  return { signals, clustered };
}

async function fetchMarketData(symbol) {
  const exchange = new ccxt[EXCHANGE_ID]({ enableRateLimit: true });
  const ohlcv = await exchange.fetchOHLCV(symbol, TIMEFRAME, undefined, LIMIT);
  if (!Array.isArray(ohlcv) || ohlcv.length < LIMIT) {
    throw new Error(`Binance returned ${ohlcv ? ohlcv.length : 0} candles; expected ${LIMIT}.`);
  }

  const highs = ohlcv.map((candle) => candle[2]);
  const lows = ohlcv.map((candle) => candle[3]);
  const closes = ohlcv.map((candle) => candle[4]);
  const volumes = ohlcv.map((candle) => candle[5]);

  const indicators = {
    ema21: EMA.calculate({ period: 21, values: closes }),
    ma55: SMA.calculate({ period: 55, values: closes }),
    ma144: SMA.calculate({ period: 144, values: closes }),
    atr14: ATR.calculate({ high: highs, low: lows, close: closes, period: 14 }),
    avgVol20: SMA.calculate({ period: 20, values: volumes })
  };

  return alignKlines(ohlcv, indicators);
}

function buildOutput(symbol, klines) {
  const [base, quote] = symbol.split('/');
  const current = klines[klines.length - 1];
  const previous = klines[klines.length - 2];
  const lastClosed = previous;
  const { signals, clustered } = detectSignals(klines);

  return {
    timestamp: new Date().toISOString(),
    exchange: EXCHANGE_ID,
    symbol,
    base,
    quote: quote.split(':')[0],
    timeframe: TIMEFRAME,
    current: {
      time: current.time,
      price: current.close,
      open: current.open,
      high: current.high,
      low: current.low,
      volume: current.volume
    },
    indicators: {
      ema21: current.ema21,
      ma55: current.ma55,
      ma144: current.ma144,
      atr: current.atr,
      avgVol20: lastClosed.avgVol20,
      volRatio: lastClosed.volume / lastClosed.avgVol20,
      pctFromMA144: ((current.close - current.ma144) / current.ma144) * 100,
      pctFromEMA21: ((current.close - current.ema21) / current.ema21) * 100
    },
    signals,
    klines_summary: {
      last5_closes: klines.slice(-5).map((kline) => kline.close),
      last5_completed_vol_ratios: klines
        .slice(-6, -1)
        .map((kline) => Number((kline.volume / kline.avgVol20).toFixed(2)))
    },
    clustered
  };
}

async function main() {
  const symbol = normalizeSymbol(process.argv[2]);
  const klines = await fetchMarketData(symbol);
  console.log(JSON.stringify(buildOutput(symbol, klines), null, 2));
}

main().catch((error) => {
  console.error(`T144_DATA_ERROR: ${error.message}`);
  process.exit(1);
});

export const BAND_RULES = { greenPct: 3, yellowPct: 10 };

const POOL_FEE = 0.0025;

export const poolBuyCostUsd = (valueUsd, liquidityUsd, fee = POOL_FEE) => {
  const reserve = liquidityUsd / 2;
  if (!(valueUsd > 0) || !(reserve > 0) || valueUsd >= reserve * 0.9) return null;
  return (valueUsd * reserve) / (reserve - valueUsd) / (1 - fee);
};

export const poolSellProceedsUsd = (valueUsd, liquidityUsd, fee = POOL_FEE) => {
  const reserve = liquidityUsd / 2;
  if (!(valueUsd > 0) || !(reserve > 0)) return null;
  return ((valueUsd * (1 - fee)) * reserve) / (reserve + valueUsd * (1 - fee));
};

export const priceBand = (giveUsd, getUsd, rules = BAND_RULES) => {
  if (!(giveUsd > 0) || !(getUsd > 0)) return { level: 'unknown', deviationPct: null, favours: null };
  const deviationPct = (Math.abs(giveUsd - getUsd) / Math.max(giveUsd, getUsd)) * 100;
  const level = deviationPct <= rules.greenPct ? 'green' : deviationPct <= rules.yellowPct ? 'yellow' : 'red';
  const favours = deviationPct < 0.01 ? 'even' : getUsd > giveUsd ? 'maker' : 'taker';
  return { level, deviationPct, favours };
};

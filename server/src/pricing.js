// Price band: compares the two sides of an offer at CoinGecko prices (draft section 6).
// Within 3%: green. 3 to 10%: yellow (taker confirms). Over 10%: red (taker types the amount again).

export const BAND_RULES = { greenPct: 3, yellowPct: 10 };

/**
 * @param giveUsd value of what the maker gives (= what the taker receives)
 * @param getUsd  value of what the maker gets  (= what the taker pays)
 * @returns { level, deviationPct, favours } — favours is 'maker' | 'taker' | 'even'
 */
export const priceBand = (giveUsd, getUsd, rules = BAND_RULES) => {
  if (!(giveUsd > 0) || !(getUsd > 0)) return { level: 'unknown', deviationPct: null, favours: null };
  const deviationPct = (Math.abs(giveUsd - getUsd) / Math.max(giveUsd, getUsd)) * 100;
  const level = deviationPct <= rules.greenPct ? 'green' : deviationPct <= rules.yellowPct ? 'yellow' : 'red';
  const favours = deviationPct < 0.01 ? 'even' : getUsd > giveUsd ? 'maker' : 'taker';
  return { level, deviationPct, favours };
};

export const SAFETY_RULES = {
  maxTop10Pct: 50,
  minLiquidityUsd: 10_000,
  minPoolAgeDays: 7,
};

export const TRUSTED_QUOTES = new Set([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
]);

export const trustedPools = (mint, pools) =>
  pools.filter(p => {
    const other = p.baseMint === mint ? p.quoteMint : p.baseMint;
    return other !== mint && TRUSTED_QUOTES.has(other);
  });

const DAY_MS = 24 * 60 * 60 * 1000;
const RANK = { green: 0, yellow: 1, red: 2 };

export const isListed = info => Boolean(info.coinId && info.gtVerified);

export const assessToken = (info, allPools, rules = SAFETY_RULES) => {
  const listed = isListed(info);
  const pools = trustedPools(info.address, allPools);
  const checks = [];
  const add = (id, level, value) => checks.push({ id, level, value });

  if (info.isHoneypot === 'yes') add('honeypot', 'red', true);

  for (const [id, state] of [
    ['mintAuthority', info.mintAuthority],
    ['freezeAuthority', info.freezeAuthority],
  ]) {
    if (state === 'yes') add(id, listed ? 'info' : 'red', true);
    else if (state === 'unknown') add(id, 'yellow', null);
    else add(id, 'green', false);
  }

  if (info.top10Pct == null) add('top10', 'yellow', null);
  else if (info.top10Pct > rules.maxTop10Pct) add('top10', listed ? 'yellow' : 'red', info.top10Pct);
  else add('top10', 'green', info.top10Pct);

  const liquidityUsd = pools.reduce((sum, p) => sum + (p.liquidityUsd ?? 0), 0);
  add('liquidity', pools.length && liquidityUsd >= rules.minLiquidityUsd ? 'green' : 'yellow', liquidityUsd);

  const created = pools.map(p => Date.parse(p.createdAt)).filter(Number.isFinite);
  const oldestPoolDays = created.length ? (Date.now() - Math.min(...created)) / DAY_MS : null;
  add('poolAge', oldestPoolDays != null && oldestPoolDays >= rules.minPoolAgeDays ? 'green' : 'yellow', oldestPoolDays);

  const level = checks.reduce((worst, c) => (RANK[c.level] > RANK[worst] ? c.level : worst), 'green');
  return { level, listed, checks, liquidityUsd, oldestPoolDays };
};

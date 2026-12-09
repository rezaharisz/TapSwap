// Tokens the app suggests first (SKR leads the picker). Mainnet mints are what CoinGecko prices.
// devnetMint is filled in once the devnet demo tokens are created (draft section 5.5): a devnet
// token has no price of its own, so it borrows the price of the mainnet token it stands for.

export const FEATURED_TOKENS = [
  { symbol: 'SKR', coinId: 'seeker', mint: 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3', devnetMint: null },
  { symbol: 'SOL', coinId: 'solana', mint: 'So11111111111111111111111111111111111111112', devnetMint: null },
  { symbol: 'USDC', coinId: 'usd-coin', mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', devnetMint: null },
  { symbol: 'BONK', coinId: 'bonk', mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', devnetMint: null },
];

/** Mainnet mint whose price a (devnet demo) mint should use; the mint itself if it is not mapped. */
export const priceMintOf = mint => FEATURED_TOKENS.find(t => t.devnetMint === mint)?.mint ?? mint;

export default {
  // How the app names itself in the wallet's connect and sign screens.
  dappIdentity: Object.freeze({
    name: 'TapSwap Coin',
    uri: 'https://tapswap-server-production.up.railway.app',
    icon: 'icon.png',
  }),

  // Offer QR payload (draft 5.2): ts:1:<offerId>:<nonce>
  qr: Object.freeze({
    prefix: 'ts',
    version: '1',
  }),

  // Safety card and price band levels, as the server returns them.
  level: Object.freeze({
    green: 'green',
    yellow: 'yellow',
    red: 'red',
    info: 'info',
    unknown: 'unknown',
  }),

  coingecko: Object.freeze({
    url: 'https://www.coingecko.com',
  }),

  storageKey: Object.freeze({
    appLanguage: 'ts_app_language',
    currency: 'ts_currency',
    onboarded: 'ts_onboarded',
  }),

  currency: Object.freeze({
    usd: 'usd',
    idr: 'idr',
  }),

  timing: Object.freeze({
    pricePollMs: 30000,
    toastMs: 2500,
  }),
};

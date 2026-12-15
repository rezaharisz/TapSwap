# TapSwap Coin

[![Tests](https://github.com/rezaharisz/TapSwap/actions/workflows/tests.yml/badge.svg)](https://github.com/rezaharisz/TapSwap/actions/workflows/tests.yml)

Face-to-face token swaps on Solana at a fair CoinGecko price, signed on two phones.

TapSwap Coin has no token of its own. It is not related to the TapSwap Telegram game or its TAPS token. The demo-SKR,
demo-USDC and demo-BONK tokens it uses on devnet are test stand-ins for the real tokens, with no value of their own
(see [Featured tokens and devnet demo tokens](#featured-tokens-and-devnet-demo-tokens)).

- **Android APK:** [download](https://github.com/rezaharisz/TapSwap/releases/download/V1.0.1-2/TapSwapCoin-1.0.0-2.apk)
  from the [release page](https://github.com/rezaharisz/TapSwap/releases/tag/V1.0.1-2)
  (phones with arm64-v8a or armeabi-v7a; runs on devnet against the hosted server)
- **Demo video:** [watch on YouTube](https://youtu.be/InmZ7cByceI)

| Home | Make offer | Review offer | Receipt |
| ---- | ---------- | ------------ | ------- |
| ![Home](docs/home.png) | ![Make offer](docs/make-offer.png) | ![Review offer](docs/review-offer.jpg) | ![Receipt](docs/receipt.jpg) |

## Try it

1. Install the APK on an Android phone.
2. Install a Mobile Wallet Adapter wallet (Solflare, or Seed Vault Wallet on a Seeker) and switch it to devnet.
3. Open TapSwap Coin and tap **Connect with Seeker**.
4. Tap **Get demo tokens** on Home: 1,000 demo-SKR, 100 demo-USDC and 10,000,000 demo-BONK, plus 0.05 devnet SOL
   for fees when the wallet has less than 0.02 SOL. One pack per wallet per day. More devnet SOL:
   [Solana faucet](https://faucet.solana.com).
5. A swap needs two wallets on two devices: one makes the offer and shows the QR code, the other scans it.
6. Only one phone? Tap **Practice swap** on Home. The demo trader, a devnet wallet run by the server, lists three
   offers at fair CoinGecko amounts and signs its side at once, so one phone goes through review, signing and receipt.

Wallets list the demo tokens as unverified and at $0, because they are devnet mints with no market. TapSwap values each
one at the price of the real token it stands for, and Home says so next to the balance.

## How CoinGecko API is used

CoinGecko data decides every number the two people agree on. The server is the only place that holds the API key and
caches each call; the app reaches CoinGecko only through it.

- **Fair amount:** "You get" on Make offer fills in the amount worth the same as what the maker gives, at CoinGecko
  USD prices (coin prices, or GeckoTerminal onchain prices by mint for long-tail tokens with no coin page).
- **Price band:** green, yellow or red for how far an offer is from the fair price; yellow and red make the taker
  confirm.
- **Savings line:** what the same trade would cost on the token's deepest trusted pool (CoinGecko onchain pools).
- **Safety card:** honeypot flag, mint and freeze authority, top-10 holders, pool liquidity and pool age from
  CoinGecko onchain token info, holders and pools.
- **Home and history:** wallet balances in USD or IDR with 24h change; every receipt memo records both sides'
  CoinGecko values at swap time.
- **Attribution:** every screen with CoinGecko data shows the credit and opens coingecko.com.

Details: [CoinGecko](#coingecko).

## How Solana Mobile is used

- **Seeker Connect and Mobile Wallet Adapter:** the app started from Solana Mobile's `expo-kit-minimal` template and
  connects with the native "Connect with Seeker" button. Keys stay in the wallet (Seed Vault on a Seeker).
- **Two signers on two phones:** the maker's wallet signs with `signTransactions`, the taker's wallet adds its
  signature and sends with `signAndSendTransactions`, all in one atomic swap transaction.
- **Seeker verified badge:** each side sees whether the other wallet holds a Seeker Genesis Token, checked with
  `@solana-mobile/skr-genesis-token`.
- **SKR first:** SKR leads the token picker and the featured tokens.
- **Native Android:** the camera scans the QR code, and a foreground service keeps the app awake while the wallet app
  is on top.

Details: [Wallet](#wallet), [Seeker verified badge](#seeker-verified-badge).

## Project layout

- `mobile/`: the Android app (React Native, Expo). Code rules: [mobile/STRUCTURE.md](mobile/STRUCTURE.md).
- `server/`: the API. It relays CoinGecko data (the API key stays on the server), keeps the offers, and builds the
  swap transactions.

## How a swap works

One transaction, two signers. The maker's token goes to the taker and the taker's token goes to the maker, in the same
transaction, so neither side can send without receiving.

The maker cannot sign before the taker is known, because the transaction moves tokens to the taker's token account.
So the QR code comes first, and the maker signs after the taker joins:

1. **Maker** makes an offer (`POST /offers`). The server returns the offer, the QR text `ts:1:<offerId>:<nonce>` and a
   maker key.
2. **Taker** scans the QR code, reviews the offer (fair price, savings line, safety card) and joins
   (`POST /offers/:id/accept`). The server builds the transaction and returns a taker key.
3. **Maker's phone**, which polls the offer, sees the taker and asks the wallet to sign without sending
   (`signTransactions`). It posts the result to `POST /offers/:id/maker-signature`.
4. **Taker** signs and sends (`signAndSendTransactions`) and posts the signature to `POST /offers/:id/taker-signature`.
   The server sends the transaction too, because some wallets only simulate sending (Fake Wallet), and waits for
   devnet to confirm it.
5. **Both phones** show the receipt.

### Offer states

| Status                 | Meaning                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `open`                 | The maker made it and shows the QR code. Expires after 30 minutes.                                                     |
| `awaiting_maker`       | A taker scanned and joined; the server built the transaction; the maker signs it.                                      |
| `awaiting_taker`       | The maker signed; the taker signs and sends.                                                                           |
| `sending`              | The server is waiting for devnet.                                                                                      |
| `filled`               | Done; the offer holds the transaction signature.                                                                       |
| `needs_refresh`        | The transaction expired or failed. The maker refreshes it for the same taker, or reopens the offer with a new QR code. |
| `cancelled`, `expired` | Ended. A scanner gets "This offer was cancelled" or "This offer has expired".                                          |

- A blockhash lasts about a minute (150 blocks), so a built transaction is marked stale after 60 seconds and the app
  offers Refresh (`POST /offers/:id/refresh`, or `{ "reopen": true }` to drop the taker and show a new QR code).
- `POST /offers/:id/cancel` withdraws the offer.
- Changing an offer needs its key, sent in the `X-Offer-Key` header: the maker key from create, the taker key from
  accept. Without a key, `GET /offers/:id` only works with the QR nonce and only while the offer is open, so nobody
  learns the nonce from the API.
- The offer is claimed before the slow part of accepting, so a second scanner gets a clear "already taken".
- The taker's Review offer screen keeps checking the offer, so a cancel, a new QR code, an expiry or another taker
  shows up on that phone within two seconds, before anyone signs.
- The maker's phone saves the open offer and its key. If the app closes while the QR code is up, Home shows
  "Offer in progress" and opens the offer again; the saved copy clears once the offer is filled, cancelled or expired.
- Offers are short-lived by design: a face-to-face swap takes about a minute, so the server keeps offers in memory
  and lets finished ones go after two hours. The lasting record of every swap is on chain (see Transaction history).

### The transaction

Built by `server/src/swap.js`:

- **Fee payer:** the taker pays the network fee, any missing receiving token account, and the SOL amount if SOL is
  what they give.
- **Compute budget:** we always set our own. Without one, Phantom adds its own while signing, which changes the
  transaction and breaks the other signature.
- **Receipt memo:** a memo records both sides and their CoinGecko prices at that moment, for example
  `TapSwap 31GF8pn4: 1000000 demo-BONK ($1.88) for 6 demo-USDC ($5.99). Prices: CoinGecko`. The memo is the costly
  part, about 32,000 compute units for 86 characters; the budget allows for it.
- **Checks before anyone signs:** balances on both sides, then a simulation of the whole transaction.
- **Tokens:** classic SPL and Token-2022, and SOL as either side (a plain SOL transfer). Token-2022 tokens with a
  transfer fee (the receiver would get less than shown), a transfer hook (runs its own program on every transfer) or
  non-transferable are refused.
- **Amounts** travel as whole-token strings and are converted to base units exactly, without floating point.

### Transaction history

History is read from Solana itself, so it always matches what happened on chain. Every swap carries a receipt memo
(`TapSwap <offer>: <amount> <token> ($value) for <amount> <token> ($value)`), and `GET /wallet/:address/history`
finds the wallet's recent transactions with that memo. The memo gives both sides and their CoinGecko values at swap
time; the transaction's signers give the roles (the fee payer is the taker).

### Seeker verified badge

The person across the table is a stranger, so TapSwap shows a **Seeker verified** badge when their wallet holds a
Seeker Genesis Token, the token minted to each Seeker phone's owner. The maker sees it on the taker once the QR is
scanned, the taker sees it on the maker's offer, and the receipt and transaction detail keep it. The server checks
with Solana Mobile's `@solana-mobile/skr-genesis-token` package against mainnet (the token lives there; a wallet's
address is the same on every cluster) and caches each answer for ten minutes. Signing the swap already proves each
side owns their wallet, so no separate sign-in is needed. A wallet without the token simply shows no badge.

### Wallet rules for two signers

Learned from testing Fake Wallet, Phantom and Solflare on devnet:

- The first signer's wallet may change the priority fee (Solflare does). The server accepts the signed transaction
  only when nothing but the compute-budget instructions changed and the priority fee stays under 100,000 lamports.
- The second signer signs the transaction exactly as the first wallet returned it. Its wallet left the fee alone on a
  transaction that already carried a signature, so the first signature stays valid.

### The phone checks the transaction too

Before the wallet signs, the app reads the transaction the server built (`mobile/src/utils/swapCheck`) and refuses it
unless it does exactly what the screen shows:

- the taker pays the fee;
- only these programs appear: compute budget, Token and Token-2022, associated token account, System (SOL transfers),
  and Memo; a created token account is paid by the taker and owned by one of the two;
- there is exactly one transfer from maker to taker of the "give" amount and one from taker to maker of the "get"
  amount, and no other transfer.

For each token transfer the app verifies the owner, mint and amount of the receiving token account. The account's
address itself comes from the server, because deriving it needs an elliptic-curve check that the app does not ship.

Instruction data is read byte by byte (little-endian), because on Hermes `buf.subarray()` returns a plain
`Uint8Array` without Buffer's read methods.

### Demo trader (devnet)

For a swap without a second phone, the server's demo wallet keeps standing offers on devnet. The app shows them as
**Practice swap** on Home (once the wallet holds demo tokens), and `npm run test-swap` uses them to check the whole
swap path against the live API.

- `GET /demo/offers` lists them, at fair amounts from CoinGecko prices: 100 demo-SKR for demo-USDC, 10,000,000
  demo-BONK for demo-USDC, and 5 demo-USDC for demo-SKR.
- `POST /demo/offers/:id/take { taker, getAmount }`: `getAmount` is what the taker saw listed, and may differ from the
  current fair amount by up to 3% (prices move between list and take). The server makes the offer from the demo
  wallet, the taker joins it, and the server signs as maker at once, so the taker goes straight to step 4. An expired
  demo transaction is rebuilt and signed again by the server.

## Prices, price band, savings line and safety card

### CoinGecko

`server/src/coingecko.js` is the only place that holds the API key; the app gets all market data through the server.
Every response is cached per endpoint (prices and trades 30 s, pools 2 min, candles 5 min, token info and holders
10 min, search 1 h), and identical calls in flight are shared, so many phones looking at the same token cost one
CoinGecko call. Every market response carries an `attribution` field, and every screen with CoinGecko data shows the
CoinGecko credit, which opens coingecko.com in the in-app browser, per CoinGecko's attribution guide.

- Coin-level data (tokens with a CoinGecko coin page): USD and IDR price by coin id.
- Onchain (GeckoTerminal) data by mint address: price for any token with a pool, including long-tail tokens with no
  coin page; token info with security fields; top holders; pools; candles; trades.
- IDR per USD comes from CoinGecko's USDC price in both currencies.
- When the onchain price of a featured token comes back empty (seen for USDC), its coin-level price is used instead.

### Featured tokens and devnet demo tokens

`server/src/tokens.js` lists the tokens the app suggests first; SKR leads the picker. Mainnet mints are what
CoinGecko prices. A devnet token has no price of its own, so each featured token has a devnet demo token that borrows
the mainnet token's price: demo-SKR, demo-USDC and demo-BONK. SOL is native on both clusters.

Because the demo tokens are our own devnet mints, with no market of their own, wallets such as Solflare list them as
unverified and without a value. TapSwap prices each one as the mainnet token it stands for, and Home says so next to
the balance.

### Price band

Compares the two sides of an offer at CoinGecko prices (`GET /market/quote`, amounts in whole tokens):

- within 3%: green;
- 3 to 10%: yellow, and the taker confirms;
- over 10%: red, and the taker types the amount again.

The confirmation applies only when the price is against the taker.

### Savings line

What the same trade would cost on the deepest trusted pool of the token: the taker compares with buying it there, the
maker with selling it there. The model is a constant-product pool holding the pool's liquidity (both sides together)
with a 0.25% fee. Real pools (concentrated liquidity) differ, so the app says "about". Savings are shown in cents.

### Safety card

Turns CoinGecko onchain data for the token the viewer receives into green, yellow or red, plus the reasons. The
thresholds are set in one place (`SAFETY_RULES` in `server/src/safety.js`).

| Check            | Green           | Yellow                                 | Red                        |
| ---------------- | --------------- | -------------------------------------- | -------------------------- |
| Honeypot flag    |                 |                                        | flagged                    |
| Mint authority   | none            | unknown                                | active (unlisted tokens)   |
| Freeze authority | none            | unknown                                | active (unlisted tokens)   |
| Top 10 holders   | 50% or less     | unknown, or over 50% for listed tokens | over 50% (unlisted tokens) |
| Pool liquidity   | $10,000 or more | less, or no trusted pool               |                            |
| Oldest pool      | 7 days or more  | younger, or unknown                    |                            |

- **Trusted pools:** only pools paired with SOL, USDC or USDT count for liquidity and pool age. A pool against an
  unknown token can report any "liquidity" it likes (its price is made up too), so it would make a scam look safe.
  Counting every pool, USDC alone would show $51 billion of liquidity.
- **Listed tokens:** a token with its own CoinGecko coin page that CoinGecko marks as verified. Stablecoins and
  project tokens (USDC, SKR) keep a mint or freeze authority on purpose, so for a listed token an active authority is
  a blue note ("The issuer can freeze this token (normal for stablecoins)") instead of red. Unlisted tokens keep the
  strict rule.

## Server

### Setup

```sh
cd server
npm install
cp .env.example .env      # then fill it in
npm run demo-wallet       # creates the demo wallet; add `-- airdrop` for 1 devnet SOL from the faucet
npm run demo-tokens       # creates the demo mints and tops up the demo wallet's stock
npm run dev
```

| Variable             |                                                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `COINGECKO_API_KEY`  | CoinGecko Pro API key. Only the server holds it.                                                                                                                      |
| `RPC_URL`            | Devnet RPC. A Helius devnet URL, or the rate-limited public `https://api.devnet.solana.com`. Devnet-only routes (demo offers) are on when this URL contains "devnet". |
| `DEMO_WALLET_SECRET` | The demo wallet's secret key, written by `npm run demo-wallet`.                                                                                                       |
| `SEEKER_RPC_URL`     | Optional. Mainnet RPC for the Seeker Genesis Token check. Defaults to the public `https://api.mainnet-beta.solana.com`.                                                 |
| `PORT`               | Defaults to 8787. Hosts such as Railway set it.                                                                                                                       |

`server/railway.json` holds the start command and the `/health` check for Railway.

### Scripts

- `npm run check:coingecko`: checks that every CoinGecko call the app relies on works with the key, for SKR and two
  more tokens.
- `npm run demo-wallet`: creates the demo wallet if missing and shows its devnet balance.
- `npm run demo-tokens`: creates missing demo mints and tops the demo wallet up to its stock (100,000 demo-SKR,
  10,000 demo-USDC, 1,000,000,000 demo-BONK). `npm run demo-tokens -- send <address> ...` also mints a starter pack
  (1,000 demo-SKR, 100 demo-USDC, 10,000,000 demo-BONK) to each address. The demo wallet is the mint authority and
  pays all fees; there is no freeze authority, so it can mint more but never lock anyone's tokens. Decimals match the
  mainnet mints (6, 6 and 5). Mint addresses are saved to `src/devnet-tokens.json`, which is committed: they are
  public, and the server reads them. Token list and pack sizes live in `src/demoTokens.js`, shared with the
  `/demo/starter-pack` route. The route allows one pack per wallet per day and 200 packs a day in all (counted in
  memory, so a restart resets them), and stops adding SOL when the demo wallet is down to 0.2 SOL.
- `npm run test-swap` (with the server running): an end-to-end test on devnet through the HTTP API. A throwaway wallet
  gets 0.02 devnet SOL and 1,000,000 demo-BONK, then (1) makes an offer that the demo wallet takes, person to person,
  and (2) takes a standing demo offer twice: the first creates its token account, the second finds every account in
  place.

### API

| Route                                                                  |                                                                                                                             |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `GET /health`                                                          | `{ ok: true }`                                                                                                              |
| `GET /market/featured`                                                 | Featured tokens (SKR first) with USD and IDR price and 24h change.                                                          |
| `GET /market/prices?mints=a,b,c`                                       | USD and IDR price per mint; devnet demo mints are priced as their mainnet token.                                            |
| `GET /market/search`                                                   | Token search.                                                                                                               |
| `GET /market/tokens/:mint`                                             | Token header, price, safety card and trusted pools, in one call. The first pool is the one for the 24h chart and trades.    |
| `GET /market/tokens/:mint/holders`                                     | Top holders.                                                                                                                |
| `GET /market/pools/:pool/ohlcv`                                        | Candles, oldest first.                                                                                                      |
| `GET /market/pools/:pool/trades`                                       | Recent trades.                                                                                                              |
| `GET /market/quote?give=<mint>&giveAmount=1000&get=<mint>&getAmount=8` | Price band and savings line.                                                                                                |
| `GET /wallet/:address/balances`                                        | SOL and every token with a balance, SOL first, for the "you give" picker.                                                   |
| `GET /wallet/:address/history`                                         | The wallet's TapSwap swaps, newest first.                                                                                   |
| `POST /offers`                                                         | `{ maker, give: { mint, amount }, get: { mint, amount } }`                                                                  |
| `GET /offers/qr?text=...`                                              | Scanned QR text to `{ id, nonce }`, so the app doesn't need to know the format.                                             |
| `GET /offers/:id`                                                      | With a key, that side's view; otherwise the scanner's view (needs `?nonce=`).                                               |
| `POST /offers/:id/accept`                                              | `{ nonce, taker }`                                                                                                          |
| `POST /offers/:id/maker-signature`                                     | `{ transaction }`: as the maker's wallet returned it.                                                                       |
| `POST /offers/:id/taker-signature`                                     | `{ signature }` from signAndSend, or `{ transaction }` from signTransactions.                                               |
| `POST /offers/:id/refresh`                                             | `{ reopen? }`                                                                                                               |
| `POST /offers/:id/cancel`                                              |                                                                                                                             |
| `GET /demo/offers`, `POST /demo/offers/:id/take`                       | Demo counterparty (devnet only).                                                                                            |
| `POST /demo/starter-pack`                                              | `{ address }`: mints a starter pack of demo tokens to the wallet, plus 0.05 SOL if it has under 0.02 (devnet only).         |

## Mobile app

### Screens

- **Connect:** shown while no wallet is connected. The native "Connect with Seeker" button from Seeker Connect opens
  any Mobile Wallet Adapter wallet. React Native cannot measure that button, so it gets an explicit height (56).
- **Tabs: Home, Transactions and Settings.** The swap actions live on Home (Make offer, Scan offer), so a separate
  Swap tab would only repeat them. The swap screens open above the tabs, and a finished swap cannot be swiped back into
  the screen that made it.
- **Home:** the estimated balance (the wallet's tokens valued at CoinGecko prices, in USD or IDR), the wallet name and
  address, and each token with its value and 24h change. On devnet a note says that demo tokens are valued at the
  real tokens' prices. Home reloads on every visit, so a finished swap shows at once, and every 30 s while open.
  On devnet, a wallet without demo tokens sees **Get demo tokens**, which asks the server for a starter pack; once it
  holds them, **Practice swap** opens the demo trader's offers.
- **Practice swap (devnet):** the demo trader's standing offers. Picking one opens Review offer as usual; the server
  signs as maker at once, so the taker goes straight to signing. Review offer and Receipt label the other side "Demo
  trader".
- **Make offer:** "You give" lists what the wallet holds; "You get" lists the featured tokens (their demo tokens on
  devnet), then anything else the wallet holds. "You get" fills in the fair amount at CoinGecko prices; the maker can
  change it, and **Fair amount** puts it back. The price band and savings line update a moment after typing stops.
- **Show offer (maker):** shows the QR code with a countdown, follows the offer on the server, and asks the maker to
  sign once a taker joins. Leaving the screen while the offer is live (back button, gesture or Android back) asks
  first, then cancels the offer.
- **Scan offer:** a full-screen QR scanner, with the live camera or a photo from the gallery. A code that is not a
  TapSwap Coin offer shows an error and the scanner keeps going.
- **Review offer (taker):** the price band, savings line and safety card for what the taker receives. Steps: review,
  joining, waiting for the maker, signing, sending, then Receipt; retry when the wallet was closed or sending failed,
  and "maker must refresh" when the swap expired.
- **Receipt:** on both phones after a filled swap. The values are the CoinGecko prices the server wrote into the memo.
- **Transactions:** the wallet's TapSwap swaps, newest first, read from the chain, with pull to refresh.
  Tapping one opens its details (the receipt layout, plus date, role and network fee) with a link to the transaction
  on Solana Explorer.
- **Settings:** a wallet card (name, network, SOL for fees, full address with copy), a link to the wallet on Solana
  Explorer, Preferences (language and currency, each picked in a bottom sheet), and Disconnect. There is no account
  apart from the wallet, so "log out" is disconnecting it, after a confirmation.
- **WebView:** an in-app browser for the links the app shows (Solana Explorer, CoinGecko), so the user stays in the
  app. It is also available before a wallet is connected, for the CoinGecko credit on Connect. Back goes back inside
  the page first. Refresh is a header button, because pull-to-refresh works only on iOS in react-native-webview.

The app is in English and Indonesian. English is the default, also on phones set to Indonesian; Indonesian can be
chosen in Settings, and the choice is saved.

### Wallet

The user's own wallet, reached through Mobile Wallet Adapter via Seeker Connect (`mobile/src/utils/wallet`, taken from
the Solana Mobile `expo-kit-minimal` template). The key never leaves the wallet app (on a Seeker: Seed Vault), and the
app stores nothing secret. The server builds every transaction; the app only asks the wallet to sign:

- maker: `signTransactions` signs without sending, because the taker still has to sign;
- taker: `signAndSendTransactions` adds the second signature and sends.

Transactions travel between the app and the server as base64 strings. On launch the app restores an earlier
connection without opening the wallet.

The app introduces itself to the wallet with its name, the hosted server's URL and `icon.png`, which the wallet loads
from that URL (`dappIdentity` in `mobile/src/utils/constants`).

**Keeping the app awake:** while the wallet app is open on top, Android freezes TapSwap Coin about 10 seconds after it
goes to the background, and the wallet's answer then waits until the user switches back. So every call that opens the
wallet runs a foreground service (`mobile/modules/wallet-keep-alive`), started while the app is still in front.
Nested or parallel calls share one service, stopped when the last one settles. Its notification is low priority, and
without the notification permission it is not shown at all; the service still runs. On Android 14+ the service stops
itself when its short-service time runs out, as Android requires. If Android refuses to start it, the wallet request
still works and may only take longer. iOS does not need it.

### UI notes

- The app draws edge to edge. Android's navigation bar gets a solid dark strip with light buttons
  (`expo-navigation-bar` style `light`, meaning light buttons, with `enforceContrast: false`), drawn under the tab bar on the tabs and by `ScreenTemplate` on
  other screens, so content never scrolls behind it. Because the window no longer shrinks for the keyboard, bottom
  sheets pad for it themselves.
- `ScreenTemplate`: with `onBack`, the back button and title form a fixed header; without it (tab screens) the title
  is a large heading that scrolls with the page. The focused input scrolls above the keyboard, with room below it for
  hints and errors. Its content padding must be one flat object, because the keyboard-aware scroll view reads
  `paddingBottom` from it to add the keyboard height.
- `StyleSheet.absoluteFillObject` is gone in React Native 0.88: spreading it gives nothing. Use explicit absolute
  positioning.
- Bottom sheets: a thin top border plus an upward `boxShadow`, because Android's `elevation` barely shows on a top
  edge. `BottomSheetModal` does not handle Android back, so while a sheet is open, Back closes only the sheet.
- `LoadingScreen` is a Modal (its own window), because react-native-screens draws screens as native views above any
  plain sibling, so an absolute overlay would end up underneath them. Back does not dismiss it.
- `DialogModal` replaces `Alert.alert`: button 1 is the main action, button 2 an optional second action, then Close.
  `button1Loading` shows a spinner and keeps the dialog open until the work is done.
- The native splash stays up until fonts and language are loaded, and the JS splash continues it (same mark on the
  same green).
- `App.js` filters one known library warning (@gorhom/bottom-sheet passes hook dependency arrays that Reanimated 4
  ignores on native). Every other warning still shows.
- Sizes scale from an iPhone 11 width (375).

### Build

- `npm run android:setup:<staging|prod>` generates the native project for one flavor; switching flavor regenerates it
  from scratch, because the package name changes. Gradle daemons are stopped first, since they keep files in
  `android/` open on Windows. `npm run android` builds and runs it, `npm start` starts Metro for an installed build
  (`npm start -- --clear` after adding new folders), `npm run android:release` builds a release APK into `dist/`,
  with the JS bundle built in, and `npm run android:bundle` an AAB. The APK holds native code for phones only
  (arm64-v8a and armeabi-v7a), which halves the native build; it does not install on an x86 emulator, so test there
  with `npm run android`. The AAB keeps all four architectures, because Google Play sends each phone only its own.
  The server address comes from `src/Environment.js`, or `EXPO_PUBLIC_API_URL` in `.env.local`.
- **Version and build number** live in `mobile/version.json` (Android `versionName`/`versionCode`, iOS
  `version`/`buildNumber`). Change them with `npm run set-version -- 1.0.1`, `-- --bump` (build number + 1),
  `-- --build 12`, or a version and `--bump` together, then run the setup command again.
- **Release signing:** each flavor has its own key, described in `mobile/credentials/signing.properties` with the
  prefix `STAG_` or `PROD_`: `STORE_FILE` (relative to that folder), `STORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`.
  Without the file, release builds use the debug keystore. `credentials/` is git-ignored. Keep the keys safe: an app
  update must be signed with the same key.
- **CI:** the **Android CI** GitHub Actions workflow (run it from the Actions tab) builds a staging APK, prod APK or
  prod AAB, and can set a new version and/or add 1 to the build number first; it then commits `version.json` back to
  the branch. The build is kept as a run artifact (APK 7 days, AAB 14), and older builds of the same kind are
  deleted. Signing uses the repo secrets
  `<STAG|PROD>_KEYSTORE_BASE64`, `_STORE_PASSWORD`, `_KEY_ALIAS` and `_KEY_PASSWORD`, which
  `scripts/set-android-secrets.ps1` uploads from `credentials/` with the GitHub CLI; without them, the debug keystore.
- `plugins/withCmakeVersion.js` pins CMake for every native part of the Android build. CMake 3.22.1 ships ninja 1.10,
  which cannot open paths over 260 characters on Windows, and react-native-gesture-handler and
  react-native-reanimated have longer object paths. CMake 3.31 ships ninja 1.12, which honours Windows long paths
  (`LongPathsEnabled = 1`). Install that version once: Android Studio > SDK Manager > SDK Tools > CMake.
- `plugins/withWindowBackground.js` gives the app window the splash green. Android 12+ removes the system splash about
  5 s after launch, and a debug JS bundle can take longer to arrive from Metro; without this the window would show
  black in between.
- `npm run icons` renders the app icons and splash image from `src/assets/app-icons/logo-mark.js`: the mark is a coin
  with two arrows circling it, one over the top and one under the bottom, for two people swapping. The same shapes
  draw the in-app `Logo`. Output: full icons, Android adaptive foreground (inside the 66dp safe zone) and background,
  the Android 13 themed icon (alpha channel only), the splash mark and the web favicon. It also writes
  `server/public/icon.png` (256 px), which the server serves at `/icon.png` for the wallet's connect screen.

## Tests

The **Tests** workflow (`.github/workflows/tests.yml`) runs both suites on every push and pull request; each commit
shows a check, and the badge at the top shows the latest result.

- **Server** (`cd server && npm test`, Node's built-in test runner): price band and pool cost estimates, the safety
  card rules, exact amount conversion, the two-signer rules (only the priority fee may change, and only under the
  cap), the offer QR format, and price lookup (demo mints priced as mainnet tokens, the coin-price fallback; CoinGecko
  is mocked, so no key or network is needed).
- **Mobile** (`cd mobile && npm test`, Jest with `jest-expo`): the transaction check the phone runs before signing,
  against an honest swap and tampered ones (fee payer changed, wrong amount, missing or doubled side, extra transfers,
  unknown program, token accounts for strangers), plus the formatters and the QR code.

The tampered transactions are real Solana transactions built by `npm run swap-fixtures` in `server/`, which writes
`mobile/src/utils/swapCheck/fixtures.json` (the app has no Solana library to build them itself).

`npm run test-swap` in `server/` is the end-to-end check on devnet; it needs a running server and a funded demo
wallet, so it is not part of the workflow.

## Testing with Fake Wallet

The app connects to a wallet through Mobile Wallet Adapter. On an emulator, use **Fake Wallet**, Solana Mobile's
test wallet. It is not on the Play Store: build it from the
[mobile-wallet-adapter](https://github.com/solana-mobile/mobile-wallet-adapter) repository. The same steps install it
on a real Android phone.

You need the Android SDK (Android Studio), with the emulator running or a phone connected with USB debugging on.
Check with `adb devices`.

1. Clone the repository anywhere outside this project:

   ```sh
   git clone --depth 1 https://github.com/solana-mobile/mobile-wallet-adapter.git
   cd mobile-wallet-adapter/android
   ```

2. If `ANDROID_HOME` is not set, create `local.properties` in that `android` folder with the SDK path, for example:

   ```properties
   sdk.dir=C\:\\Users\\<you>\\AppData\\Local\\Android\\Sdk
   ```

3. Build and install the `v1` flavor (the current protocol; `legacy` is the old one):

   ```sh
   ./gradlew :fakewallet:installV1Debug        # Windows: gradlew.bat :fakewallet:installV1Debug
   ```

   This installs on every connected device. For one device only, build the APK and install it yourself:

   ```sh
   ./gradlew :fakewallet:assembleV1Debug
   adb -s <device-serial> install fakewallet/build/outputs/apk/v1/debug/fakewallet-v1-debug.apk
   ```

4. Open TapSwap Coin, tap **Connect with Seeker**, then **Authorize** in Fake Wallet.

Good to know:

- **New address on every connection.** Fake Wallet creates a new keypair on each authorize, so after a disconnect the
  wallet has a new address with no devnet SOL.
- **Devnet SOL** for fees: copy the address on the Home screen and request SOL from the
  [Solana faucet](https://faucet.solana.com).
- Fake Wallet approves requests without a real key. It is for testing only.
- **Fake Wallet only simulates sending.** The server sends the taker's transaction itself, so swaps still complete.

## Two devices: swapping with yourself

Each device's Fake Wallet has its own keypair, so a phone and the emulator act as two different people. One makes the
offer and shows the QR code, the other scans it. For the emulator to scan with the laptop webcam, set its back camera
to _Webcam0_ in the Android Studio Device Manager (Edit device, Advanced settings).

Both devices need to reach the same server. By default both flavors use the hosted one
(`https://tapswap-server-production.up.railway.app`, set in `mobile/src/Environment.js`), so nothing needs setting.

To use a server on your computer instead (`npm run dev` in `server/`, port 8787): the emulator reaches it with
`EXPO_PUBLIC_API_URL=http://10.0.2.2:8787` in `mobile/.env.local`. A real phone cannot use that address. Either:

- over USB: forward the port, and set `EXPO_PUBLIC_API_URL=http://localhost:8787` in `mobile/.env.local`:

  ```sh
  adb -s <device-serial> reverse tcp:8787 tcp:8787
  ```

- over Wi-Fi: set `EXPO_PUBLIC_API_URL=http://<laptop LAN IP>:8787` in `mobile/.env.local`.

`mobile/.env.example` shows the options. After changing the URL, restart Metro with `npm start -- --clear`. The
emulator keeps working with `localhost:8787` as long as its port is forwarded the same way.

# TapSwap Coin

Face-to-face token swaps on Solana at a fair CoinGecko price, signed on two phones.

TapSwap Coin has no token of its own. It is not related to the TapSwap Telegram game or its TAPS token.

- `mobile/`: the Android app (React Native, Expo). Code rules: [mobile/STRUCTURE.md](mobile/STRUCTURE.md).
- `server/`: the API. It relays CoinGecko data (the API key stays on the server) and, later, builds the swap transactions.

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

## Two devices: swapping with yourself

Each device's Fake Wallet has its own keypair, so a phone and the emulator act as two different people. One makes the
offer and shows the QR code, the other scans it. For the emulator to scan with the laptop webcam, set its back camera
to *Webcam0* in the Android Studio Device Manager (Edit device, Advanced settings).

Both devices need to reach the server (`npm run dev` in `server/`, port 8787). The emulator reaches it at
`10.0.2.2:8787`, the default. A real phone cannot use that address. Either:

- over USB: forward the port, and set `EXPO_PUBLIC_API_URL=http://localhost:8787` in `mobile/.env.local`:

  ```sh
  adb -s <device-serial> reverse tcp:8787 tcp:8787
  ```

- over Wi-Fi: set `EXPO_PUBLIC_API_URL=http://<laptop LAN IP>:8787` in `mobile/.env.local`.

`mobile/.env.example` shows the options. After changing the URL, restart Metro with `npm start -- --clear`. The
emulator keeps working with `localhost:8787` as long as its port is forwarded the same way.

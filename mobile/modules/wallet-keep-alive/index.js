import { requireOptionalNativeModule } from 'expo';

// Android only. Missing on iOS, or before the native app is rebuilt: then these calls do nothing.
const Native = requireOptionalNativeModule('WalletKeepAlive');

let open = 0;

/**
 * Keeps the app running while `task` has the wallet open (see WalletKeepAliveService.kt).
 * Nested or parallel calls share one service, stopped when the last one settles.
 */
export const keepAliveWhile = async (task, { title, channelName }) => {
  if (open++ === 0) Native?.start(title, channelName);
  try {
    return await task();
  } finally {
    if (--open === 0) Native?.stop();
  }
};

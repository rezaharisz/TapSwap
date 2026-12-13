import { requireOptionalNativeModule } from 'expo';

const Native = requireOptionalNativeModule('WalletKeepAlive');

let open = 0;

export const keepAliveWhile = async (task, { title, channelName }) => {
  if (open++ === 0) Native?.start(title, channelName);
  try {
    return await task();
  } finally {
    if (--open === 0) Native?.stop();
  }
};

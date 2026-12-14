import Constants from 'expo-constants';

// Server address and Solana chain per build flavor. EXPO_PUBLIC_API_URL in .env.local overrides
// the address, e.g. for a server on this PC (see .env.example).
// TODO: setup the prod baseurl when its ready
const ENV = {
  staging: {
    name: 'staging',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://tapswap-server-production.up.railway.app',
    cluster: 'devnet',
    chain: 'solana:devnet',
  },
  prod: {
    name: 'prod',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'https://tapswap-server-production.up.railway.app',
    cluster: 'devnet',
    chain: 'solana:devnet',
  },
};

export const getEnvVars = () => ENV[Constants.expoConfig?.extra?.appEnv ?? 'staging'];

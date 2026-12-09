import Constants from 'expo-constants';

// Server address and Solana chain per build flavor. For a phone, set EXPO_PUBLIC_API_URL in
// .env.local (see .env.example).
// TODO before the release APK: set prod apiUrl to the hosted server.
const ENV = {
  staging: {
    name: 'staging',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8787',
    cluster: 'devnet',
    chain: 'solana:devnet',
  },
  prod: {
    name: 'prod',
    apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8787',
    cluster: 'devnet',
    chain: 'solana:devnet',
  },
};

export const getEnvVars = () => ENV[Constants.expoConfig?.extra?.appEnv ?? 'staging'];

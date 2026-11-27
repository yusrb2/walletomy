import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yusrb.walletomy',
  appName: 'Walletomy',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;

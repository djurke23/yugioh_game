import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.djurke23.yugioharena',
  appName: 'Yu-Gi-Oh! Duel Arena',
  webDir: 'dist',
  ios: {
    contentInset: 'always',
    backgroundColor: '#020617',
    preferredContentMode: 'mobile',
  },
};

export default config;

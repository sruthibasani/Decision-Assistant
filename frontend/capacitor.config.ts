import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.decisionassistant.app',
  appName: 'Decision Assistant',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;

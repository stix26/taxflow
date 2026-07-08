import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.taxflow.app',
  appName: 'TaxFlow',
  webDir: 'dist',
  server: {
    // Allow cleartext (HTTP) traffic for development API calls
    cleartext: true,
  },
  android: {
    // Allow app to access HTTP URLs (needed for development API)
    allowMixedContent: true,
  },
};

export default config;

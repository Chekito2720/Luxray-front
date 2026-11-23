import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.luxray.app',
  appName: 'LuxRay',
  webDir: 'dist/frontend-web/browser',
  android: {
    allowMixedContent: true
  },
  server: {
    // androidScheme: 'https' es el valor por defecto y recomendado
    cleartext: true
  }
};

export default config;

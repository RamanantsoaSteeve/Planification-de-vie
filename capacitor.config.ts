import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.exemple.monappmobile',
  appName: 'mon-app-mobile',
  webDir: 'dist/mon-app-mobile/browser',
  server: {
    // Remplacez par l'IP de votre PC et le port d'Angular (souvent 4200)
    url: 'http://192.168.43.41:4200',
    cleartext: true
  }
};

export default config;
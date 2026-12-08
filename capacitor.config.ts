import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.mochiduel.app',
  appName: '麻薯双人桌',
  webDir: 'dist',
  backgroundColor: '#FFFBF2',
  zoomEnabled: false,
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: false,
    backgroundColor: '#FFFBF2',
    preferredContentMode: 'recommended',
    zoomEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 500,
      launchAutoHide: true,
      backgroundColor: '#FFFBF2',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'LIGHT',
    },
  },
}

export default config

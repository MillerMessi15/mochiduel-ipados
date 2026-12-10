import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.duskfortwo.app',
  appName: '晚风双人匣',
  webDir: 'dist',
  backgroundColor: '#18131A',
  zoomEnabled: false,
  ios: {
    contentInset: 'never',
    allowsLinkPreview: false,
    scrollEnabled: false,
    backgroundColor: '#18131A',
    preferredContentMode: 'recommended',
    zoomEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 450,
      launchAutoHide: true,
      backgroundColor: '#18131A',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'DARK',
    },
  },
}

export default config

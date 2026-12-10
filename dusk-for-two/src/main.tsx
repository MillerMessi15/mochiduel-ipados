import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { isNativeApp } from './native/nativeBridge'
import './styles/theme.css'

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

if (import.meta.env.PROD && !isNativeApp() && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').catch((err: unknown) => {
    console.warn('DuskForTwo 离线缓存注册失败', err)
  })
}

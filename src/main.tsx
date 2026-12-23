import { createRoot } from 'react-dom/client'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { App } from './ui/App'
import { StoreProvider } from './ui/store'
import { UpdatePrompt } from './ui/UpdatePrompt'

function Root() {
  const { needRefresh: [ready], updateServiceWorker } = useRegisterSW()
  return <App update={<UpdatePrompt ready={ready} onUpdate={() => void updateServiceWorker(true)} />} />
}

createRoot(document.getElementById('root')!).render(<StoreProvider><Root /></StoreProvider>)

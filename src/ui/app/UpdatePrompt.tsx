import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../common/Button'

/**
 * Tells the user when the app can work offline, and when a new version has been downloaded.
 * The new version only takes over when they choose to reload, so nobody loses their place mid-edit.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()

  if (!needRefresh && !offlineReady) return null

  const dismiss = () => {
    setNeedRefresh(false)
    setOfflineReady(false)
  }

  return (
    <div
      role="status"
      className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-3 rounded-lg bg-white px-4 py-3 text-sm text-slate-700 shadow-lg ring-1 ring-slate-200"
    >
      <span className="flex-1">
        {needRefresh ? 'A new version of Splatter is ready.' : 'Splatter is ready to work offline.'}
      </span>
      {needRefresh && (
        <Button variant="primary" onClick={() => void updateServiceWorker()}>
          Reload
        </Button>
      )}
      <Button variant="ghost" onClick={dismiss}>
        {needRefresh ? 'Later' : 'OK'}
      </Button>
    </div>
  )
}

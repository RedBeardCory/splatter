/**
 * Reloads into the newest version of the app. A plain reload is not enough when the new version
 * is already downloaded but waiting: the service worker keeps serving the old one until it is told
 * to take over (the generated service worker listens for SKIP_WAITING), so tell it, then reload.
 */
export async function reloadToUpdate(): Promise<void> {
  const registration = await navigator.serviceWorker?.getRegistration().catch(() => undefined)
  await registration?.update().catch(() => {
    // Offline: whatever is already downloaded is the newest version there is.
  })
  const waiting = registration?.waiting
  if (!waiting) {
    window.location.reload()
    return
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  waiting.postMessage({ type: 'SKIP_WAITING' })
}

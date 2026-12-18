let requested = false

/**
 * Asks the browser to keep Splatter's storage when it runs low on space, or (in Safari) when the
 * site has not been visited for a while. Roadmaps exist only in this browser, so losing its storage
 * would lose them. Asked once per visit, when the first roadmap is saved: browsers that ask the
 * user (Firefox) then ask while they are working on a roadmap, not as soon as the app opens.
 */
export function requestPersistentStorage(): void {
  if (requested) return
  requested = true
  void navigator.storage?.persist?.().catch(() => {
    // Refused or unsupported: storage stays best-effort, as it was without asking.
  })
}

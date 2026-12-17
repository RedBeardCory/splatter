import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Preferences } from '../persistence/preferences'
import { PreferencesContext } from './PreferencesContext'
import { useServices } from './ServicesContext'

/** Loads preferences once; renders nothing until they are ready. */
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const { preferencesRepository } = useServices()
  const [preferences, setPreferences] = useState<Preferences | null>(null)

  useEffect(() => {
    let cancelled = false
    void preferencesRepository.load().then((loaded) => {
      if (!cancelled) setPreferences(loaded)
    })
    return () => {
      cancelled = true
    }
  }, [preferencesRepository])

  const value = useMemo(() => {
    if (!preferences) return null
    return {
      preferences,
      updatePreferences(changes: Partial<Preferences>) {
        const updated = { ...preferences, ...changes }
        setPreferences(updated)
        void preferencesRepository.save(updated)
      },
    }
  }, [preferences, preferencesRepository])

  if (!value) return null
  return <PreferencesContext value={value}>{children}</PreferencesContext>
}

import { createContext, useContext } from 'react'
import type { Preferences } from '../persistence/preferences'

export interface PreferencesValue {
  preferences: Preferences
  updatePreferences(changes: Partial<Preferences>): void
}

export const PreferencesContext = createContext<PreferencesValue | null>(null)

export function usePreferences(): PreferencesValue {
  const value = useContext(PreferencesContext)
  if (!value) throw new Error('usePreferences must be used inside a PreferencesProvider')
  return value
}

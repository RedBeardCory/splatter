import { render } from '@testing-library/react'
import { App } from '../App'
import { InMemoryRoadmapRepository } from '../persistence/InMemoryRoadmapRepository'
import { DEFAULT_PREFERENCES, type Preferences, type PreferencesRepository } from '../persistence/preferences'
import { PreferencesProvider } from '../state/PreferencesProvider'
import { ServicesContext, type Services } from '../state/ServicesContext'

class InMemoryPreferencesRepository implements PreferencesRepository {
  private preferences: Preferences
  constructor(preferences: Preferences) {
    this.preferences = preferences
  }
  async load() {
    return this.preferences
  }
  async save(preferences: Preferences) {
    this.preferences = preferences
  }
}

export function createTestServices(): Services {
  return {
    roadmapRepository: new InMemoryRoadmapRepository(),
    preferencesRepository: new InMemoryPreferencesRepository({ ...DEFAULT_PREFERENCES, authorName: 'Tester' }),
  }
}

/**
 * Renders the whole app with in-memory storage and an author name already set.
 * Pass the services of an earlier render to simulate reopening the app with the same stored data.
 */
export function renderApp(services: Services = createTestServices()) {
  const result = render(
    <ServicesContext value={services}>
      <PreferencesProvider>
        <App />
      </PreferencesProvider>
    </ServicesContext>,
  )
  return { ...result, services }
}

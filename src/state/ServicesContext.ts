import { createContext, useContext } from 'react'
import type { PreferencesRepository } from '../persistence/preferences'
import type { RoadmapRepository } from '../persistence/RoadmapRepository'

/** The storage implementations the app uses. Swapped for in-memory versions in tests. */
export interface Services {
  roadmapRepository: RoadmapRepository
  preferencesRepository: PreferencesRepository
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('useServices must be used inside a ServicesContext provider')
  return services
}

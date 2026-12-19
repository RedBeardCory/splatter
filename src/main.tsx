import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from './App'
import { IndexedDbRoadmapRepository } from './persistence/IndexedDbRoadmapRepository'
import { IndexedDbPreferencesRepository } from './persistence/preferences'
import { PreferencesProvider } from './state/PreferencesProvider'
import { ServicesContext, type Services } from './state/ServicesContext'
import { UpdatePrompt } from './ui/app/UpdatePrompt'

const services: Services = {
  roadmapRepository: new IndexedDbRoadmapRepository(),
  preferencesRepository: new IndexedDbPreferencesRepository(),
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ServicesContext value={services}>
      <PreferencesProvider>
        <App />
        <UpdatePrompt />
      </PreferencesProvider>
    </ServicesContext>
  </StrictMode>,
)

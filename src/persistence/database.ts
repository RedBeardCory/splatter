import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { RoadmapDocument } from '../document/roadmapDocument'
import type { Preferences } from './preferences'

interface SplatterDatabase extends DBSchema {
  roadmaps: { key: string; value: RoadmapDocument }
  preferences: { key: string; value: Preferences }
}

const DATABASE_NAME = 'splatter'
const DATABASE_VERSION = 1

export type Database = IDBPDatabase<SplatterDatabase>

let databasePromise: Promise<Database> | null = null

export function openDatabase(): Promise<Database> {
  databasePromise ??= openDB<SplatterDatabase>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(database) {
      database.createObjectStore('roadmaps', { keyPath: 'id' })
      database.createObjectStore('preferences')
    },
  })
  return databasePromise
}

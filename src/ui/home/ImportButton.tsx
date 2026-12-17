import { useRef, useState, type ChangeEvent } from 'react'
import { createId } from '../../domain/ids'
import { ImportError } from '../../exchange/exportFormat'
import { importFromJson } from '../../exchange/importRoadmap'
import { useServices } from '../../state/ServicesContext'
import { Button } from '../common/Button'
import { ErrorMessage } from '../common/fields'

/** Picks an exported JSON file and saves it as a new roadmap. */
export function ImportButton({ onImported }: { onImported(id: string): void }) {
  const { roadmapRepository } = useServices()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    try {
      const document = importFromJson(await file.text(), createId())
      await roadmapRepository.save(document)
      setError(null)
      onImported(document.id)
    } catch (caught) {
      if (!(caught instanceof ImportError)) throw caught
      setError(caught.message)
    }
  }

  return (
    <div className="space-y-2">
      <input ref={inputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFile} aria-label="Roadmap file" />
      <Button onClick={() => inputRef.current?.click()}>Import from file…</Button>
      <ErrorMessage message={error} />
    </div>
  )
}

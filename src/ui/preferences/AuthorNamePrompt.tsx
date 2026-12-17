import { useState, type FormEvent } from 'react'
import { usePreferences } from '../../state/PreferencesContext'
import { Button } from '../common/Button'
import { Field, TextInput } from '../common/fields'

/** Asked once, so every change in the history can show who made it. */
export function AuthorNamePrompt() {
  const { updatePreferences } = usePreferences()
  const [name, setName] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (name.trim()) updatePreferences({ authorName: name.trim() })
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100">
      <form onSubmit={handleSubmit} className="w-96 space-y-4 rounded-lg bg-white p-6 shadow">
        <h1 className="text-xl font-semibold text-slate-800">Welcome to Splatter</h1>
        <p className="text-sm text-slate-600">
          Your name is recorded next to each change in a roadmap's history. It stays in this browser.
        </p>
        <Field label="Your name">
          <TextInput value={name} onChange={setName} autoFocus />
        </Field>
        <Button type="submit" variant="primary" disabled={!name.trim()}>
          Continue
        </Button>
      </form>
    </main>
  )
}

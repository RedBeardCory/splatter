import { useState } from 'react'
import { Button } from '../common/Button'

/** Shows a connection code in a read-only box with a copy button. */
export function CodeBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(code)
    setCopied(true)
  }

  return (
    <div className="space-y-1">
      <textarea
        readOnly
        value={code}
        rows={4}
        className="w-full rounded border border-slate-300 bg-slate-50 p-2 font-mono text-xs break-all"
        onFocus={(event) => event.target.select()}
      />
      <Button onClick={handleCopy}>{copied ? 'Copied ✓' : 'Copy code'}</Button>
    </div>
  )
}

interface CodeInputProps {
  value: string
  onChange(value: string): void
  placeholder: string
}

export function CodeInput({ value, onChange, placeholder }: CodeInputProps) {
  return (
    <textarea
      value={value}
      rows={4}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded border border-slate-300 p-2 font-mono text-xs break-all"
    />
  )
}

export const CODE_PRIVACY_NOTE =
  'Codes contain your network address. Send them only to the person you are connecting with, over a channel you trust.'

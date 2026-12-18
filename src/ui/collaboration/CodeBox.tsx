import { useState } from 'react'
import { connectionCodeFrom } from '../../collaboration/joinLink'
import { Button } from '../common/Button'
import { QrCode } from './QrCode'
import { QrScanner } from './QrScanner'

interface CodeBoxProps {
  code: string
  /** What the QR code holds, if not the code itself: a join link, so a phone camera can open it. */
  qrValue?: string
  qrLabel: string
}

/** Shows a connection code as a QR code to scan, and as text with a copy button. */
export function CodeBox({ code, qrValue = code, qrLabel }: CodeBoxProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(code)
    setCopied(true)
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
      <div className="shrink-0 sm:w-72">
        <QrCode value={qrValue} label={qrLabel} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs text-slate-500">Scan the QR code, or copy the code and send it.</p>
        <textarea
          readOnly
          value={code}
          rows={4}
          aria-label="Connection code"
          className="w-full rounded border border-slate-300 bg-slate-50 p-2 font-mono text-xs break-all"
          onFocus={(event) => event.target.select()}
        />
        <Button onClick={handleCopy}>{copied ? 'Copied ✓' : 'Copy code'}</Button>
      </div>
    </div>
  )
}

interface CodeInputProps {
  value: string
  onChange(value: string): void
  placeholder: string
  /** Called after a QR code is scanned, with the code it held. */
  onScanned?(code: string): void
}

/** Takes a connection code, pasted or scanned from the other person's screen. */
export function CodeInput({ value, onChange, placeholder, onScanned }: CodeInputProps) {
  const [scanning, setScanning] = useState(false)

  function handleScan(text: string) {
    const code = connectionCodeFrom(text)
    setScanning(false)
    onChange(code)
    onScanned?.(code)
  }

  return (
    <div className="space-y-2">
      {scanning ? (
        <QrScanner onScan={handleScan} onCancel={() => setScanning(false)} />
      ) : (
        <Button onClick={() => setScanning(true)}>Scan QR code</Button>
      )}
      <textarea
        value={value}
        rows={4}
        placeholder={placeholder}
        aria-label="Code to paste"
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded border border-slate-300 p-2 font-mono text-xs break-all"
      />
    </div>
  )
}

export const CODE_PRIVACY_NOTE =
  'Codes and their QR codes contain your network address. Share them only with the person you are connecting with, over a channel you trust.'

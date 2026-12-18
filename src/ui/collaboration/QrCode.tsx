import { useMemo } from 'react'
import { encode } from 'uqr'

interface QrCodeProps {
  value: string
  label: string
}

/** Draws `value` as a QR code. Dark modules are one SVG path, so large codes stay light. */
export function QrCode({ value, label }: QrCodeProps) {
  const { size, path } = useMemo(() => {
    // Medium error correction copes with screen glare without making long codes too dense.
    const qr = encode(value, { ecc: 'M', border: 2 })
    let path = ''
    qr.data.forEach((row, y) =>
      row.forEach((dark, x) => {
        if (dark) path += `M${x} ${y}h1v1h-1z`
      }),
    )
    return { size: qr.size, path }
  }, [value])

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="aspect-square w-full max-w-72 rounded border border-slate-300 bg-white"
    >
      <path d={path} fill="#000" />
    </svg>
  )
}

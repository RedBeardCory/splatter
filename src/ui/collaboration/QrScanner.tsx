import { useEffect, useRef, useState } from 'react'
import { Button } from '../common/Button'

/** How often camera frames are checked for a QR code. Decoding every frame wastes battery. */
const SCAN_INTERVAL_MS = 150

interface QrScannerProps {
  onScan(text: string): void
  onCancel(): void
}

/** Shows the camera and reports the first QR code it sees. Nothing leaves the browser. */
export function QrScanner({ onScan, onCancel }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<string | null>(null)

  // Keep the latest callback without restarting the camera when the parent re-renders.
  const onScanRef = useRef(onScan)
  useEffect(() => {
    onScanRef.current = onScan
  })

  useEffect(() => {
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('This browser cannot use a camera here. Paste the code instead.')
        return
      }
      try {
        const [camera, { default: jsQR }] = await Promise.all([
          navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }),
          import('jsqr'),
        ])
        stream = camera
        if (stopped) return stopCamera()

        const video = videoRef.current!
        video.srcObject = stream
        await video.play()

        const scan = () => {
          if (stopped) return
          if (context && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0) {
            canvas.width = video.videoWidth
            canvas.height = video.videoHeight
            context.drawImage(video, 0, 0)
            const frame = context.getImageData(0, 0, canvas.width, canvas.height)
            const found = jsQR(frame.data, frame.width, frame.height, { inversionAttempts: 'dontInvert' })
            if (found?.data) {
              stopCamera()
              onScanRef.current(found.data)
              return
            }
          }
          timer = setTimeout(scan, SCAN_INTERVAL_MS)
        }
        scan()
      } catch (caught) {
        if (stopped) return
        setError(cameraErrorMessage(caught))
      }
    }

    function stopCamera() {
      stopped = true
      clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }

    void start()
    return stopCamera
  }, [])

  return (
    <div className="space-y-2">
      {error ? (
        <p role="alert" className="rounded bg-amber-50 p-2 text-amber-800">
          {error}
        </p>
      ) : (
        <div className="relative w-full max-w-64 overflow-hidden rounded bg-slate-900">
          <video ref={videoRef} muted playsInline aria-label="Camera view" className="aspect-square w-full object-cover" />
          <div className="pointer-events-none absolute inset-6 rounded border-2 border-white/70" />
        </div>
      )}
      {!error && <p className="text-xs text-slate-500">Point the camera at the QR code on the other screen.</p>}
      <Button variant="ghost" onClick={onCancel}>
        {error ? 'Close' : 'Stop scanning'}
      </Button>
    </div>
  )
}

function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return 'Camera access was blocked. Allow it in your browser, or paste the code instead.'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found. Paste the code instead.'
  if (name === 'NotReadableError') return 'The camera is in use by another app. Close it, or paste the code instead.'
  return 'The camera could not be started. Paste the code instead.'
}

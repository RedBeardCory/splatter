import type { ReactNode } from 'react'

interface SidePanelProps {
  title: string
  onClose(): void
  children: ReactNode
}

export function SidePanel({ title, onClose, children }: SidePanelProps) {
  return (
    <aside className="flex w-80 shrink-0 flex-col border-l border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <h2 className="font-semibold text-slate-800">{title}</h2>
        <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-800" aria-label="Close panel">
          ✕
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">{children}</div>
    </aside>
  )
}

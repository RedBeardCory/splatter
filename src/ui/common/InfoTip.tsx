/** A small "i" marker that shows help text on hover or focus. */
export function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex" tabIndex={0} aria-label={text}>
      <span className="flex h-4 w-4 cursor-help items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
        i
      </span>
      <span
        role="tooltip"
        className="pointer-events-none absolute top-5 left-1/2 z-50 hidden w-56 -translate-x-1/2 rounded bg-slate-800 px-2 py-1 text-xs font-normal text-white shadow group-hover:block group-focus:block"
      >
        {text}
      </span>
    </span>
  )
}

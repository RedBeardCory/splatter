import type { ReactNode } from 'react'

const INPUT_CLASSES = 'w-full rounded border border-slate-300 px-2 py-1.5 text-sm focus:border-indigo-500 focus:outline-none'

interface FieldProps {
  label: string
  hint?: ReactNode
  children: ReactNode
}

export function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="block space-y-1">
      <span className="flex items-center gap-1 text-xs font-semibold text-slate-600">
        {label}
        {hint}
      </span>
      {children}
    </label>
  )
}

interface TextInputProps {
  value: string
  onChange(value: string): void
  placeholder?: string
  autoFocus?: boolean
  type?: 'text' | 'date' | 'month' | 'password'
}

export function TextInput({ value, onChange, placeholder, autoFocus, type = 'text' }: TextInputProps) {
  return (
    <input
      type={type}
      className={INPUT_CLASSES}
      value={value}
      placeholder={placeholder}
      autoFocus={autoFocus}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

interface NumberInputProps {
  value: number
  onChange(value: number): void
  min?: number
  step?: number
}

export function NumberInput({ value, onChange, min = 0, step = 1 }: NumberInputProps) {
  return (
    <input
      type="number"
      className={INPUT_CLASSES}
      value={Number.isFinite(value) ? value : ''}
      min={min}
      step={step}
      onChange={(event) => onChange(event.target.valueAsNumber)}
    />
  )
}

export interface SelectOption {
  value: string
  label: string
}

interface SelectInputProps {
  value: string
  options: SelectOption[]
  onChange(value: string): void
}

export function SelectInput({ value, options, onChange }: SelectInputProps) {
  return (
    <select className={INPUT_CLASSES} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null
  return <p className="rounded bg-red-50 px-2 py-1 text-sm text-red-700">{message}</p>
}

import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

type Props<T extends string> = {
  name: string
  legend: string
  value: T
  onChange: (value: T) => void
  options: { id: T, label: string, icon: ReactNode }[]
}

export function ChoiceGroup<T extends string>({ name, legend, value, onChange, options }: Props<T>) {
  return <fieldset>
    <legend>{legend}</legend>
    <div className="choices">
      {options.map(({ id, label, icon }) =>
        <label key={id} className="choice">
          <input type="radio" name={name} value={id} checked={value === id}
            onChange={() => onChange(id)} />
          {icon}
          {label}
          {value === id && <Check size={17} aria-hidden className="ml-auto"/>}
        </label>)}
    </div>
  </fieldset>
}

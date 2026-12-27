import { Check } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  name: string
  legend: string
  value: string
  onChange: (value: string) => void
  options: { id: string, label: string, icon: ReactNode }[]
}

export function ChoiceGroup({ name, legend, value, onChange, options }: Props) {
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

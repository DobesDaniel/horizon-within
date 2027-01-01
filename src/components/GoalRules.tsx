import {DateField} from './DateField'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import type { Goal, Step } from '../domain/goals'

const blank = (): Step => ({id: crypto.randomUUID(), title: ''})

export function StepFields({goal}: {goal?: Goal}) {
  const {t} = useTranslation()
  const [steps, setSteps] = useState(() => goal?.steps ?? [blank()])
  return <fieldset>
    <legend>{t('steps')}</legend>
    {steps.map((step, index) => <div key={step.id} className="flex items-center gap-2">
      <input type="hidden" name="stepId" value={step.id}/>
      <input name="stepTitle" aria-label={t('step')+' '+(index+1)} required maxLength={120}
        pattern=".*\S.*" defaultValue={step.title}/>
      <button type="button" aria-label={t('remove')+' '+t('step')+' '+(index+1)}
        disabled={steps.length === 1 || goal?.entries.some(e => e.stepId === step.id)}
        onClick={() => setSteps(steps.filter(s => s.id !== step.id))}><Trash2 size={17}/></button>
    </div>)}
    <button className="mt-2" type="button" onClick={() => setSteps([...steps,blank()])}>{t('addStep')}</button>
    <p>{t('stepHelp')}</p>
  </fieldset>
}

export function ScheduleFields({goal, today,weekStart}: {goal?: Goal, today: string,weekStart:0|1}) {
  const {t} = useTranslation()
  const s = goal?.schedule
  return <>
    <label>{t('weeklyTarget')}<input type="number" min="1" name="target" required defaultValue={goal?.target ?? 3}/></label>
    <DateField label={t('startDay')} name="start" required defaultValue={s?.start ?? today}/>
    <DateField label={t('endDay')} name="end" defaultValue={s?.end}/>
    <label>{t('weekStart')}<select name="weekStart" defaultValue={s?.weekStart ?? weekStart}>
      <option value="1">{t('monday')}</option><option value="0">{t('sunday')}</option>
    </select></label>
    <details className="more" open={!!goal}><summary>{t('successPercent')}</summary><label>{t('successPercent')}<input type="number" name="successPercent" min="1" max="100" required defaultValue={s?.successPercent ?? 100}/></label>
    <p>{t('scheduleHelp')}</p></details>
  </>
}

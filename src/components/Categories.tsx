import {categoryStyle} from './appearance'
import {ask,notify,useDismiss} from './Feedback'
import { useEffect, useRef, useState } from 'react'
import { BookOpen, Briefcase, Heart, House, Leaf, Pencil, Plane, Trash2, Users, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CategoryStore } from '../application/PreferenceStore'
import { categoryName, icons, type Category } from '../domain/categories'
import { accents } from '../domain/workspace'

const symbols = { heart: Heart, plane: Plane, book: BookOpen, people: Users,
  work: Briefcase, house: House, wallet: Wallet, leaf: Leaf }

export function Categories({ store }: { store: CategoryStore }) {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState<Category[]>([])
  const [draft, setDraft] = useState<Category | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const close=useDismiss(dialog,busy)
  useEffect(() => {
    let active = true
    store.list().then(rows => { if (active) setItems(rows) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [store])
  useEffect(() => {
    if (draft) dialog.current?.showModal()
  }, [draft?.id])

  async function commit(item: Category, remove = false) {
    setBusy(true)
    setFailed(false)
    try {
      if (remove) await store.remove(item.id)
      else await store.save(item)
      setItems(await store.list())
      notify()
      dialog.current?.close()
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }
  const name = (item: Category) => categoryName(item, t)
  const error = failed && <p role="alert">{t('categoryError')}</p>
  return <section className="categories">
    <h2 className="font-semibold">{t('categories')}</h2>
    <p>{t('shared')}</p>
    {!draft && error}
    {[...items].sort((a,b) => name(a).localeCompare(name(b), i18n.language)).map(item => {
      const Icon = symbols[item.icon]
      return <div key={item.id} className="category-row">
        <Icon size={20} data-accent={item.color} style={categoryStyle(item.color)}/>
        <span>{name(item)}</span>
        <button disabled={busy} aria-label={t('edit') + ' ' + name(item)} onClick={() => setDraft(item)}><Pencil size={17}/></button>
        <button disabled={busy} aria-label={t('remove') + ' ' + name(item)} onClick={async()=>{
          if (await ask(t('deleteCategory', { name: name(item) }))) void commit(item, true)
        }}><Trash2 size={17}/></button>
      </div>
    })}
    <button className="period mt-3" disabled={busy} onClick={() => setDraft({
      id: '', name: '', color: 'teal', icon: 'heart',
    })}>{t('addCategory')}</button>
    <dialog onCancel={close.cancel} className="editor" ref={dialog} aria-labelledby="category-title" onClose={() => setDraft(null)}>
      {draft && <form onSubmit={event => {
        event.preventDefault()
        const title = String(new FormData(event.currentTarget).get('title')).trim()
        if (!title) return
        void commit({ ...draft, id: draft.id || crypto.randomUUID(),
          name: title === name(draft) ? draft.name : title })
      }}>
        <h2 id="category-title">{t(draft.id ? 'edit' : 'addCategory')}{close.button}</h2>
        {error}
        <label>{t('title')}<input name="title" defaultValue={name(draft)} required maxLength={60} pattern=".*\S.*"/></label>
        <fieldset><legend>{t('icon')}</legend><div className="pick">
          {icons.map(icon => {
            const Icon = symbols[icon]
            return <button key={icon} type="button" aria-label={t(icon)} aria-pressed={draft.icon === icon}
              onClick={() => setDraft({...draft, icon})}><Icon size={19}/></button>
          })}
        </div></fieldset>
        <fieldset><legend>{t('color')}</legend><div className="pick">
          {accents.map(color => <button key={color} type="button" aria-label={t(color)}
            aria-pressed={draft.color === color} onClick={() => setDraft({...draft, color})}>
            <span className="swatch" data-accent={color} style={categoryStyle(color)}/></button>)}
        </div></fieldset>
        <button className="primary" disabled={busy}>{t('save')}</button>
        <button type="button" onClick={close.dismiss}>{t('cancel')}</button>
      </form>}
    </dialog>
  </section>
}

import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { BoardStore } from '../application/BoardStore'
import type { Picture, Upload } from '../domain/vision'

export const formats = 'image/jpeg,image/png,image/webp'
export async function encodeImage(file:File):Promise<Upload> {
  let bitmap:ImageBitmap | undefined
  try {
    if (!formats.split(',').includes(file.type) || file.size > 20*1024*1024) throw Error()
    bitmap = await createImageBitmap(file)
    if (bitmap.width*bitmap.height > 40000000) throw Error()
    const canvas = document.createElement('canvas')
    let scale = Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
    for (const [index,quality] of [.88,.76,.64,.64,.64].entries()) {
      canvas.width = Math.max(1,Math.round(bitmap.width*scale))
      canvas.height = Math.max(1,Math.round(bitmap.height*scale))
      canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const blob = await new Promise<Blob|null>(resolve => canvas.toBlob(resolve,'image/webp',quality))
      if (!blob) throw Error()
      if (blob.size <= 200000 || Math.max(canvas.width,canvas.height) <= 900 || index === 4) {
        return {blob,picture:{id:crypto.randomUUID(),width:canvas.width,height:canvas.height,bytes:blob.size,mime:blob.type}}
      }
      if (quality === .64) scale *= .79
    }
    throw Error()
  } catch { throw Error('imageError') }
  finally { bitmap?.close() }
}

export function PictureView({store,picture,alt}:{store:BoardStore,picture:Picture,alt:string}) {
  const {t} = useTranslation()
  const [source,setSource] = useState<{id:string,url:string}>()
  useEffect(() => {
    let active = true
    let url = ''
    store.image(picture.id).catch(() => undefined).then(blob => {
      if (!active) return
      if (blob) url = URL.createObjectURL(blob)
      setSource({id:picture.id,url})
    })
    return () => {active = false; if (url) URL.revokeObjectURL(url)}
  },[picture.id,store])
  if (source?.id !== picture.id) return null
  return source.url ? <img draggable={false} loading="lazy" src={source.url} alt={alt}/> : <span>{t('missingPicture')} · {alt}</span>
}

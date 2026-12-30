export function imageSample(image:ImageBitmap|HTMLImageElement){
  const canvas=document.createElement('canvas')
  const w='naturalWidth' in image?image.naturalWidth:image.width
  const h='naturalHeight' in image?image.naturalHeight:image.height
  const scale=128/Math.max(w,h)
  canvas.width=Math.max(1,Math.round(w*scale))
  canvas.height=Math.max(1,Math.round(h*scale))
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0,canvas.width,canvas.height)
  return ctx.getImageData(0,0,canvas.width,canvas.height)
}

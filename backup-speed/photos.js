import { supabase } from './supabase.js'

// Shrinks a picture before upload. This also removes hidden location data.
export async function shrink(file) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1400 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = image.width * scale
  canvas.height = image.height * scale
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  return new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
}

// Photos are private, so we ask for links that expire after an hour
export async function links(paths) {
  if (!paths.length) return []
  const { data, error } = await supabase.storage.from('photos').createSignedUrls(paths, 3600)
  if (error) throw error
  return data.map((d, i) => ({ path: paths[i], url: d.signedUrl }))
}

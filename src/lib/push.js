
import { supabase } from './supabase.js'

export async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window))
    throw new Error('Open YippiYappi from your home screen first.')

  if ((await Notification.requestPermission()) !== 'granted')
    throw new Error('Notifications are blocked in your phone settings.')

  const worker = await navigator.serviceWorker.getRegistration()
  if (!worker) throw new Error('This only works on the published app.')

  await navigator.serviceWorker.ready

  const key = import.meta.env.VITE_VAPID_PUBLIC_KEY
  if (!key) throw new Error('The notification key is missing in Vercel.')

  const subscription = await worker.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: key
  })

  const { endpoint, keys } = subscription.toJSON()

  const { data: { user }, error: userError } =
    await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error('Please sign in again before enabling notifications.')
  }

  const { error } = await supabase
    .from('push_subscriptions')
    .upsert({
      endpoint,
      user_id: user.id,
      p256dh: keys.p256dh,
      auth_key: keys.auth
    }, { onConflict: 'endpoint' })

  if (error) throw error
}

export async function disablePush() {
  try {
    const worker = await navigator.serviceWorker?.getRegistration()
    const subscription = await worker?.pushManager.getSubscription()

    if (!subscription) return

    await supabase.from('push_subscriptions')
      .delete()
      .eq('endpoint', subscription.endpoint)

    await subscription.unsubscribe()
  } catch {
    /* logging out should still work */
  }
}

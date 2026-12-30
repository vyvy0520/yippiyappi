import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const messages = [
  "Hehe, it's diary timeee!",
  'Yoohoo! Time to write a little something ♡',
  "It's time for our little daily update!",
  "Don't forget your little diaryyyy!",
  'Your daily diary date is waitinggg!',
  "Heyyy, don't skip diary time!",
  'Just a little writing before the day ends?',
  "It's that time againnn ♡",
]
const env = (name: string) => Deno.env.get(name)!
const secretKey = Deno.env.get('SUPABASE_SECRET_KEYS')
  ? JSON.parse(env('SUPABASE_SECRET_KEYS')).default
  : env('SUPABASE_SERVICE_ROLE_KEY')

Deno.serve(async (request) => {
  if (request.headers.get('x-cron-secret') !== env('CRON_SECRET'))
    return new Response('No', { status: 401 })
  webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))
  const db = createClient(env('SUPABASE_URL'), secretKey)
  const { data, error } = await db.auth.admin.listUsers()
  if (error) return new Response(error.message, { status: 500 })

  let sent = 0
  for (const user of data.users) {
    const { reminder_on, reminder_time, timezone } = user.user_metadata
    if (!reminder_on || !reminder_time) continue
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone || 'UTC', hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    }).formatToParts(new Date()).map((p) => [p.type, p.value]))
    const today = parts.year + '-' + parts.month + '-' + parts.day
    const [hour, minute] = reminder_time.split(':').map(Number)
    const late = Number(parts.hour) * 60 + Number(parts.minute) - (hour * 60 + minute)
    if (late < 0 || late >= 10) continue

    const { data: devices } = await db.from('push_subscriptions').select('*').eq('user_id', user.id)
    const body = messages[Math.floor(Math.random() * messages.length)]
    for (const device of devices ?? []) {
      if (device.last_sent === today) continue
      try {
        await webpush.sendNotification(
          { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth_key } },
          JSON.stringify({ body }),
          { urgency: 'high', TTL: 3600 }, // deliver quickly, give up after 1 hour
        )
        await db.from('push_subscriptions').update({ last_sent: today }).eq('endpoint', device.endpoint)
        sent++
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode
        // The phone no longer accepts messages, so forget it
        if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('endpoint', device.endpoint)
        else console.error(e)
      }
    }
  }
  return Response.json({ sent })
})
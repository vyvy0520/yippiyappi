// Daily reminder notifications. Run in your project folder: node setup-reminders.mjs
import fs from 'node:fs'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { execSync } from 'node:child_process'

function stop(message) {
  console.log(message)
  process.exit(1)
}
const profilePath = 'src/pages/Profile.jsx'
if (![profilePath, 'vite.config.js', '.env.local'].every((p) => fs.existsSync(p))) stop('Run this inside your yippiyappi folder.')
let profile = fs.readFileSync(profilePath, 'utf8')
let vite = fs.readFileSync('vite.config.js', 'utf8')
const env = fs.readFileSync('.env.local', 'utf8')
if (env.includes('VITE_VAPID_PUBLIC_KEY')) stop('Already set up. Nothing changed.')
const url = env.match(/VITE_SUPABASE_URL=(\S+)/)?.[1]
if (!url) stop('No Supabase URL in .env.local.')

function swap(text, from, to) {
  if (!text.includes(from)) stop('Your files look different from expected. Nothing changed.')
  return text.replace(from, () => to)
}

// Profile: turning the switch on asks this phone for permission
profile = swap(profile, 'run(async () => {\n      const { error } = await supabase.auth.updateUser', `run(async () => {
      if (next.on) {
        try {
          await enablePush()
        } catch (e) {
          setReminder(before)
          throw e
        }
      }
      const { error } = await supabase.auth.updateUser`)
profile = swap(profile, "const { error } = await supabase.auth.signOut", "await disablePush()\n    const { error } = await supabase.auth.signOut")
profile = profile.replace('Your choice is saved. Notifications are not being sent yet.', 'Add YippiYappi to your home screen, then switch this on ♡')
profile = "import { disablePush, enablePush } from '../lib/push.js'\n" + profile
vite = swap(vite, "registerType: 'autoUpdate',", "registerType: 'autoUpdate',\n      workbox: { importScripts: ['push-sw.js'] },")

// Make the keys that prove the notifications come from your app
const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const jwk = privateKey.export({ format: 'jwk' })
const bytes = (s) => Buffer.from(s, 'base64url')
const publicKey = Buffer.concat([Buffer.from([4]), bytes(jwk.x), bytes(jwk.y)]).toString('base64url')
const cronSecret = randomBytes(24).toString('hex')
let email = 'you@example.com'
try { email = execSync('git config user.email').toString().trim() || email } catch { /* keep the example */ }

fs.copyFileSync(profilePath, 'Profile-before-reminders.backup.jsx')
fs.writeFileSync(profilePath, profile)
fs.writeFileSync('vite.config.js', vite)
fs.appendFileSync('.env.local', '\nVITE_VAPID_PUBLIC_KEY=' + publicKey + '\n')
fs.appendFileSync('.gitignore', '\nprivate-setup/\n')

fs.writeFileSync('public/push-sw.js', `self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {}
  event.waitUntil(self.registration.showNotification('YippiYappi', { body: data.body, icon: '/pwa-192.png' }))
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(clients.openWindow('/'))
})
`)

fs.writeFileSync('src/lib/push.js', `import { supabase } from './supabase.js'

export async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window))
    throw new Error('Open YippiYappi from your home screen first.')
  // Must be the first thing after your tap, or iPhone will not ask
  if ((await Notification.requestPermission()) !== 'granted')
    throw new Error('Notifications are blocked in your phone settings.')
  const worker = await navigator.serviceWorker.getRegistration()
  if (!worker) throw new Error('This only works on the published app.')
  await navigator.serviceWorker.ready
  const key = import.meta.env.VITE_VAPID_PUBLIC_KEY
  if (!key) throw new Error('The notification key is missing in Vercel.')
  const subscription = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  const { endpoint, keys } = subscription.toJSON()
  const { error } = await supabase.from('push_subscriptions')
    .upsert({ endpoint, p256dh: keys.p256dh, auth_key: keys.auth }, { onConflict: 'endpoint' })
  if (error) throw error
}

export async function disablePush() {
  try {
    const worker = await navigator.serviceWorker?.getRegistration()
    const subscription = await worker?.pushManager.getSubscription()
    if (!subscription) return
    await supabase.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint)
    await subscription.unsubscribe()
  } catch { /* logging out should still work */ }
}
`)

fs.mkdirSync('private-setup', { recursive: true })
fs.writeFileSync('private-setup/1-table.sql', `create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth_key text not null,
  last_sent date
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
create policy "own devices" on public.push_subscriptions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
notify pgrst, 'reload schema';
`)

fs.writeFileSync('private-setup/2-secrets.txt', `VAPID_PUBLIC_KEY=${publicKey}
VAPID_PRIVATE_KEY=${jwk.d}
VAPID_SUBJECT=mailto:${email}
CRON_SECRET=${cronSecret}
`)

fs.writeFileSync('private-setup/3-function.ts', `import webpush from 'npm:web-push@3.6.7'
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
`)

fs.writeFileSync('private-setup/4-timer.sql', `-- Checks every minute whether it is reminder time
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('yippiyappi-reminders', '* * * * *', $$
  select net.http_post(
    url := '${url.replace(/\/$/, '')}/functions/v1/send-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '${cronSecret}'),
    body := '{}'::jsonb
  );
$$);
`)
console.log('Done! Now follow the steps for the private-setup folder.')

import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (name: string) => Deno.env.get(name)!;

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  if (req.headers.get("x-test-secret") !== env("CRON_SECRET")) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const { user_id } = await req.json();

    if (!user_id) {
      return Response.json({ error: "Missing user_id" }, { status: 400 });
    }

    const secretKey = Deno.env.get("SUPABASE_SECRET_KEYS")
      ? JSON.parse(env("SUPABASE_SECRET_KEYS")).default
      : env("SUPABASE_SERVICE_ROLE_KEY");

    webpush.setVapidDetails(
      env("VAPID_SUBJECT"),
      env("VAPID_PUBLIC_KEY"),
      env("VAPID_PRIVATE_KEY")
    );

    const db = createClient(env("SUPABASE_URL"), secretKey);

    const { data: devices, error } = await db
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", user_id);

    if (error) throw error;

    if (!devices?.length) {
      return Response.json({ error: "No subscribed device found" }, { status: 404 });
    }

    let sent = 0;

    for (const device of devices) {
      try {
        await webpush.sendNotification(
          {
            endpoint: device.endpoint,
            keys: {
              p256dh: device.p256dh,
              auth: device.auth_key
            }
          },
          JSON.stringify({
            body: "Hehe, your YippiYappi test notification is working! ♡"
          })
        );
        sent++;
      } catch (error) {
        console.error("Push delivery failed:", error);
      }
    }

    return Response.json({ sent, total: devices.length });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Test notification failed" }, { status: 500 });
  }
});

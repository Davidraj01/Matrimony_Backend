import * as webpush from "web-push";
import PushSubscription from "../models/PushSubscription.js";

let configured = false;
function ensureConfigured() {
  if (configured) return true;
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return false;
  webpush.setVapidDetails(
    VAPID_SUBJECT || "mailto:support@example.com",
    VAPID_PUBLIC_KEY,
    VAPID_PRIVATE_KEY,
  );
  configured = true;
  return true;
}

// Sends one browser push to every subscription on file for the given user
// ids. Silently skips entirely if VAPID keys aren't set, so a deployment
// that hasn't configured push yet doesn't error — it just doesn't push
// (the in-app Notification record this is called alongside still gets
// created either way).
export async function sendPushToUsers(userIds, { title, body, url } = {}) {
  if (!ensureConfigured() || !userIds?.length) return { sent: 0 };

  const subs = await PushSubscription.find({ user: { $in: userIds } });
  const payload = JSON.stringify({ title, body, url: url || "/" });

  let sent = 0;
  await Promise.all(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload,
        );
        sent++;
      } catch (err) {
        // 404/410 = the browser unsubscribed or the subscription expired —
        // stop trying to reach it. Any other error, leave it for next time.
        if (err.statusCode === 404 || err.statusCode === 410) {
          await PushSubscription.deleteOne({ _id: sub._id });
        }
      }
    }),
  );
  return { sent };
}

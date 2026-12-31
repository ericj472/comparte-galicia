import webpush from "web-push";
import { getSql } from "@/lib/db";

export async function notifyAdmin(title: string, body: string, url = "/admin") {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@compartegalicia.app";

  if (!publicKey || !privateKey) return;

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const sql = await getSql();
  const subs = await sql<{ endpoint: string; p256dh: string; auth: string }>`
    select endpoint, p256dh, auth from admin_push
  `;

  const payload = JSON.stringify({ title, body, url });

  await Promise.allSettled(
    subs.map((sub) =>
      webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payload
      )
    )
  );
}

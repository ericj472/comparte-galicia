import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";

export const Route = createFileRoute("/api/admin/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json();
        const password = String(body?.password ?? "");
        const expected = process.env.ADMIN_PASSWORD;

        if (!expected || password !== expected) {
          return json({ ok: false }, { status: 401 });
        }
        return json({ ok: true });
      },
    },
  },
});

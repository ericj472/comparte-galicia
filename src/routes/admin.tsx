import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { FEE_LABEL } from "@/lib/config";
import { formatRideDate } from "@/lib/dates";
import { formatEuros } from "@/lib/format";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

type PendingBooking = {
  id: number;
  passengerName: string;
  passengerPhone: string;
  seats: number;
  feeCents: number;
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  driverName: string;
};

function AdminPage() {
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [bookings, setBookings] = useState<PendingBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  const authenticated = !!token;

  // Restaurar sesión
  useEffect(() => {
    const saved = sessionStorage.getItem("adminToken");
    if (saved) setToken(saved);
  }, []);

  async function loadPending() {
    if (!token) return;
    try {
      const res = await fetch("/api/admin/pending", {
        headers: { "x-admin-token": token },
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBookings(data.bookings ?? []);
      setError(null);
    } catch {
      setError("No se han podido cargar las reservas");
    }
  }

  useEffect(() => {
    if (!authenticated) return;
    void loadPending();
    const interval = setInterval(() => void loadPending(), 12000);
    return () => clearInterval(interval);
  }, [authenticated, token]);

  async function confirm(id: number) {
    if (!token) return;
    const res = await fetch("/api/admin/confirm", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-token": token,
      },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setBookings((prev) => prev.filter((b) => b.id !== id));
    }
  }

  async function login() {
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      const data = await res.json();
      setToken(data.token);
      sessionStorage.setItem("adminToken", data.token);
    } else {
      setError("Contraseña incorrecta");
    }
  }

  async function enableAdminNotifications() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setNotifStatus("Tu navegador no soporta notificaciones");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setNotifStatus("Permiso denegado");
      return;
    }
    const reg = await navigator.serviceWorker.register("/sw.js");
    const vapid = import.meta.env.VITE_VAPID_PUBLIC_KEY;
    if (!vapid) {
      setNotifStatus("Falta la clave pública");
      return;
    }
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(vapid),
    });
    await fetch("/api/admin/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscription: sub }),
    });
    setNotifStatus("Notificaciones de admin activadas en este dispositivo");
  }

  function urlBase64ToUint8Array(base64String: string) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  if (!authenticated) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-6">
        <h1 className="font-display text-3xl font-semibold">Administración</h1>
        <p className="text-sm text-muted">Introduce la contraseña de administrador</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-line px-4 py-3"
          placeholder="Contraseña"
          onKeyDown={(e) => e.key === "Enter" && void login()}
        />
        <Button full onClick={() => void login()}>
          Entrar
        </Button>
        {error && <p className="text-sm text-clay">{error}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="font-display text-3xl font-semibold">Reservas pendientes</h1>
      <p className="text-sm text-muted">Se actualiza solo cada 12 segundos. Marca como pagadas cuando te llegue el Bizum.</p>

      <div className="rounded-card bg-pine-soft p-4">
        <Button onClick={() => void enableAdminNotifications()}>
          Activar notificaciones solo para mí
        </Button>
        {notifStatus && <p className="mt-2 text-sm">{notifStatus}</p>}
        <p className="mt-2 text-xs text-muted">
          Recibirás un aviso push en este dispositivo aunque tengas la app cerrada.
        </p>
      </div>

      {loading && bookings.length === 0 && <p>Cargando…</p>}
      {!loading && bookings.length === 0 && (
        <p className="text-sm text-muted">No hay reservas pendientes de pago.</p>
      )}

      <div className="space-y-3">
        {bookings.map((b) => (
          <section key={b.id} className="rounded-card border border-line bg-surface p-4">
            <p className="text-xs font-semibold text-pine uppercase">
              Concepto: RESERVA {b.id} · {FEE_LABEL}
            </p>
            <h2 className="mt-1 font-semibold">
              {b.origin} → {b.destination}
            </h2>
            <p className="text-sm text-muted">
              {formatRideDate(b.departureDate)} · {b.departureTime} · {b.seats} plaza(s)
            </p>
            <p className="text-sm">
              Pasajero: <strong>{b.passengerName}</strong> · {b.passengerPhone}
            </p>
            <p className="text-sm text-muted">Conductor: {b.driverName}</p>
            <p className="text-sm text-muted">Importe: {formatEuros(b.feeCents)}</p>
            <Button className="mt-3" full onClick={() => void confirm(b.id)}>
              Marcar como pagado
            </Button>
          </section>
        ))}
      </div>
    </main>
  );
}

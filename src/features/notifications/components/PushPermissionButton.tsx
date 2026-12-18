"use client";

import { useState } from "react";
import { BellRing } from "lucide-react";
import { CraftButton } from "@/shared/ui";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function PushPermissionButton() {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleEnablePush() {
    setStatusMsg(null);
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      setStatusMsg("Browser ini belum mendukung Web Push Notification.");
      return;
    }

    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatusMsg("Izin notifikasi ditolak browser.");
        return;
      }

      const keyRes = await fetch("/api/push/subscribe");
      const keyJson = (await keyRes.json()) as { data?: { vapidPublicKey: string | null } };
      const vapidKey = keyJson.data?.vapidPublicKey;

      const reg = await navigator.serviceWorker.register("/sw.js");
      if (!vapidKey) {
        setStatusMsg("Service Worker aktif. Tambahkan VAPID key di .env untuk push server.");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });

      const subJson = sub.toJSON();
      const saveRes = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: subJson.endpoint,
          keys: {
            p256dh: subJson.keys?.p256dh ?? "",
            auth: subJson.keys?.auth ?? "",
          },
        }),
      });

      if (!saveRes.ok) {
        setStatusMsg("Gagal menyimpan langganan notifikasi.");
        return;
      }

      setStatusMsg("Notifikasi HP aktif.");
    } catch {
      setStatusMsg("Gagal mengaktifkan notifikasi HP.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <CraftButton type="button" variant="accent" isLoading={busy} onClick={handleEnablePush}>
        <BellRing size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
        Aktifkan Notifikasi HP
      </CraftButton>
      {statusMsg && <span className="text-[11px] font-semibold text-muted">{statusMsg}</span>}
    </div>
  );
}

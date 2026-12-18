"use client";

export type MidtransSnap = {
  pay: (
    token: string,
    callbacks?: {
      onSuccess?: () => void;
      onPending?: () => void;
      onError?: () => void;
      onClose?: () => void;
    },
  ) => void;
};

export async function loadMidtransSnap(
  clientKey: string,
  isProduction: boolean,
): Promise<MidtransSnap | null> {
  if (typeof window === "undefined") return null;

  const win = window as unknown as { snap?: MidtransSnap };
  if (win.snap) return win.snap;

  const src = isProduction
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";

  await new Promise<void>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${src}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => resolve(), { once: true });
      window.setTimeout(resolve, 2500);
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.setAttribute("data-client-key", clientKey);
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.head.appendChild(script);
  });

  return win.snap ?? null;
}

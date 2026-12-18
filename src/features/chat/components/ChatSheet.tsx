"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send } from "lucide-react";
import { BottomSheet, CraftButton } from "@/shared/ui";

type ChatMessageDto = {
  id: string;
  senderId: string;
  senderName: string;
  isMine: boolean;
  message: string;
  createdAt: string;
};

export function ChatSheet({
  open,
  onClose,
  vendorId,
  vendorName,
  customerId,
}: {
  open: boolean;
  onClose: () => void;
  vendorId: string;
  vendorName: string;
  customerId?: string;
}) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");

  const query = useQuery({
    queryKey: ["chat", vendorId, customerId ?? "me"],
    enabled: open && Boolean(vendorId),
    refetchInterval: open ? 5000 : false,
    queryFn: async () => {
      const qs = customerId ? `?customerId=${encodeURIComponent(customerId)}` : "";
      const res = await fetch(`/api/chat/${vendorId}${qs}`);
      const json = (await res.json()) as {
        data?: { vendorName: string; items: ChatMessageDto[] };
        error?: { message?: string };
      };
      if (!res.ok || !json.data) {
        throw new Error(json.error?.message ?? "Gagal memuat chat.");
      }
      return json.data;
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await fetch(`/api/chat/${vendorId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          ...(customerId ? { customerId } : {}),
        }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(json.error?.message ?? "Gagal mengirim pesan.");
      }
    },
    onSuccess: async () => {
      setText("");
      await queryClient.invalidateQueries({
        queryKey: ["chat", vendorId, customerId ?? "me"],
      });
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendMutation.mutate(text.trim());
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={`Chat ${vendorName}`}>
      <div className="flex flex-col gap-3">
        <div className="max-h-72 min-h-40 space-y-2 overflow-y-auto rounded-2xl border border-line bg-base p-3">
          {query.isLoading ? (
            <p className="text-xs text-muted">Memuat percakapan...</p>
          ) : query.isError ? (
            <p className="text-xs font-semibold text-danger">
              {query.error instanceof Error ? query.error.message : "Gagal memuat chat."}
            </p>
          ) : !query.data || query.data.items.length === 0 ? (
            <div className="flex flex-col items-center gap-1 py-8 text-center">
              <MessageCircle size={20} strokeWidth={2} className="text-muted" aria-hidden="true" />
              <p className="text-xs text-muted">Belum ada pesan. Mulai obrolan sekarang.</p>
            </div>
          ) : (
            query.data.items.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.isMine ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl border border-line px-3 py-2 text-xs font-medium ${
                    msg.isMine ? "bg-cyan text-ink" : "bg-card text-fg"
                  }`}
                >
                  <p>{msg.message}</p>
                </div>
                <span className="mt-0.5 text-[10px] text-muted">
                  {new Date(msg.createdAt).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))
          )}
        </div>

        {sendMutation.isError && (
          <p className="text-xs font-semibold text-danger">
            {sendMutation.error instanceof Error
              ? sendMutation.error.message
              : "Gagal mengirim pesan."}
          </p>
        )}

        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            maxLength={500}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tulis pesan ke pedagang..."
            className="min-h-11 flex-1 rounded-xl border border-line bg-base px-3 text-sm text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          />
          <CraftButton
            type="submit"
            disabled={!text.trim() || sendMutation.isPending}
            aria-label="Kirim pesan"
          >
            <Send size={16} strokeWidth={2} aria-hidden="true" />
          </CraftButton>
        </form>
      </div>
    </BottomSheet>
  );
}

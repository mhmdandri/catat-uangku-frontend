"use client";

import Link from "next/link";
import { memo } from "react";
import { ArrowUpRight, Volume2 } from "lucide-react";
import { TransactionApprovalCard } from "@/components/assistant/TransactionApprovalCard";
import { TransferApprovalCard } from "@/components/assistant/TransferApprovalCard";
import { SuggestionChips } from "@/components/assistant/SuggestionChips";
import type { AssistantMessage } from "@/lib/types/assistant";

type Props = {
  msg: AssistantMessage;
  isLatestMessage: boolean;
  isLoading: boolean;
  hasPendingReceipt: boolean;
  isScanningOcr: boolean;
  isVoiceBusy: boolean;
  compact: boolean;
  userFirstName?: string;
  buddyName: string;
  onFinishStreaming: (messageId: string) => void;
  onImageClick: (url: string) => void;
  onPlaySpeech: (text: string) => void;
  onSelectPrompt: (prompt: string) => void;
  onCloseWidget: () => void;
};

export const NataChatMessageItem = memo(function NataChatMessageItem({
  msg,
  isLatestMessage,
  isLoading,
  hasPendingReceipt,
  isScanningOcr,
  isVoiceBusy,
  compact,
  userFirstName,
  buddyName,
  onFinishStreaming,
  onImageClick,
  onPlaySpeech,
  onSelectPrompt,
  onCloseWidget,
}: Props) {
  const isUser = msg.role === "user";
  const msgActions =
    msg.actions && msg.actions.length > 0
      ? msg.actions
      : msg.action
        ? [msg.action]
        : [];
  const showCards = !isUser && !msg.isStreaming && msgActions.length > 0;
  const quickLinkCandidates =
    !isUser && !msg.isStreaming
      ? [...(msg.quickLink ? [msg.quickLink] : []), ...(msg.quickLinks ?? [])]
      : [];
  const visibleQuickLinks = quickLinkCandidates.filter(
    (link, idx, arr) =>
      arr.findIndex((other) => other.href === link.href) === idx
  );
  const showFollowUp =
    !isUser &&
    isLatestMessage &&
    !msg.isStreaming &&
    !msg.isError &&
    !isLoading &&
    !hasPendingReceipt &&
    !isScanningOcr &&
    !isVoiceBusy &&
    Boolean(msg.suggestedPrompts?.length);

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[90%] ${compact ? "sm:max-w-[92%]" : "sm:max-w-[78%]"}`}
      >
        <div
          onClick={() => {
            if (msg.isStreaming) onFinishStreaming(msg.id);
          }}
          className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
            isUser
              ? "bg-emerald-600 text-white rounded-br-sm"
              : msg.isError
                ? "border border-rose-500/30 bg-rose-500/10 text-rose-200 rounded-bl-sm"
                : "border border-border bg-card text-foreground rounded-bl-sm"
          } ${msg.isStreaming ? "cursor-pointer" : ""}`}
        >
          {msg.localImageUrl && (
            <button
              type="button"
              onClick={() => onImageClick(msg.localImageUrl!)}
              title="Klik untuk memperbesar struk"
              className="mb-1.5 block overflow-hidden rounded-lg border border-white/15 transition hover:opacity-90"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={msg.localImageUrl}
                alt="Struk lokal"
                className="h-28 w-24 object-cover"
              />
            </button>
          )}
          {msg.id.startsWith("nata-welcome") && userFirstName
            ? `Halo, ${userFirstName}! Nata siap bantu cek arus kas, cari catatan lama, atau buatkan draf transaksi baru. Mau mulai dari mana?`
            : msg.displayContent ??
              (msg.content.startsWith("[HASIL OCR STRUK]")
                ? "Mengirim foto struk untuk dicatat"
                : msg.content)}
          {msg.isStreaming && (
            <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-emerald-500 align-middle" />
          )}
        </div>

        {!isUser && !msg.isStreaming && !msg.isError && (
          <button
            type="button"
            onClick={() => onPlaySpeech(msg.content)}
            title="Bacakan balasan Nata"
            aria-label="Bacakan balasan Nata"
            className="mt-1 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-muted-foreground transition hover:bg-muted hover:text-emerald-400"
          >
            <Volume2 className="h-3 w-3" />
            Dengarkan
          </button>
        )}

        {visibleQuickLinks.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {visibleQuickLinks.map((link) => (
              <Link
                key={`${link.href}-${link.label}`}
                href={link.href}
                onClick={() => {
                  if (compact) onCloseWidget();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-400 transition hover:bg-emerald-500/20"
              >
                {link.label}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ))}
          </div>
        )}

        {showCards &&
          msgActions.map((act, idx) => {
            const cardStatus =
              msg.cardStatuses?.[idx] ?? msg.cardStatus ?? "pending";
            return act.type === "create_transfer" ? (
              <TransferApprovalCard
                key={`${msg.id}-card-${idx}`}
                messageId={msg.id}
                cardIndex={idx}
                draft={act}
                status={cardStatus}
              />
            ) : (
              <TransactionApprovalCard
                key={`${msg.id}-card-${idx}`}
                messageId={msg.id}
                cardIndex={idx}
                draft={act}
                status={cardStatus}
              />
            );
          })}

        {showFollowUp && (
          <SuggestionChips
            prompts={msg.suggestedPrompts ?? []}
            onSelect={onSelectPrompt}
            ariaLabel={`Saran lanjutan dari ${buddyName}`}
            className="mt-2"
          />
        )}
      </div>
    </div>
  );
});

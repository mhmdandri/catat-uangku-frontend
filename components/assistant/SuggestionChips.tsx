"use client";

type Props = {
  prompts: string[];
  onSelect: (prompt: string) => void;
  ariaLabel?: string;
  className?: string;
};

function formatPromptLabel(prompt: string): string {
  return prompt.trim() === "Catat pengeluaran"
    ? "Catat pengeluaran..."
    : prompt;
}

export function SuggestionChips({
  prompts,
  onSelect,
  ariaLabel = "Saran pertanyaan",
  className = "",
}: Props) {
  if (prompts.length === 0) return null;
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`flex flex-wrap gap-1.5 ${className}`.trim()}
    >
      {prompts.map((prompt, idx) => (
        <button
          key={`${prompt}-${idx}`}
          type="button"
          onClick={() => onSelect(prompt)}
          className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-[11px] font-medium text-muted-foreground transition hover:border-emerald-500/50 hover:text-foreground"
        >
          {formatPromptLabel(prompt)}
        </button>
      ))}
    </div>
  );
}

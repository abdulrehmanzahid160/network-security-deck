/**
 * ALLOW / DENY chip. Never colour alone: the word, a tick or cross, and a
 * tint. The word itself is ink, because orange text on paper is only ~3.8:1.
 */
export function Verdict({ action, size = 36 }: { action: "ALLOW" | "DENY"; size?: number }) {
  const allow = action === "ALLOW";
  const s = Math.round(size * 0.62);
  return (
    <span
      className={`inline-flex items-center gap-[0.32em] rounded-[8px] px-[0.32em] py-[0.04em] font-mono font-semibold text-ink ${
        allow ? "bg-safe-bg" : "bg-atk-bg"
      }`}
      style={{ fontSize: size }}
    >
      <svg width={s} height={s} viewBox="-24 -24 48 48" aria-hidden className="shrink-0">
        {allow ? (
          <path
            d="M-19 1 C-14 5 -10 10 -6 15 C1 4 8 -7 19 -18"
            fill="none"
            stroke="var(--safe)"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M-15 -16 C-6 -6 3 4 16 16 M15 -15 C6 -5 -4 5 -15 15"
            fill="none"
            stroke="var(--attack)"
            strokeWidth={7}
            strokeLinecap="round"
          />
        )}
      </svg>
      {action}
    </span>
  );
}

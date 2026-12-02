/**
 * §5.5 Packet, drawn centred on (0, 0) inside an <svg>.
 *  good:   56×40 envelope, --safe, flap + two header lines in --paper
 *  attack: 52×52 diamond, --attack, "!" in --paper
 * The shape differs, so colour is never the only signal.
 */
export function Packet({ kind = "good", tag }: { kind?: "good" | "attack"; tag?: string }) {
  const top = kind === "good" ? -20 : -26;
  return (
    <g>
      {tag && (
        <text
          y={top - 14}
          textAnchor="middle"
          className="font-mono"
          fontSize={26}
          fontWeight={600}
          fill="var(--ink)"
        >
          {tag}
        </text>
      )}
      {kind === "good" ? (
        <>
          <rect
            x={-28}
            y={-20}
            width={56}
            height={40}
            rx={8}
            fill="var(--safe)"
            stroke="var(--ink)"
            strokeWidth={3}
          />
          <path
            d="M-22 -14 L0 2 L22 -14"
            fill="none"
            stroke="var(--paper)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M-19 9 H-6 M-19 14 H2"
            stroke="var(--paper)"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <path
            d="M0 -26 L26 0 L0 26 L-26 0 Z"
            fill="var(--attack)"
            stroke="var(--ink)"
            strokeWidth={3}
            strokeLinejoin="round"
          />
          <path d="M0 -12 V3" stroke="var(--paper)" strokeWidth={4} strokeLinecap="round" />
          <circle cx={0} cy={11} r={2.6} fill="var(--paper)" />
        </>
      )}
    </g>
  );
}

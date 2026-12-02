"use client";

import { Caption } from "@/components/visuals/Caption";
import { ConnectionTable, type Connection } from "@/components/visuals/ConnectionTable";
import { Firewall } from "@/components/visuals/Firewall";
import { Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Laptop } from "@/components/visuals/Laptop";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import { ServerRack } from "@/components/visuals/ServerRack";
import type { SlideProps } from "@/lib/deck";
import { roundedPath, route, type Pt } from "@/lib/geometry";
import { FlashMark } from "./S07RuleCheck";
import { Svg } from "./shared";

const GY = 440; // cable and gate height
const SERVER_EDGE = 312;
const LAPTOP_EDGE = 1598;
const WALL_FACE_LEFT = 894; // packet centre stopped at the outside face of the wall

const OUT = route([
  [LAPTOP_EDGE, GY],
  [SERVER_EDGE, GY],
]);
const IN = route([
  [SERVER_EDGE, GY],
  [LAPTOP_EDGE, GY],
]);
const ATTACK_PTS: Pt[] = [
  [238, 640],
  [760, 640],
  [900, GY],
  [960, GY],
];
const ATTACK = route(ATTACK_PTS);

const CONN: Connection = {
  inside: "192.168.1.10:51544",
  outside: "93.184.216.34:443",
  state: "ESTABLISHED",
};

/** Keyframes for the reply: to the wall, wait for the table check, through to the laptop. */
const replyStop = WALL_FACE_LEFT - SERVER_EDGE;
const REPLY = {
  to: [0, 40, replyStop, replyStop, IN.length - 40, IN.length],
  fade: [0, 1, 1, 1, 1, 0],
  times: [0, 0.02, 0.33, 0.56, 0.95, 1],
  duration: 2.25,
};
const attackStop = ATTACK.distAtX(WALL_FACE_LEFT);
const BLOCK = {
  to: [0, 40, attackStop, attackStop, attackStop - 12, attackStop - 12, attackStop - 170],
  fade: [0, 1, 1, 1, 1, 1, 0],
  times: [0, 0.02, 0.38, 0.6, 0.66, 0.78, 1],
  duration: 2.35,
};

/** S09 — a stateful firewall remembers who we talked to, and lets only the replies in. */
export function S09Stateful({ step, instant }: SlideProps) {
  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal instant>
          <Label x={120} y={200} anchor="start" size={30}>
            OUTSIDE
          </Label>
          <Label x={1800} y={200} anchor="end" size={30}>
            INSIDE
          </Label>
          <Ink d={`M${SERVER_EDGE} ${GY} H${LAPTOP_EDGE}`} />
          <ServerRack x={260} y={GY} label="93.184.216.34" />
          <Laptop x={1660} y={GY + 44} label="192.168.1.10" />
          <Firewall x={960} y={GY} />
        </Reveal>

        <Reveal show={step >= 4} instant={instant} duration={0.6}>
          <Ink d={roundedPath(ATTACK_PTS, 40)} />
          <InternetNode x={200} y={640} label="198.51.100.66" />
        </Reveal>

        {step === 1 && (
          <g key="request">
            <Mover
              route={OUT}
              to={[0, 40, OUT.length - 40, OUT.length]}
              fade={[0, 1, 1, 0]}
              times={[0, 0.02, 0.95, 1]}
              duration={2.1}
              instant={instant}
            >
              <Packet tag="TCP:443" />
            </Mover>
          </g>
        )}

        {step === 3 && (
          <g key="reply">
            <Mover route={IN} instant={instant} {...REPLY}>
              <Packet tag="REPLY" />
            </Mover>
            {!instant && <FlashMark kind="tick" x={1016} y={GY - 66} delay={1.3} />}
          </g>
        )}

        {step === 4 && (
          <g key="attack">
            <Mover route={ATTACK} instant={instant} {...BLOCK}>
              <Packet kind="attack" tag="198.51.100.66:443" />
            </Mover>
            {!instant && <FlashMark kind="cross" x={872} y={GY - 72} delay={1.45} />}
          </g>
        )}
      </Svg>

      <ConnectionTable
        x={440}
        y={712}
        rows={step >= 2 ? [CONN] : []}
        writing={step === 2}
        writeDelay={0.15}
        highlight={step === 3 ? 0 : null}
        highlightDelay={0.8}
        dash={step === 4}
        dashDelay={0.95}
        instant={instant}
      />

      <Caption
        text={step >= 4 ? "Nobody asked for this. Blocked." : "It remembers conversations."}
        instant={instant}
      />
    </div>
  );
}

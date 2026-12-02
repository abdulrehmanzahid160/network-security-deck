"use client";

import { motion } from "motion/react";
import { Caption } from "@/components/visuals/Caption";
import { Firewall } from "@/components/visuals/Firewall";
import { Fill, Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Laptop } from "@/components/visuals/Laptop";
import { Cross } from "@/components/visuals/marks";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import { Zone } from "@/components/visuals/Zone";
import type { SlideProps } from "@/lib/deck";
import { rectPath, route, type Pt } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Svg } from "./shared";

const BUS = 700; // the flat backbone
const VENDOR: Pt = [300, 420]; // laptop hinge
const OFFICE = [690, 870, 1050] as const;
const POS = [1370, 1550, 1730] as const;
const FW1 = 560;
const FW2 = 1200;

const toVendor = route([
  [182, 190],
  [300, 376],
]);
const loginPts: Pt[] = [
  [362, 380],
  [470, 380],
  [470, BUS],
  [620, BUS],
];
const login = route(loginPts);
const flatPts: Pt[] = [
  [620, BUS],
  [POS[2], BUS],
  [POS[2], 630],
];
const flat = route(flatPts);
const blockedPts: Pt[] = [
  [362, 380],
  [470, 380],
  [470, BUS],
  [FW1 - 50, BUS],
];
const blocked = route(blockedPts);

const pts = (p: Pt[]) => `M${p.map(([x, y]) => `${x} ${y}`).join(" L")}`;

/** S13 — Target, 2013: one vendor login, a flat network; then segmentation. */
export function S13Target({ step, instant }: SlideProps) {
  const play = !instant;
  const segmented = step >= 4;
  return (
    <div className="absolute inset-0">
      <Svg>
        <Label x={1824} y={150} anchor="end" size={30}>
          2013
        </Label>

        <Reveal instant={instant} duration={1}>
          <InternetNode x={150} y={170} r={34} label="ATTACKER" />
          <Laptop x={VENDOR[0]} y={VENDOR[1]} label="HVAC VENDOR" />
          {/* the vendor's thin link into the store network */}
          <Ink d={pts(loginPts.slice(0, 3))} w={2} order={2} />
          <Ink d={`M470 ${BUS} H${POS[2]}`} order={3} />
          {[...OFFICE, ...POS].map((x, i) => (
            <Ink key={x} d={`M${x} ${BUS} V616`} order={4 + i * 0.3} />
          ))}
          {OFFICE.map((x) => (
            <Laptop key={x} x={x} y={600} />
          ))}
          {POS.map((x, i) => (
            <Terminal key={x} x={x} hit={step === 3} instant={instant} delay={play ? 0.9 + i * 0.25 : 0} />
          ))}
        </Reveal>

        {/* plain area names; in step 4 the zone labels take over */}
        <motion.g
          initial={false}
          animate={{ opacity: segmented ? 0 : 1 }}
          transition={tr(instant, { duration: dur.fast })}
        >
          <Reveal instant={instant} delay={0.6}>
            <Label x={OFFICE[1]} y={472}>OFFICE</Label>
            <Label x={POS[1]} y={472}>PAYMENT SYSTEMS</Label>
          </Reveal>
        </motion.g>

        {/* the attacker takes over the vendor's machine */}
        <motion.g
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: step >= 1 ? 1 : 0 }}
          transition={tr(instant, { duration: dur.fast, delay: step === 1 && play ? 0.85 : 0 })}
        >
          <path
            d={rectPath(VENDOR[0] - 53, VENDOR[1] - 79, 106, 68, 4)}
            fill="var(--atk-bg)"
            stroke="var(--ink)"
            strokeWidth={2}
          />
          <path d={`M${VENDOR[0]} ${VENDOR[1] - 66} V${VENDOR[1] - 38}`} stroke="var(--attack)" strokeWidth={6} strokeLinecap="round" />
          <circle cx={VENDOR[0]} cy={VENDOR[1] - 26} r={4} fill="var(--attack)" />
        </motion.g>

        {/* orange paths: the login (step 2), then free movement to the tills (step 3) */}
        <OrangePath d={pts(loginPts)} show={step >= 2 && !segmented} instant={instant} delay={0} duration={1.1} />
        <OrangePath d={pts(flatPts)} show={step === 3} instant={instant} delay={0} duration={1.3} />
        <OrangePath d={pts(blockedPts)} show={segmented} instant={instant} delay={1.2} duration={0.8} />

        {/* step 4 — segments with firewalls between vendor access, office and payment */}
        <Reveal show={segmented} instant={instant} delay={0.5} duration={0.8}>
          <Zone x={130} y={300} w={390} h={490} label="VENDOR ACCESS" />
          <Zone x={600} y={420} w={550} h={370} label="OFFICE" />
          <Zone x={1250} y={420} w={574} h={370} label="PAYMENT SYSTEMS" />
        </Reveal>
        <g transform={`translate(${FW1} ${BUS}) scale(0.6)`}>
          <Reveal show={segmented} instant={instant} delay={0.6}>
            <Firewall x={0} y={0} />
          </Reveal>
        </g>
        <g transform={`translate(${FW2} ${BUS}) scale(0.6)`}>
          <Reveal show={segmented} instant={instant} delay={0.75}>
            <Firewall x={0} y={0} />
          </Reveal>
        </g>
        <Cross x={FW1 - 50} y={640} size={0.9} show={segmented} instant={instant} delay={2.1} />

        <AttackPacket step={step} instant={instant} />
      </Svg>

      <Caption
        text={segmented ? "Segmentation contains the damage." : "One vendor login. A flat network."}
        show={step >= 3}
        instant={instant}
      />
    </div>
  );
}

/** The attacker's packet, one fresh run per step. */
function AttackPacket({ step, instant }: { step: number; instant: boolean }) {
  if (step === 1) {
    return (
      <Mover key="s1" route={toVendor} to={[0, toVendor.length]} fade={[0, 1, 1, 0]} times={[0, 0.15, 0.85, 1]} duration={0.9} instant={instant}>
        <Packet kind="attack" />
      </Mover>
    );
  }
  if (step === 2) {
    return (
      <Mover key="s2" route={login} to={[0, login.length]} fade={[0, 1]} times={[0, 0.15]} duration={1.1} instant={instant}>
        <Packet kind="attack" />
      </Mover>
    );
  }
  if (step === 3) {
    return (
      <Mover key="s3" route={flat} to={[0, flat.length]} duration={1.3} instant={instant}>
        <Packet kind="attack" />
      </Mover>
    );
  }
  if (step >= 4) {
    const end = blocked.length;
    return (
      <Mover
        key="s4"
        route={blocked}
        to={[0, end, end - 12]}
        fade={[0, 1, 1]}
        times={[0, 0.88, 1]}
        duration={1.0}
        delay={1.15}
        instant={instant}
      >
        <Packet kind="attack" />
      </Mover>
    );
  }
  return null;
}

function OrangePath({
  d,
  show,
  instant,
  delay,
  duration,
}: {
  d: string;
  show: boolean;
  instant: boolean;
  delay: number;
  duration: number;
}) {
  return (
    <motion.path
      d={d}
      fill="none"
      stroke="var(--attack)"
      strokeWidth={6}
      strokeLinecap="round"
      strokeLinejoin="round"
      initial={instant ? false : { pathLength: 0, opacity: 0 }}
      animate={show ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
      transition={tr(instant, {
        pathLength: show
          ? { duration, delay, ease: ease.inOut }
          : { duration: 0.45, ease: ease.in }, // rewind
        opacity: show ? { duration: 0.05, delay } : { duration: 0.2, delay: 0.3 },
      })}
    />
  );
}

/** A point-of-sale terminal: body, screen, keypad. Its screen turns orange when hit. */
function Terminal({ x, hit, instant, delay }: { x: number; hit: boolean; instant: boolean; delay: number }) {
  const body = rectPath(x - 42, 500, 84, 116, 8);
  const screen = rectPath(x - 30, 512, 60, 38, 4);
  const keys = [0, 1, 2].flatMap((c) => [0, 1].map((r) => `M${x - 18 + c * 18} ${570 + r * 18} h0.1`)).join(" ");
  return (
    <g>
      <Fill d={body} fill="var(--paper)" />
      <Fill d={body} />
      <motion.path
        d={screen}
        initial={false}
        animate={{ fill: hit ? "var(--atk-bg)" : "var(--paper)" }}
        transition={tr(instant, { duration: dur.fast, delay: hit ? delay : 0 })}
      />
      <Ink d={body} />
      <Ink d={screen} w={2} order={1} />
      <Ink d={keys} w={7} order={2} />
      <motion.g
        initial={false}
        animate={{ opacity: hit ? 1 : 0 }}
        transition={tr(instant, { duration: dur.fast, delay: hit ? delay : 0 })}
      >
        <path d={`M${x} 520 V536`} stroke="var(--attack)" strokeWidth={5} strokeLinecap="round" />
        <circle cx={x} cy={543} r={3} fill="var(--attack)" />
      </motion.g>
    </g>
  );
}

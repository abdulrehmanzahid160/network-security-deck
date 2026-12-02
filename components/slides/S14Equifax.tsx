"use client";

import { motion, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { useSlide } from "@/components/engine/SlideContext";
import { Caption } from "@/components/visuals/Caption";
import { Counter } from "@/components/visuals/Counter";
import { useClock } from "@/components/visuals/Flow";
import { Fill, Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Packet } from "@/components/visuals/Packet";
import type { SlideProps } from "@/lib/deck";
import { rectPath, route, type Route } from "@/lib/geometry";
import { dur, ease, tr } from "@/lib/motion";
import { Svg } from "./shared";

const IN_Y = 552;
const OUT_Y = 652;
const DEVICE = { x: 790, y: 500, w: 220, h: 200 };
const STORE_X = 1480;
const SPEED = 300;
const PERIOD = 6;

const inbound = route([
  [264, IN_Y],
  [STORE_X - 48, IN_Y],
]);
const outbound = route([
  [STORE_X - 48, OUT_Y],
  [254, OUT_Y],
]);
/** seconds after leaving at which an inbound packet is inside the device */
const AT_DEVICE = (900 - 264) / SPEED;

const IN_STARTS = [0, 1.5, 3, 4.5];
const OUT_STARTS = [0.4, 1.9, 3.4, 4.9];

const loop = (t: number, start: number) => {
  const v = (t - start) % PERIOD;
  return v < 0 ? v + PERIOD : v;
};

/** S14 — Equifax, 2017: the inspection device's certificate expired; nobody noticed. */
export function S14Equifax({ step, instant }: SlideProps) {
  const { preview } = useSlide();
  const reduced = useReducedMotion() ?? false;
  const clock = useClock(!preview && !reduced, 2.6);
  const expired = step >= 1;
  const leaking = step >= 2;

  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal instant={instant} duration={1}>
          <Ink d="M900 300 V860" dash="10 12" w={2} color="var(--line)" />
          <InternetNode x={210} y={600} r={44} label="INTERNET" />
          <Ink d={`M264 ${IN_Y} H${STORE_X - 48} M254 ${OUT_Y} H${STORE_X - 48}`} order={2} />
          <Store x={STORE_X} y={530} />
          <Label x={STORE_X} y={712}>DATA</Label>
        </Reveal>

        {/* the inspection device sits on the border, its certificate badge on top */}
        <Reveal instant={instant} delay={0.4} duration={0.8}>
          <Fill d={rectPath(DEVICE.x, DEVICE.y, DEVICE.w, DEVICE.h, 14)} fill="var(--paper)" />
          <Fill d={rectPath(DEVICE.x, DEVICE.y, DEVICE.w, DEVICE.h, 14)} />
          <Ink d={rectPath(DEVICE.x, DEVICE.y, DEVICE.w, DEVICE.h, 14)} />
          <Ink d="M812 676 H860 M812 664 H860" w={2} color="var(--ink-2)" order={2} />
          <Label x={900} y={750}>INSPECTION</Label>
          <Badge />
        </Reveal>

        {/* traffic in: checked at the device while the certificate is valid */}
        {IN_STARTS.map((s) => (
          <LoopPacket key={`in${s}`} clock={clock} route={inbound} start={s} />
        ))}
        <motion.g
          initial={false}
          animate={{ opacity: expired ? 0 : 1 }}
          transition={tr(instant, { duration: dur.fast })}
        >
          {IN_STARTS.map((s) => (
            <Magnifier key={`m${s}`} clock={clock} start={s} />
          ))}
        </motion.g>

        {/* traffic out: stolen data leaving through the device, unchecked */}
        <motion.g
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: leaking ? 1 : 0 }}
          transition={tr(instant, { duration: dur.base, ease: ease.out })}
        >
          {leaking &&
            OUT_STARTS.map((s) => (
              <LoopPacket key={`out${s}`} clock={clock} route={outbound} start={s} kind="attack" tag="DATA" />
            ))}
        </motion.g>

        {/* the stamp: EXPIRED */}
        <motion.g
          initial={instant ? false : { opacity: 0 }}
          animate={{ opacity: expired ? 1 : 0 }}
          transition={tr(instant, { duration: dur.fast, ease: ease.out })}
        >
          <g transform="rotate(-6 1005 478)">
            <path d={rectPath(930, 454, 150, 48, 6)} fill="var(--atk-bg)" stroke="var(--attack)" strokeWidth={4} />
            <text x={1005} y={488} textAnchor="middle" className="font-mono" fontSize={28} fontWeight={600} fill="var(--ink)">
              EXPIRED
            </text>
          </g>
        </motion.g>
      </Svg>

      <motion.div
        className="absolute top-[280px] right-[96px] flex items-baseline gap-[20px] font-mono"
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: leaking ? 1 : 0 }}
        transition={tr(instant, { duration: dur.fast })}
      >
        <span className="text-[36px] font-semibold text-ink-2">DAY</span>
        <Counter
          from={38}
          to={76}
          run={leaking}
          instant={instant || step > 2}
          duration={2.2}
          className="text-[104px] leading-none font-semibold text-ink"
        />
      </motion.div>

      <Caption text="A firewall is only as good as its configuration." show={step >= 3} instant={instant} />
    </div>
  );
}

function LoopPacket({
  clock,
  route: r,
  start,
  kind = "good",
  tag,
}: {
  clock: MotionValue<number>;
  route: Route;
  start: number;
  kind?: "good" | "attack";
  tag?: string;
}) {
  const travel = r.length / SPEED;
  const x = useTransform(clock, (t) => r.at(loop(t, start) * SPEED)[0]);
  const y = useTransform(clock, (t) => r.at(loop(t, start) * SPEED)[1]);
  const opacity = useTransform(clock, (t) => {
    const l = loop(t, start);
    return l > travel ? 0 : Math.max(0, Math.min(1, l / 0.4, (travel - l) / 0.4));
  });
  return (
    <motion.g style={{ x, y, opacity }}>
      <Packet kind={kind} tag={tag} />
    </motion.g>
  );
}

/** A small magnifier that shows while a packet is inside the device. */
function Magnifier({ clock, start }: { clock: MotionValue<number>; start: number }) {
  const opacity = useTransform(clock, (t) => {
    const l = loop(t, start) - (AT_DEVICE - 0.25);
    return l < 0 || l > 0.75 ? 0 : Math.min(1, l / 0.12, (0.75 - l) / 0.2);
  });
  return (
    <motion.g style={{ opacity }}>
      <circle cx={890} cy={528} r={13} fill="var(--paper)" stroke="var(--ink)" strokeWidth={3} />
      <path d="M899 537 L912 550" stroke="var(--ink)" strokeWidth={5} strokeLinecap="round" />
    </motion.g>
  );
}

/** Certificate badge on the device: a card with lines and a seal. */
function Badge() {
  const card = rectPath(950, 446, 110, 66, 8);
  return (
    <g>
      <Fill d={card} fill="var(--paper)" order={3} />
      <Ink d={card} order={3} />
      <Ink d="M964 466 H1010 M964 480 H1000 M964 494 H1004" w={2} color="var(--ink-2)" order={4} />
      <Ink d="M1034 494 a11 11 0 1 0 0.1 0 M1028 503 L1024 520 M1040 503 L1044 520" w={2.5} order={5} />
    </g>
  );
}

/** Data store cylinder, origin = centre of the top ellipse. */
function Store({ x, y }: { x: number; y: number }) {
  const rx = 48;
  const ry = 14;
  const h = 112;
  const body = `M${x - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} V${y}`;
  const top = `M${x - rx} ${y} A${rx} ${ry} 0 1 0 ${x + rx} ${y} A${rx} ${ry} 0 1 0 ${x - rx} ${y}`;
  const bands = `M${x - rx} ${y + 38} A${rx} ${ry} 0 0 0 ${x + rx} ${y + 38} M${x - rx} ${y + 75} A${rx} ${ry} 0 0 0 ${x + rx} ${y + 75}`;
  return (
    <g>
      <Fill d={`${body} Z`} />
      <Fill d={top} fill="var(--paper)" />
      <Ink d={body} />
      <Ink d={top} order={1} />
      <Ink d={bands} w={2} order={2} />
    </g>
  );
}

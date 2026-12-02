"use client";

import { Caption } from "@/components/visuals/Caption";
import { Firewall } from "@/components/visuals/Firewall";
import { Fill, Ink, Label, Reveal } from "@/components/visuals/ink";
import { InternetNode } from "@/components/visuals/InternetNode";
import { Laptop } from "@/components/visuals/Laptop";
import { Cross, Tick } from "@/components/visuals/marks";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import { ServerRack } from "@/components/visuals/ServerRack";
import { Zone } from "@/components/visuals/Zone";
import type { SlideProps } from "@/lib/deck";
import { rectPath, route } from "@/lib/geometry";
import { Svg } from "./shared";

const Y = 600; // the backbone every zone hangs off
const PERIM = 520;
const INNER = 1160;
const WEB = 760;
const MAIL = 940;
const STAFF = [1370, 1540] as const;
const DB = 1720;

const PACKET_ROUTE = route([
  [358, Y],
  [WEB, Y],
  [WEB, 540],
  [WEB, Y],
  [INNER - 66, Y],
]);
const AT_SERVER = 402 + 60;
const AT_WALL = PACKET_ROUTE.length;

/** S12 — perimeter, DMZ, internal firewall, LAN; then host firewalls on every machine. */
export function S12Placement({ step, instant }: SlideProps) {
  const play = step === 3 && !instant;
  return (
    <div className="absolute inset-0">
      <Svg>
        {/* step 0 — the internet and the perimeter firewall */}
        <Reveal instant={instant} duration={0.9}>
          <Ink d="M190 470 L320 600 L200 730 M110 600 L320 600" w={2} color="var(--line)" />
          <InternetNode x={110} y={600} r={22} faint />
          <InternetNode x={190} y={470} r={34} />
          <InternetNode x={320} y={600} r={38} />
          <InternetNode x={200} y={730} r={34} />
          <Ink d={`M358 ${Y} H${PERIM}`} order={3} />
          <Label x={110} y={404} anchor="start" size={30}>
            INTERNET
          </Label>
        </Reveal>
        <Reveal instant={instant} delay={0.3}>
          <Firewall x={PERIM} y={Y} label="PERIMETER" />
        </Reveal>

        {/* step 1 — the DMZ with the public servers */}
        <Reveal show={step >= 1} instant={instant} duration={0.9}>
          <Zone x={620} y={300} w={440} h={540} label="DMZ" />
          <Ink d={`M${PERIM} ${Y} H${INNER}`} order={1} />
          <Ink d={`M${WEB} ${Y} V534 M${MAIL} ${Y} V534`} order={3} />
          <ServerRack x={WEB} y={440} scale={0.85} />
          <ServerRack x={MAIL} y={440} scale={0.85} />
          <Label x={WEB} y={662}>WEB</Label>
          <Label x={MAIL} y={662}>MAIL</Label>
        </Reveal>

        {/* step 2 — internal firewall and the internal LAN */}
        <Reveal show={step >= 2} instant={instant} delay={0.1}>
          <Firewall x={INNER} y={Y} label="INTERNAL" />
        </Reveal>
        <Reveal show={step >= 2} instant={instant} delay={0.5} duration={0.9}>
          <Zone x={1250} y={300} w={574} h={540} label="INTERNAL LAN" />
          <Ink d={`M${INNER} ${Y} H${DB}`} order={1} />
          <Ink d={`M${STAFF[0]} ${Y} V536 M${STAFF[1]} ${Y} V536 M${DB} ${Y} V564`} order={3} />
          <Laptop x={STAFF[0]} y={520} />
          <Laptop x={STAFF[1]} y={520} />
          <Database x={DB} y={450} />
          <Label x={STAFF[0]} y={662}>STAFF</Label>
          <Label x={STAFF[1]} y={662}>STAFF</Label>
          <Label x={DB} y={662}>DATABASE</Label>
        </Reveal>

        {/* step 3 — internet → web server is fine; web server → database is not */}
        {step >= 3 && (
          <Mover
            route={PACKET_ROUTE}
            to={play ? [0, AT_SERVER, AT_SERVER, AT_WALL, AT_WALL - 12] : [AT_WALL - 12]}
            times={play ? [0, 0.36, 0.5, 0.9, 1] : undefined}
            fade={play ? [0, 1, 1, 1, 1] : undefined}
            duration={2.4}
            instant={instant}
          >
            <Packet />
          </Mover>
        )}
        <Tick x={PERIM + 52} y={520} size={0.8} show={step >= 3} instant={instant} delay={0.45} />
        <Tick x={WEB + 72} y={474} size={0.8} show={step >= 3} instant={instant} delay={0.95} />
        <Cross x={INNER - 62} y={524} size={0.85} show={step >= 3} instant={instant} delay={2.2} />

        {/* step 4 — a small firewall on every host as well */}
        <Reveal show={step >= 4} instant={instant} duration={0.5}>
          <HostBrick x={WEB + 46} y={346} order={0} />
          <HostBrick x={MAIL + 46} y={346} order={1} />
          <HostBrick x={STAFF[0] + 64} y={420} order={2} />
          <HostBrick x={STAFF[1] + 64} y={420} order={3} />
          <HostBrick x={DB + 52} y={430} order={4} />
        </Reveal>
      </Svg>

      <Caption
        text={step >= 4 ? "Network firewall + host firewall." : "Public servers live in the DMZ."}
        show={step >= 1}
        instant={instant}
      />
    </div>
  );
}

/** A tiny two-row brick wall: "this machine has its own firewall". */
function HostBrick({ x, y, order }: { x: number; y: number; order: number }) {
  const bricks = [
    rectPath(x - 19, y - 12, 19, 12, 2),
    rectPath(x, y - 12, 19, 12, 2),
    rectPath(x - 19, y, 10, 12, 2),
    rectPath(x - 9, y, 19, 12, 2),
    rectPath(x + 10, y, 9, 12, 2),
  ];
  return (
    <g>
      <Fill d={rectPath(x - 23, y - 16, 46, 32, 4)} fill="var(--paper)" order={order} />
      {bricks.map((d, i) => (
        <g key={i}>
          <Fill d={d} order={order} />
          <Ink d={d} w={2} order={order} />
        </g>
      ))}
    </g>
  );
}

/** A database: the classic cylinder, origin = centre of the top ellipse. */
function Database({ x, y }: { x: number; y: number }) {
  const rx = 48;
  const ry = 14;
  const h = 100;
  const body = `M${x - rx} ${y} V${y + h} A${rx} ${ry} 0 0 0 ${x + rx} ${y + h} V${y}`;
  const top = `M${x - rx} ${y} A${rx} ${ry} 0 1 0 ${x + rx} ${y} A${rx} ${ry} 0 1 0 ${x - rx} ${y}`;
  const bands = `M${x - rx} ${y + 34} A${rx} ${ry} 0 0 0 ${x + rx} ${y + 34} M${x - rx} ${y + 67} A${rx} ${ry} 0 0 0 ${x + rx} ${y + 67}`;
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

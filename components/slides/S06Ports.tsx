"use client";

import { useEffect, useState } from "react";
import { Building, doorStep, type DoorState } from "@/components/visuals/Building";
import { Caption } from "@/components/visuals/Caption";
import { Label, Reveal } from "@/components/visuals/ink";
import { Mover } from "@/components/visuals/Mover";
import { Packet } from "@/components/visuals/Packet";
import type { SlideProps } from "@/lib/deck";
import { route } from "@/lib/geometry";
import { Svg } from "./shared";

const BX = 860;
const BY = 280;

const DOORS = [
  { port: 22, service: "SSH" },
  { port: 53, service: "DNS" },
  { port: 80, service: "HTTP" },
  { port: 443, service: "HTTPS" },
];

/** Steps 1–4 each send one packet to one door: 443, then 80, then 53, then 22. */
const SENDS = [
  { door: 3, tag: "TCP:443" },
  { door: 2, tag: "TCP:80" },
  { door: 1, tag: "UDP:53" },
  { door: 0, tag: "TCP:22" },
];
const sentAtStep = (door: number) => SENDS.findIndex((s) => s.door === door) + 1;

const TRAVEL = 2.3; // s, whole trip of one packet
const ARRIVE = 0.58; // fraction of TRAVEL when it reaches its door

function doorState(i: number, step: number, arrived: boolean): DoorState {
  if (step >= 5) return i === 3 ? "open" : i === 0 ? "locked" : "closed";
  const at = sentAtStep(i);
  if (step > at) return "open";
  if (step === at) return arrived ? "open" : "closed";
  return "closed";
}

/** True once the current step's packet has reached its door (instantly if `instant`). */
function useArrived(step: number, instant: boolean): boolean {
  const [arrivedStep, setArrivedStep] = useState<number | null>(instant ? step : null);
  useEffect(() => {
    if (instant) return;
    const id = setTimeout(() => setArrivedStep(step), TRAVEL * ARRIVE * 1000 - 150);
    return () => clearTimeout(id);
  }, [step, instant]);
  return instant || arrivedStep === step;
}

/** From the left edge, along the street to the door, then in through it. */
function tripTo(door: number) {
  const [dx, dy] = doorStep(BX, BY, door);
  return {
    route: route([
      [-40, dy],
      [dx, dy],
      [dx, dy - 58],
    ]),
    arriveAt: dx + 40,
  };
}

/** S06 — ports are doors; a firewall decides which ones open. */
export function S06Ports({ step, instant }: SlideProps) {
  const arrived = useArrived(step, instant);
  const send = step >= 1 && step <= 4 ? SENDS[step - 1] : null;
  const doors = DOORS.map((d, i) => ({ ...d, state: doorState(i, step, arrived) }));

  const trip = send ? tripTo(send.door) : null;
  const packetRoute = trip?.route ?? null;
  const arriveAt = trip?.arriveAt ?? 0;

  return (
    <div className="absolute inset-0">
      <Svg>
        <Reveal instant={instant}>
          <Building x={BX} y={BY} ip="192.168.1.10" doors={doors} />
        </Reveal>
        <Reveal instant>
          <Label x={1592} y={BY + 412} anchor="start" size={28} weight={400} color="var(--ink-2)">
            … 65,535 doors
          </Label>
        </Reveal>

        {send && packetRoute && (
          <g key={step}>
            <Mover
              route={packetRoute}
              to={[0, arriveAt, arriveAt, packetRoute.length]}
              fade={[1, 1, 1, 0]}
              times={[0, ARRIVE, 0.74, 1]}
              duration={TRAVEL}
              instant={instant}
            >
              <Packet tag={send.tag} />
            </Mover>
          </g>
        )}
      </Svg>

      <Caption text="A firewall decides which doors open." show={step >= 5} instant={instant} />
    </div>
  );
}

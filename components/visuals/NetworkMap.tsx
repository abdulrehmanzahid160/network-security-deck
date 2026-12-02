"use client";

import type { ReactNode } from "react";
import { roundedPath } from "@/lib/geometry";
import {
  BRANCHES,
  FAINT_NODES,
  GATE,
  LANES,
  LAPTOP_A,
  LAPTOP_B,
  MESH,
  NODES,
  RACK,
  ROUTER,
  UPLINK,
} from "@/lib/map";
import { Firewall } from "./Firewall";
import { InternetNode } from "./InternetNode";
import { Ink, Label, Reveal } from "./ink";
import { Laptop } from "./Laptop";
import { Router } from "./Router";
import { ServerRack } from "./ServerRack";

/**
 * §5.6 The network map used across the deck. Children are drawn in the
 * packet layer (above cables and devices, below the labels).
 */
export function NetworkMap({
  show = true,
  instant = false,
  delay = 0,
  labels = true,
  firewall = "none",
  gate = false,
  compromised = false,
  children,
}: {
  show?: boolean;
  instant?: boolean;
  delay?: number;
  labels?: boolean;
  firewall?: "none" | "up" | "bold";
  gate?: boolean;
  /** laptop A shows the compromised screen */
  compromised?: boolean;
  children?: ReactNode;
}) {
  return (
    <g>
      <Reveal show={show} instant={instant} delay={delay} duration={1.2}>
        {MESH.map(([a, b], i) => (
          <Ink key={i} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} w={2} color="var(--line)" />
        ))}
        <Ink d="M960 420 V900" dash="10 12" w={2} color="var(--line)" />
      </Reveal>

      <Reveal show={show} instant={instant} delay={delay + 0.25} duration={1.4}>
        {([0, 1, 2] as const).map((lane) => (
          <Ink key={lane} d={roundedPath(LANES[lane], 44)} />
        ))}
        <Ink d={roundedPath(UPLINK)} order={4} />
        <Ink d={roundedPath(BRANCHES.rack, 30)} order={8} />
        <Ink d={roundedPath(BRANCHES.laptopA, 30)} order={8} />
        <Ink d={roundedPath(BRANCHES.laptopB, 30)} order={8} />
      </Reveal>

      <Reveal show={show} instant={instant} delay={delay} duration={0.8}>
        {FAINT_NODES.map((n, i) => (
          <InternetNode key={`f${i}`} x={n.x} y={n.y} r={n.r} faint />
        ))}
        {NODES.map((n, i) => (
          <InternetNode key={i} x={n.x} y={n.y} r={n.r} />
        ))}
      </Reveal>

      <Reveal show={show} instant={instant} delay={delay + 1.1} duration={0.8}>
        <Router x={ROUTER[0]} y={ROUTER[1]} />
        <ServerRack x={RACK[0]} y={RACK[1]} />
        <Laptop x={LAPTOP_A[0]} y={LAPTOP_A[1]} compromised={compromised} />
        <Laptop x={LAPTOP_B[0]} y={LAPTOP_B[1]} />
      </Reveal>

      <Reveal show={firewall !== "none" && show} instant={instant} delay={0}>
        <Firewall x={GATE[0]} y={GATE[1]} gate={gate} bold={firewall === "bold"} />
      </Reveal>

      {children}

      <Reveal show={show && labels} instant={instant} delay={delay + 1.4} duration={0.6}>
        <Label x={120} y={452} anchor="start" size={30}>
          THE INTERNET
        </Label>
        <Label x={1278} y={452} anchor="start" size={30}>
          OUR NETWORK
        </Label>
      </Reveal>
    </g>
  );
}

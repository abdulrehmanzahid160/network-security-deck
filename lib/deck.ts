import type { ComponentType } from "react";
import { Stub } from "@/components/slides/Stub";

export type Speaker = "Abdul" | "Abid" | "Both";

export type SlideProps = { step: number; direction: 1 | -1; instant: boolean };

export type SlideDef = {
  id: string; // stable, e.g. 'packet-anatomy'
  title: string; // for presenter view only, never shown on the slide
  speaker: Speaker;
  core: boolean; // false = hidden in short mode
  steps: number; // number of click-steps (≥ 1)
  autoplay?: boolean; // only the intro
  minutes: number; // planned talking time, for the presenter timer
  notes: string[]; // 3–5 keywords for the speaker, never sentences
  handoff?: string; // shown in presenter view at the end of the slide
  Component: ComponentType<SlideProps>;
};

/**
 * The ordered deck. Adding, removing or reordering a slide only happens here.
 * Milestone 1: every slide is drawn by <Stub>, a step demonstrator. Each later
 * milestone swaps in the real component (S00Title, S01Wifi, …).
 */
export const deck: readonly SlideDef[] = [
  {
    id: "title",
    title: "Title",
    speaker: "Abdul",
    core: true,
    steps: 1,
    minutes: 0.3,
    notes: ["greet", "names", "“before we start — a few questions”"],
    Component: Stub,
  },
  {
    id: "q-wifi",
    title: "Question: Wi‑Fi",
    speaker: "Abdul",
    core: true,
    steps: 2,
    minutes: 0.5,
    notes: ["ask", "wait for hands", "“so all of you were on a network”"],
    Component: Stub,
  },
  {
    id: "q-door",
    title: "Question: who answers the door",
    speaker: "Abdul",
    core: true,
    steps: 2,
    minutes: 0.5,
    notes: ["ask", "take 1–2 answers", "don't explain yet"],
    Component: Stub,
  },
  {
    id: "q-stranger",
    title: "Question: the stranger",
    speaker: "Abdul",
    core: true,
    steps: 2,
    minutes: 0.5,
    notes: ["ask", "“lock it? check who it is? keep a list?”", "→ play intro"],
    Component: Stub,
  },
  {
    id: "intro",
    title: "Intro sequence",
    speaker: "Abdul",
    core: true,
    steps: 1,
    autoplay: true,
    minutes: 0.7,
    notes: ["let it play", "stay silent", "then: “That's exactly where we start: firewall rules.”"],
    Component: Stub,
  },
  {
    id: "packet-anatomy",
    title: "Packet anatomy",
    speaker: "Abdul",
    core: true,
    steps: 4,
    minutes: 0.9,
    notes: ["5-tuple", "IP = which machine", "port = which service", "label vs contents"],
    Component: Stub,
  },
  {
    id: "ports-doors",
    title: "Ports are doors",
    speaker: "Abdul",
    core: true,
    steps: 6,
    minutes: 0.9,
    notes: ["65,535 ports", "common ones", "SSH = remote login", "close what you don't use"],
    Component: Stub,
  },
  {
    id: "rule-check",
    title: "The rule check",
    speaker: "Abdul",
    core: true,
    steps: 4,
    minutes: 1.3,
    notes: ["rule list", "first match", "default deny = heart of it", "RDP 3389"],
    Component: Stub,
  },
  {
    id: "rule-order",
    title: "Rule order matters",
    speaker: "Abdul",
    core: false,
    steps: 3,
    minutes: 0.5,
    notes: ["order = security", "misconfiguration", "most real failures are config"],
    Component: Stub,
  },
  {
    id: "stateful",
    title: "Stateful firewall",
    speaker: "Abdul",
    core: true,
    steps: 5,
    minutes: 1.3,
    notes: [
      "stateless vs stateful",
      "connection table",
      "replies allowed automatically",
      "unsolicited = dropped",
    ],
    Component: Stub,
  },
  {
    id: "simulator",
    title: "Live rule simulator",
    speaker: "Both",
    core: true,
    steps: 1,
    minutes: 1.8,
    notes: [
      "1) everything gets in",
      "2) deny tcp port 22",
      "3) default deny",
      "4) allow tcp port 443",
    ],
    handoff: "→ Abid: ‘Now that we know how it decides, where do we actually put it?’",
    Component: Stub,
  },
  {
    id: "types",
    title: "Types of firewall",
    speaker: "Abid",
    core: true,
    steps: 5,
    minutes: 1.5,
    notes: [
      "deeper each time",
      "NGFW = app awareness, IPS",
      "WAF = layer 7, SQL injection",
      "more inspection = more cost",
    ],
    Component: Stub,
  },
  {
    id: "placement",
    title: "Where firewalls sit",
    speaker: "Abid",
    core: true,
    steps: 5,
    minutes: 1.2,
    notes: [
      "perimeter",
      "DMZ",
      "defense in depth",
      "host firewall = ufw / Windows Defender Firewall",
    ],
    Component: Stub,
  },
  {
    id: "case-target",
    title: "Case: Target, 2013",
    speaker: "Abid",
    core: true,
    steps: 5,
    minutes: 1.3,
    notes: ["HVAC vendor credentials", "reached point-of-sale", "~40 million cards", "segmentation"],
    Component: Stub,
  },
  {
    id: "case-equifax",
    title: "Case: Equifax, 2017",
    speaker: "Abid",
    core: false,
    steps: 4,
    minutes: 0.8,
    notes: [
      "unpatched web app (Apache Struts)",
      "expired certificate on inspection device",
      "traffic not inspected",
      "~147 million people",
    ],
    Component: Stub,
  },
  {
    id: "zero-trust",
    title: "Zero trust",
    speaker: "Abid",
    core: true,
    steps: 4,
    minutes: 1.0,
    notes: [
      "perimeter is gone (cloud, remote work)",
      "verify every request",
      "identity + device",
      "least privilege",
    ],
    Component: Stub,
  },
  {
    id: "ai-firewall",
    title: "Firewalls for AI",
    speaker: "Abid",
    core: false,
    steps: 3,
    minutes: 0.5,
    notes: [
      "prompt injection",
      "AI guardrails = firewall for language",
      "same principle: inspect, allow, deny",
    ],
    Component: Stub,
  },
  {
    id: "closing-question",
    title: "Closing question",
    speaker: "Abid",
    core: true,
    steps: 2,
    minutes: 0.3,
    notes: ["ask", "pause", "“your laptop has a firewall — is it on?”"],
    Component: Stub,
  },
  {
    id: "thanks",
    title: "Thanks / Questions",
    speaker: "Both",
    core: true,
    steps: 1,
    minutes: 3,
    notes: ["Abdul: how it works", "Abid: where & why"],
    Component: Stub,
  },
];

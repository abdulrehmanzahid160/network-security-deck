import type { ComponentType } from "react";
import { Intro } from "@/components/slides/Intro";
import { S00Title } from "@/components/slides/S00Title";
import { S01Wifi } from "@/components/slides/S01Wifi";
import { S02Door } from "@/components/slides/S02Door";
import { S03Stranger } from "@/components/slides/S03Stranger";
import { S05Packet } from "@/components/slides/S05Packet";
import { S06Ports } from "@/components/slides/S06Ports";
import { S07RuleCheck } from "@/components/slides/S07RuleCheck";
import { S08RuleOrder } from "@/components/slides/S08RuleOrder";
import { S09Stateful } from "@/components/slides/S09Stateful";
import { S11Types } from "@/components/slides/S11Types";
import { S12Placement } from "@/components/slides/S12Placement";
import { S10Simulator } from "@/components/slides/S10Simulator";
import { S13Target } from "@/components/slides/S13Target";
import { S14Equifax } from "@/components/slides/S14Equifax";
import { S15ZeroTrust } from "@/components/slides/S15ZeroTrust";
import { S16AiFirewall } from "@/components/slides/S16AiFirewall";
import { S17Closing } from "@/components/slides/S17Closing";
import { S18Thanks } from "@/components/slides/S18Thanks";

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
 * Each slide's component lives in components/slides (S00Title … S18Thanks).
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
    Component: S00Title,
  },
  {
    id: "q-wifi",
    title: "Question: Wi‑Fi",
    speaker: "Abdul",
    core: true,
    steps: 2,
    minutes: 0.5,
    notes: ["ask", "wait for hands", "“so all of you were on a network”"],
    Component: S01Wifi,
  },
  {
    id: "q-door",
    title: "Question: who answers the door",
    speaker: "Abdul",
    core: true,
    steps: 2,
    minutes: 0.5,
    notes: ["ask", "take 1–2 answers", "don't explain yet"],
    Component: S02Door,
  },
  {
    id: "q-stranger",
    title: "Question: the stranger",
    speaker: "Abdul",
    core: true,
    steps: 2,
    minutes: 0.5,
    notes: ["ask", "“lock it? check who it is? keep a list?”", "→ play intro"],
    Component: S03Stranger,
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
    Component: Intro,
  },
  {
    id: "packet-anatomy",
    title: "Packet anatomy",
    speaker: "Abdul",
    core: true,
    steps: 4,
    minutes: 0.9,
    notes: ["5-tuple", "IP = which machine", "port = which service", "label vs contents"],
    Component: S05Packet,
  },
  {
    id: "ports-doors",
    title: "Ports are doors",
    speaker: "Abdul",
    core: true,
    steps: 6,
    minutes: 0.9,
    notes: ["65,535 ports", "common ones", "SSH = remote login", "close what you don't use"],
    Component: S06Ports,
  },
  {
    id: "rule-check",
    title: "The rule check",
    speaker: "Abdul",
    core: true,
    steps: 4,
    minutes: 1.3,
    notes: ["rule list", "first match", "default deny = heart of it", "RDP 3389"],
    Component: S07RuleCheck,
  },
  {
    id: "rule-order",
    title: "Rule order matters",
    speaker: "Abdul",
    core: false,
    steps: 3,
    minutes: 0.5,
    notes: ["order = security", "misconfiguration", "most real failures are config"],
    Component: S08RuleOrder,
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
    Component: S09Stateful,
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
    Component: S10Simulator,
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
    Component: S11Types,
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
    Component: S12Placement,
  },
  {
    id: "case-target",
    title: "Case: Target, 2013",
    speaker: "Abid",
    core: true,
    steps: 5,
    minutes: 1.3,
    notes: ["HVAC vendor credentials", "reached point-of-sale", "~40 million cards", "segmentation"],
    Component: S13Target,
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
    Component: S14Equifax,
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
    Component: S15ZeroTrust,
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
    Component: S16AiFirewall,
  },
  {
    id: "closing-question",
    title: "Closing question",
    speaker: "Abid",
    core: true,
    steps: 2,
    minutes: 0.3,
    notes: ["ask", "pause", "“your laptop has a firewall — is it on?”"],
    Component: S17Closing,
  },
  {
    id: "thanks",
    title: "Thanks / Questions",
    speaker: "Both",
    core: true,
    steps: 1,
    minutes: 3,
    notes: ["Abdul: how it works", "Abid: where & why"],
    Component: S18Thanks,
  },
];

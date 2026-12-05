import type { ComponentType } from "react";
import { Intro } from "@/components/slides/Intro";
import { S00Title } from "@/components/slides/S00Title";
import { S07RuleCheck } from "@/components/slides/S07RuleCheck";
import { S12Placement } from "@/components/slides/S12Placement";
import { S10Simulator } from "@/components/slides/S10Simulator";
import { S15ZeroTrust } from "@/components/slides/S15ZeroTrust";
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
 *
 * This is the ~2-minute showcase cut. The full 19-slide talk's components are
 * still in components/slides (S01Wifi, S05Packet, S09Stateful, S13Target, …):
 * add their entries back here to restore it (see git history for the full list).
 */
export const deck: readonly SlideDef[] = [
  {
    id: "title",
    title: "Title",
    speaker: "Abdul",
    core: true,
    steps: 1,
    minutes: 0.15,
    notes: ["greet", "names", "→ let the intro play"],
    Component: S00Title,
  },
  {
    id: "intro",
    title: "Intro sequence",
    speaker: "Abdul",
    core: true,
    steps: 1,
    autoplay: true,
    minutes: 0.6,
    notes: ["let it play", "stay silent", "then: “Firewall rules decide.”"],
    Component: Intro,
  },
  {
    id: "rule-check",
    title: "The rule check",
    speaker: "Abdul",
    core: true,
    steps: 4,
    minutes: 0.35,
    notes: ["top to bottom", "first match wins", "default deny = heart of it"],
    Component: S07RuleCheck,
  },
  {
    id: "simulator",
    title: "Live rule simulator",
    speaker: "Both",
    core: true,
    steps: 1,
    minutes: 0.35,
    notes: ["everything gets in", "deny tcp port 22", "default deny", "allow tcp port 443"],
    handoff: "→ Abid: ‘So where do we actually put it?’",
    Component: S10Simulator,
  },
  {
    id: "placement",
    title: "Where firewalls sit",
    speaker: "Abid",
    core: true,
    steps: 5,
    minutes: 0.25,
    notes: ["perimeter", "DMZ for public servers", "internal firewall", "host firewall too"],
    Component: S12Placement,
  },
  {
    id: "zero-trust",
    title: "Zero trust",
    speaker: "Abid",
    core: true,
    steps: 4,
    minutes: 0.2,
    notes: ["perimeter is gone", "verify every request", "identity + device"],
    Component: S15ZeroTrust,
  },
  {
    id: "thanks",
    title: "Thanks / Questions",
    speaker: "Both",
    core: true,
    steps: 1,
    minutes: 0.1,
    notes: ["Abdul: how it decides", "Abid: where & why"],
    Component: S18Thanks,
  },
];

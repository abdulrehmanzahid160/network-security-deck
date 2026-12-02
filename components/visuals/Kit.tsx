"use client";

import { useState, type ReactNode } from "react";
import { calmFlow, CALM_PERIOD } from "@/lib/packets";
import { Building } from "./Building";
import { Caption } from "./Caption";
import { ConnectionTable } from "./ConnectionTable";
import { Counter } from "./Counter";
import { Firewall } from "./Firewall";
import { Flow } from "./Flow";
import { Reveal } from "./ink";
import { InternetNode } from "./InternetNode";
import { Laptop } from "./Laptop";
import { Cross, Dash, InkCircle, InkUnderline, Tick } from "./marks";
import { NetworkMap } from "./NetworkMap";
import { Packet } from "./Packet";
import { Router } from "./Router";
import { RuleTable } from "./RuleTable";
import { ServerRack } from "./ServerRack";
import { Verdict } from "./Verdict";
import { Zone } from "./Zone";

const TOKENS = ["paper", "ink", "safe", "attack", "ink-2", "line", "grid", "fill", "safe-bg", "atk-bg"];

/** The hidden /kit page: every drawing component in every state (§14, milestone 2). */
export function Kit() {
  const [run, setRun] = useState(0);
  const instant = run === 0;
  return (
    <main className="min-h-screen bg-paper px-12 py-10 text-ink">
      <header className="mb-10 flex items-end justify-between border-b-[3px] border-ink pb-4">
        <div>
          <div className="font-mono text-[18px] text-ink-2">/kit · not linked from the deck</div>
          <h1 className="text-[56px] leading-none font-bold">Drawing kit</h1>
        </div>
        <button
          className="rounded-[8px] border-[3px] border-ink px-4 py-2 font-mono text-[18px] font-semibold hover:bg-fill"
          onClick={() => setRun((n) => n + 1)}
        >
          replay animations
        </button>
      </header>

      <div key={run} className="grid gap-10">
        <Section title="Palette (§5.1)">
          <div className="flex flex-wrap gap-4">
            {TOKENS.map((t) => (
              <div key={t} className="w-[150px]">
                <div
                  className="h-[70px] rounded-[8px] border-2 border-ink"
                  style={{ background: `var(--${t})` }}
                />
                <div className="mt-1 font-mono text-[16px]">--{t}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Packet · good / attack, with tags">
          <Canvas w={700} h={160}>
            <g transform="translate(90 100)"><Packet /></g>
            <g transform="translate(250 100)"><Packet tag="TCP:443" /></g>
            <g transform="translate(430 100)"><Packet kind="attack" /></g>
            <g transform="translate(590 100)"><Packet kind="attack" tag="TCP:22" /></g>
          </Canvas>
        </Section>

        <Section title="Devices · laptop (normal, compromised), server rack, router, internet node (normal, faint)">
          <Canvas w={1240} h={330}>
            <Reveal instant={instant}>
              <Laptop x={110} y={190} label="LAPTOP" />
              <Laptop x={330} y={190} compromised label="COMPROMISED" />
              <ServerRack x={560} y={150} label="SERVER" />
              <Router x={780} y={170} label="ROUTER" />
              <InternetNode x={980} y={160} label="NODE" />
              <InternetNode x={1140} y={160} r={26} faint />
            </Reveal>
          </Canvas>
        </Section>

        <Section title="Building · doors open, closed, locked, and hit (attack reached it)">
          <Canvas w={900} h={560}>
            <Reveal instant={instant}>
              <Building
                x={110}
                y={20}
                ip="192.168.1.10"
                doors={[
                  { port: 22, service: "SSH", state: "locked" },
                  { port: 53, service: "DNS", state: "closed" },
                  { port: 80, service: "HTTP", state: "closed", hit: true },
                  { port: 443, service: "HTTPS", state: "open" },
                ]}
              />
            </Reveal>
          </Canvas>
        </Section>

        <Section title="Firewall · rising, standing, gate highlight, bold">
          <Canvas w={900} h={520}>
            <Reveal instant={instant} delay={0.2}>
              <Firewall x={150} y={260} label="RISING" />
            </Reveal>
            <Reveal instant>
              <Firewall x={400} y={260} label="STANDING" />
              <Firewall x={650} y={260} gate label="GATE" />
            </Reveal>
            <Reveal instant>
              <Firewall x={830} y={260} bold label="BOLD" />
            </Reveal>
          </Canvas>
        </Section>

        <Section title="Zone · marks (tick, cross, dash, ink circle, ink underline)">
          <Canvas w={1240} h={300}>
            <Reveal instant={instant}>
              <Zone x={40} y={50} w={420} h={220} label="DMZ" />
            </Reveal>
            <Tick x={560} y={150} instant={instant} />
            <Cross x={680} y={150} instant={instant} delay={0.3} />
            <Dash x={790} y={150} instant={instant} delay={0.6} />
            <text x={870} y={160} className="font-mono" fontSize={32} fontWeight={600} fill="var(--ink)">
              DESTINATION PORT 443
            </text>
            <InkCircle x={1040} y={149} w={360} h={44} instant={instant} delay={0.8} />
            <InkUnderline x={870} y={250} w={330} instant={instant} delay={1.2} />
          </Canvas>
        </Section>

        <Section title="RuleTable · scan (row 1 no match → row 2 match) · Verdict chips">
          <div className="relative h-[360px]">
            <RuleTable
              x={0}
              y={0}
              instant={instant}
              rules={[
                { id: "a", action: "ALLOW", proto: "tcp", port: "443" },
                { id: "b", action: "DENY", proto: "tcp", port: "22" },
                { id: "c", action: "DENY", proto: "all", port: "—", note: "(default)" },
              ]}
              scan={{ key: run, visit: [0, 1], delay: 0.4 }}
            />
            <div className="absolute top-0 left-[860px] flex flex-col gap-4">
              <Verdict action="ALLOW" />
              <Verdict action="DENY" />
            </div>
          </div>
        </Section>

        <Section title="ConnectionTable · a row writing itself, highlighted">
          <div className="relative h-[220px]">
            <ConnectionTable
              x={0}
              y={0}
              instant={instant}
              writing
              writeDelay={0.3}
              highlight={0}
              highlightDelay={1.6}
              rows={[{ inside: "192.168.1.10:51544", outside: "93.184.216.34:443", state: "ESTABLISHED" }]}
            />
          </div>
        </Section>

        <Section title="Counter (never from 0) · Caption">
          <div className="flex gap-6">
            <div className="relative h-[160px] w-[520px] rounded-[8px] border-2 border-dashed border-line">
              <div className="absolute top-8 left-8 text-[64px] font-semibold">
                <Counter from={5000} to={10000} instant={instant} />{" "}
                <span className="font-mono text-[40px]">/ second</span>
              </div>
            </div>
            <div className="relative h-[160px] w-[1000px] overflow-hidden rounded-[8px] border-2 border-dashed border-line">
              <div className="absolute top-0 right-0 -bottom-[60px] -left-[64px]">
                <Caption text="A firewall decides which doors open." instant={instant} />
              </div>
            </div>
          </div>
        </Section>

        <Section title="NetworkMap · drawn, calm traffic, firewall standing with gate">
          <Canvas w={1920} h={1080} scale={0.62}>
            <NetworkMap instant={instant} firewall="up" gate>
              <Flow items={calmFlow} period={CALM_PERIOD} />
            </NetworkMap>
          </Canvas>
        </Section>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-4 font-mono text-[20px] font-semibold text-ink-2">{title}</h2>
      {children}
    </section>
  );
}

function Canvas({ w, h, scale = 1, children }: { w: number; h: number; scale?: number; children: ReactNode }) {
  return (
    <svg
      width={w * scale}
      height={h * scale}
      viewBox={`0 0 ${w} ${h}`}
      className="overflow-visible rounded-[8px] border-2 border-dashed border-line"
    >
      {children}
    </svg>
  );
}

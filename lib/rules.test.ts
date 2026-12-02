import { describe, expect, it } from "vitest";
import { apply, decide, INITIAL, parse, type Command, type FwState } from "./rules";

function cmd(input: string): Command {
  const r = parse(input);
  if (!r.ok) throw new Error(`expected "${input}" to parse: ${r.error}`);
  return r.command;
}

function run(...inputs: string[]): FwState {
  return inputs.reduce((s, i) => apply(s, cmd(i)).state, INITIAL);
}

const ssh = { proto: "tcp" as const, port: 22, src: "198.51.100.66" };
const web = { proto: "tcp" as const, port: 443, src: "203.0.113.10" };
const dns = { proto: "udp" as const, port: 53, src: "192.0.2.53" };

describe("parser: the spec examples", () => {
  it.each([
    "deny tcp port 22",
    "deny any from 198.51.100.66",
    "allow tcp port 443",
    "deny udp port 53 from 198.51.100.0/24",
    "default deny",
    "up 3",
    "default allow",
    "clear",
    "reset",
    "delete 2",
    "down 1",
  ])("accepts %s", (input) => {
    expect(parse(input).ok).toBe(true);
  });

  it("is case-insensitive and tolerates extra spaces", () => {
    const r = parse("  DENY   Tcp  PORT   22  ");
    expect(r).toMatchObject({ ok: true, command: { type: "rule", rule: { action: "deny", proto: "tcp", port: 22 } } });
  });

  it("reads source IPs and /24 networks", () => {
    expect(cmd("deny any from 198.51.100.66")).toMatchObject({ rule: { source: { kind: "ip" } } });
    expect(cmd("deny udp port 53 from 198.51.100.0/24")).toMatchObject({ rule: { source: { kind: "net24" } } });
    expect(cmd("allow tcp from any")).toMatchObject({ rule: { source: undefined } });
  });
});

describe("parser: bad input never throws, always explains", () => {
  it.each([
    ["dny tcp 22", /Didn't understand "dny tcp 22"\. Try: deny tcp port 22/],
    ["deny icmp port 22", /Didn't understand/],
    ["deny tcp port 0", /out of range/],
    ["deny tcp port 70000", /out of range/],
    ["deny tcp port abc", /Didn't understand/],
    ["deny any from 300.1.1.1", /not an IPv4/],
    ["deny any from 198.51.100.0/16", /not an IPv4/],
    ["deny tcp port 22 please", /Didn't understand/],
    ["default maybe", /Didn't understand/],
    ["up", /Didn't understand/],
    ["delete zero", /Didn't understand/],
    ["", /Type a rule/],
  ])("rejects %j", (input, message) => {
    const r = parse(input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(message);
  });
});

describe("matcher", () => {
  it("starts open: no rules, default allow", () => {
    expect(decide(INITIAL, ssh)).toEqual({ action: "allow", index: null });
  });

  it("first match wins, top to bottom", () => {
    const s = run("allow tcp port 22", "deny tcp port 22");
    expect(decide(s, ssh)).toEqual({ action: "allow", index: 0 });
  });

  it("falls through to the default policy", () => {
    const s = run("deny tcp port 22", "default deny");
    expect(decide(s, web)).toEqual({ action: "deny", index: null });
    expect(decide(run("deny tcp port 22"), web)).toEqual({ action: "allow", index: null });
  });

  it("'any' protocol matches tcp and udp", () => {
    const s = run("deny any port 53");
    expect(decide(s, dns).action).toBe("deny");
    expect(decide(s, { ...dns, proto: "tcp" }).action).toBe("deny");
  });

  it("protocol must match when given", () => {
    expect(decide(run("deny tcp port 53"), dns).action).toBe("allow");
  });

  it("matches a single source IP", () => {
    const s = run("deny any from 198.51.100.66");
    expect(decide(s, ssh).action).toBe("deny");
    expect(decide(s, { ...ssh, src: "198.51.100.67" }).action).toBe("allow");
  });

  it("matches a /24 source", () => {
    const s = run("deny any from 198.51.100.0/24");
    expect(decide(s, { ...ssh, src: "198.51.100.200" }).action).toBe("deny");
    expect(decide(s, { ...ssh, src: "198.51.101.1" }).action).toBe("allow");
  });

  it("the talk's sequence: open → block SSH → default deny → allow HTTPS", () => {
    let s = INITIAL;
    expect(decide(s, ssh).action).toBe("allow");
    s = apply(s, cmd("deny tcp port 22")).state;
    expect(decide(s, ssh).action).toBe("deny");
    s = apply(s, cmd("default deny")).state;
    expect(decide(s, web).action).toBe("deny");
    s = apply(s, cmd("allow tcp port 443")).state;
    expect(decide(s, web)).toEqual({ action: "allow", index: 1 });
    expect(decide(s, dns).action).toBe("deny");
  });
});

describe("rule list commands", () => {
  const base = () => run("deny tcp port 22", "allow tcp port 443", "deny any from 198.51.100.66");

  it("up / down move a rule and change the decision", () => {
    let s = run("allow tcp port 22", "deny any from 198.51.100.66");
    expect(decide(s, ssh).action).toBe("allow");
    s = apply(s, cmd("up 2")).state;
    expect(s.rules.map((r) => r.text)).toEqual(["deny any from 198.51.100.66", "allow tcp port 22"]);
    expect(decide(s, ssh).action).toBe("deny");
    s = apply(s, cmd("down 1")).state;
    expect(decide(s, ssh).action).toBe("allow");
  });

  it("refuses moves past the ends or to missing rules", () => {
    expect(apply(base(), cmd("up 1")).error).toMatch(/already at the top/);
    expect(apply(base(), cmd("down 3")).error).toMatch(/already at the bottom/);
    expect(apply(base(), cmd("up 9")).error).toMatch(/no rule 9/);
  });

  it("delete removes rule K", () => {
    const s = apply(base(), cmd("delete 1")).state;
    expect(s.rules.map((r) => r.text)).toEqual(["allow tcp port 443", "deny any from 198.51.100.66"]);
    expect(apply(INITIAL, cmd("delete 1")).error).toMatch(/no rules/);
  });

  it("clear keeps the policy; reset restores everything", () => {
    const s = apply(apply(base(), cmd("default deny")).state, cmd("clear")).state;
    expect(s).toEqual({ rules: [], policy: "deny" });
    expect(apply(s, cmd("reset")).state).toEqual(INITIAL);
  });
});

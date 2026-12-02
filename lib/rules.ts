/**
 * §10 Live rule simulator: parser and matcher. Pure functions, never throws.
 *
 *   rule    := action proto [port N] [from SOURCE]
 *   action  := allow | deny
 *   proto   := tcp | udp | any
 *   N       := 1–65535
 *   SOURCE  := any | IPv4 | IPv4/24
 *   command := clear | default allow | default deny | delete K | up K | down K | reset
 */

export type Action = "allow" | "deny";
export type Proto = "tcp" | "udp" | "any";
export type Source = { kind: "ip"; ip: number } | { kind: "net24"; net: number };

export type Rule = { action: Action; proto: Proto; port?: number; source?: Source; text: string };

export type Command =
  | { type: "rule"; rule: Rule }
  | { type: "clear" }
  | { type: "default"; policy: Action }
  | { type: "delete"; k: number }
  | { type: "up"; k: number }
  | { type: "down"; k: number }
  | { type: "reset" };

export type ParseResult = { ok: true; command: Command } | { ok: false; error: string };

export type FwState = { rules: Rule[]; policy: Action };
export const INITIAL: FwState = { rules: [], policy: "allow" };

const HINT = "Try: deny tcp port 22";

function fail(input: string, why?: string): ParseResult {
  const shown = input.trim().replace(/\s+/g, " ");
  return { ok: false, error: `${why ?? `Didn't understand "${shown}".`} ${HINT}` };
}

/** "198.51.100.66" → 32-bit number, or null. */
export function parseIp(s: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some((p) => p > 255)) return null;
  return ((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0;
}

export function formatIp(n: number): string {
  return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

function parseSource(s: string): Source | null | "any" {
  if (s === "any") return "any";
  const slash = s.indexOf("/");
  if (slash >= 0) {
    if (s.slice(slash + 1) !== "24") return null;
    const ip = parseIp(s.slice(0, slash));
    return ip === null ? null : { kind: "net24", net: (ip & 0xffffff00) >>> 0 };
  }
  const ip = parseIp(s);
  return ip === null ? null : { kind: "ip", ip };
}

function parseIndex(word: string | undefined): number | null {
  if (!word || !/^\d{1,3}$/.test(word)) return null;
  const k = Number(word);
  return k >= 1 ? k : null;
}

export function parse(input: string): ParseResult {
  const words = input.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return fail(input, "Type a rule.");
  const [head, ...rest] = words;

  switch (head) {
    case "clear":
    case "reset":
      return rest.length === 0 ? { ok: true, command: { type: head } } : fail(input);
    case "default":
      if (rest.length === 1 && (rest[0] === "allow" || rest[0] === "deny")) {
        return { ok: true, command: { type: "default", policy: rest[0] } };
      }
      return fail(input);
    case "delete":
    case "up":
    case "down": {
      const k = parseIndex(rest[0]);
      return rest.length === 1 && k !== null ? { ok: true, command: { type: head, k } } : fail(input);
    }
    case "allow":
    case "deny":
      return parseRule(head, rest, input);
    default:
      return fail(input);
  }
}

function parseRule(action: Action, rest: string[], input: string): ParseResult {
  const proto = rest[0];
  if (proto !== "tcp" && proto !== "udp" && proto !== "any") return fail(input);
  let i = 1;
  let port: number | undefined;
  let source: Source | undefined;

  if (rest[i] === "port") {
    const w = rest[i + 1];
    if (!w || !/^\d{1,5}$/.test(w)) return fail(input);
    const n = Number(w);
    if (n < 1 || n > 65535) return fail(input, `Port ${n} is out of range (1–65535).`);
    port = n;
    i += 2;
  }
  if (rest[i] === "from") {
    const w = rest[i + 1];
    if (!w) return fail(input);
    const src = parseSource(w);
    if (src === null) return fail(input, `"${w}" is not an IPv4 address or /24.`);
    if (src !== "any") source = src;
    i += 2;
  }
  if (i !== rest.length) return fail(input);

  return { ok: true, command: { type: "rule", rule: { action, proto, port, source, text: ruleText(action, proto, port, source) } } };
}

export function ruleText(action: Action, proto: Proto, port?: number, source?: Source): string {
  let s = `${action} ${proto}`;
  if (port !== undefined) s += ` port ${port}`;
  if (source) s += ` from ${source.kind === "ip" ? formatIp(source.ip) : `${formatIp(source.net)}/24`}`;
  return s;
}

export type SimPacketLike = { proto: "tcp" | "udp"; port: number; src: string };

export function matches(rule: Rule, pkt: SimPacketLike): boolean {
  if (rule.proto !== "any" && rule.proto !== pkt.proto) return false;
  if (rule.port !== undefined && rule.port !== pkt.port) return false;
  if (rule.source) {
    const ip = parseIp(pkt.src);
    if (ip === null) return false;
    if (rule.source.kind === "ip" && rule.source.ip !== ip) return false;
    if (rule.source.kind === "net24" && ((ip & 0xffffff00) >>> 0) !== rule.source.net) return false;
  }
  return true;
}

/** First match wins; otherwise the default policy. `index` is 0-based or null for default. */
export function decide(state: FwState, pkt: SimPacketLike): { action: Action; index: number | null } {
  for (let i = 0; i < state.rules.length; i++) {
    if (matches(state.rules[i], pkt)) return { action: state.rules[i].action, index: i };
  }
  return { action: state.policy, index: null };
}

/** Apply a command. Returns the new state, or an error (state unchanged). */
export function apply(state: FwState, cmd: Command): { state: FwState; error?: string } {
  const n = state.rules.length;
  const outOfRange = (k: number) => ({
    state,
    error: n === 0 ? "There are no rules yet." : `There is no rule ${k}. Rules go from 1 to ${n}.`,
  });
  switch (cmd.type) {
    case "rule":
      return { state: { ...state, rules: [...state.rules, cmd.rule] } };
    case "clear":
      return { state: { ...state, rules: [] } };
    case "reset":
      return { state: INITIAL };
    case "default":
      return { state: { ...state, policy: cmd.policy } };
    case "delete":
      if (cmd.k > n) return outOfRange(cmd.k);
      return { state: { ...state, rules: state.rules.filter((_, i) => i !== cmd.k - 1) } };
    case "up":
    case "down": {
      if (cmd.k > n) return outOfRange(cmd.k);
      const from = cmd.k - 1;
      const to = cmd.type === "up" ? from - 1 : from + 1;
      if (to < 0 || to >= n) {
        return { state, error: `Rule ${cmd.k} is already at the ${cmd.type === "up" ? "top" : "bottom"}.` };
      }
      const rules = [...state.rules];
      [rules[from], rules[to]] = [rules[to], rules[from]];
      return { state: { ...state, rules } };
    }
  }
}

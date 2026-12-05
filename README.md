# Network Security & Firewalls

An animated presentation website for the **Information Security** course at the **National University of Technology (NUTECH), Islamabad**. Presented by **Abdul Rehman (F25607113)** and **Abid Hussain (F25607121)**; instructor **Sir Murtaza Mehdi**. Every slide is a hand-drawn SVG diagram that moves when you press next (packets, ports, rules, firewalls, zones, attacks), with almost no text on screen. It is a static site: it runs from any web host, or from a laptop with no internet.

## Requirements

- Node.js 20 or newer. The current LTS is fine.
- A recent Chrome or Edge to present.

## Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. The deck starts at slide 0.

## Build the static site

```bash
npm run build
```

This writes the whole presentation to `out/`: plain HTML, CSS, JS and fonts, with no server code.

## Run it offline

```bash
npx serve out
```

`npm start` does the same thing. Open the address it prints (usually http://localhost:3000). The deck, the presenter view and the simulator all work with the network unplugged.

## Tests and checks

```bash
npm test           # unit tests: navigation, and the simulator's parser and matcher
npm run lint       # ESLint
npm run typecheck  # TypeScript, strict
```

## Deploy to Vercel

1. Push this repo to GitHub.
2. On vercel.com: **Add New → Project → Import** the repo.
3. Keep the defaults and deploy. `next.config.ts` already sets `output: 'export'`, so Vercel serves it as a static site.

### Custom subdomain

1. In the Vercel project: **Settings → Domains → Add**, e.g. `firewall.yourdomain.com`.
2. At your DNS provider, add a **CNAME** record for that name pointing to `cname.vercel-dns.com`.
3. If your DNS is on Cloudflare, set that record to **DNS only** (grey cloud), not Proxied.

## Presenting

### Keys

| Key | Action |
|---|---|
| → · Space · PageDown · Enter · left click | Next step |
| ← · PageUp · Backspace | Previous step |
| F | Toggle fullscreen |
| B or . | Black screen (toggle) |
| W | White screen (toggle) |
| P | Open the presenter view in a new window |
| G, then digits, then Enter | Jump to a slide. Numbers are 0-based, like the URL: G 7 Enter goes to `/7`. |
| Home / End | First / last slide |
| S | Toggle short mode |
| R | Restart the intro (on the intro slide, slide 4) |
| Escape | Leave the simulator's input box so the keys above work again |

A USB clicker works: it sends PageUp/PageDown, and its "black screen" button usually sends `.` or B. While the screen is black or white, the next key (or a click) only brings the slide back. It does not advance.

### Presenter view on a second screen

Press **P**. A second window opens with:

- the current slide, a preview of the next step, the speaker's name, keyword notes, and the hand-off line
- the total timer, the section timer, planned vs actual time, and the slide and step position

Drag that window onto the laptop screen and keep the main window fullscreen on the projector. Both windows control each other, so you can press keys in either one. The timers start on the first step, and **reset timer** restarts them. You don't need the presenter view on the classroom PC.

### Short mode

The deck is now a ~2-minute showcase: title → the animated intro (~35 s) → the rule check → the live simulator → where firewalls sit → zero trust → questions (7 slides, every one of them core). Short mode (`?mode=short` or **S**) still works, but it only skips slides marked `core: false` in `lib/deck.ts`, and there are none in this cut.

To bring back the full 19-slide talk, add the other slides' entries back to `lib/deck.ts`. Their components are all still in `components/slides`, and the full list is in the git history.

### Addresses

Every step has its own address: `/n?step=k`, where `n` is the 0-based slide number and `k` the 0-based step, e.g. `/9?step=2`. Refreshing the page keeps you where you were. `/` opens slide 0.

### The live rule simulator (slide 10)

Click the `fw>` box and type a command, then press Enter. It starts with no rules and `default allow`, so everything gets in, attacks included.

| Command | Example |
|---|---|
| `allow` / `deny` + `tcp`, `udp` or `any`, optional `port N`, optional `from SOURCE` | `deny tcp port 22` · `allow tcp port 443` · `deny any from 198.51.100.66` · `deny udp port 53 from 198.51.100.0/24` |
| `default allow` / `default deny` | Policy when no rule matches |
| `delete K` | Remove rule K |
| `up K` / `down K` | Move rule K up or down |
| `clear` | Remove all rules (keeps the default policy) |
| `reset` | Rules cleared, default allow, counters back to zero |

Rules are checked top to bottom, and the first match decides. Arrow Up/Down in the box recalls earlier commands. Press Escape to leave the box.

Suggested demo:

1. Let it run. Everything gets in, including the SSH and RDP attacks.
2. `deny tcp port 22`: SSH is blocked.
3. `default deny`: now everything else is blocked too, even the website.
4. `allow tcp port 443`: HTTPS comes back. Only what is allowed gets in.

## Class PC checklist

- **A few days before:** open `/check` on the actual classroom PC. It shows the browser, the screen size, whether fullscreen, BroadcastChannel and the offline cache work, and how long the full deck takes to download. Each line gets a tick or a cross.
- **On the day, during the break:** open the link once and let it load. The service worker caches every slide, so the talk keeps working if the network drops.
- **Before you start:** press **F** for fullscreen.
- **Backup:**
  - a laptop with the built `out/` folder; run `npx serve out` and present from it
  - a phone hotspot if the room network is filtered

## Optional intro music

Put an audio file at `public/intro.mp3` and rebuild. It plays when the intro slide is entered, started by the same keypress. Without the file the intro is silent.

## Compressing a future intro video

If the intro is later replaced by a rendered video, compress it with:

```bash
ffmpeg -i intro-export.mp4 -c:v libx264 -preset veryfast -crf 23 -vf scale=1920:-2 -c:a aac -b:a 128k -movflags +faststart public/intro.mp4
```

Aim for under about 15 MB.

## Project structure

```
app/                    routes: /[slide], /presenter, /check, /kit; layout with fonts and colour tokens
components/engine/      deck controller, stage, keyboard, progress bar, presenter view, black screen
components/visuals/     the drawing kit: packets, devices, building, firewall, tables, marks, captions
components/slides/      one file per slide (S00Title … S18Thanks) and Intro.tsx
lib/deck.ts             the ordered slide list: add, remove or reorder slides only here
lib/rules.ts            simulator parser and matcher (tested in lib/rules.test.ts)
lib/packets.ts          fixed packet schedules for the slides and the simulator
public/sw.js            service worker that keeps the deck available offline
```

`/kit` is a hidden page, not linked from the deck. It shows every drawing component in all its states, with a button to replay the animations.

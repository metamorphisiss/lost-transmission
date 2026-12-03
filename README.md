# The Last Transmission

Our entry for the haX.baby 404 Hackathon (Transmission #002), world **04-A Haunted: "The Last Transmission"**.

Every page that does not exist on this site tunes into **KLST**, a radio station that read out lost-person notices until it went silent at 17:17 on 30 November 1975. The night operator, Mr. Vale, was reading a notice for a lost boy called Ansel when the transmitter died. It was never finished, and every lost request on the web has been queueing behind it since. The visitor's own broken URL is stuck in that queue. Recover the missing lines of the notice, rebuild the radio, tune it to 17.17 and broadcast the whole notice: the line moves, the clock passes 17:17, and the visitor is sent home.

Sound is **off until you turn the speaker on** (bottom left). Everything spoken also appears as text.

- Live: `<your Vercel URL>`
- Tested broken URL: `<your Vercel URL>/deep/missing/route`

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

Requires Node 20+. No environment variables, no backend, no database.

## How the real 404 works

- `app/not-found.tsx` is rendered by Next.js for **every URL that matches no route**, at any depth (`/nope`, `/deep/missing/route`), with a real **HTTP 404** status on direct load and reload. No redirects, no catch-all route.
- The explanation, the visitor's broken path and the **Return home** link are server-rendered, so they work without JavaScript and in a fresh tab with no history. "Home" is also in the fixed header on every screen.
- Real routes (`/`, `/credits`) and every static file (`/_next/static/*`, images, fonts, favicon, audio) return **200**. No `vercel.json` is needed.

```bash
curl -I https://<your-url>/this-does-not-exist   # HTTP/2 404
curl -I https://<your-url>/a/b/c                 # HTTP/2 404
curl -I https://<your-url>/                      # HTTP/2 200
```

## The experience

| Chapter | What the visitor does | The line of the notice it recovers |
| --- | --- | --- |
| Gate | Reads what happened, sees their request stuck in the queue; spots the one board line that is not an ordinary request | Who is lost (antenna) |
| 1 The night | Tunes a dial to five voices from that night; the phone rings once they have heard all five | Where he was last seen |
| 2 The operator | Answers three questions about what they heard; a wrong answer makes him hang up | His mother and the light (valve) |
| 3 The search | Five rooms: scratch a record backwards; find the torn page in the night log and rub the next one with a pencil; pause the tape and find the red torch with the lens; stay completely still while decoys try to move you; read the poster that becomes you | The "stay in the light" line (grille); the route home; the torch (knob); the frequency (crystal) |
| 4 The wall | Find the pair of eyes that never blinks, press and hold | The plea to come home (eye) |
| 5 The broadcast | Rebuild the radio, tune to what is engraved, hear the whole notice; lines never found come through as static | The finale: only a complete notice gets Ansel's reply and moves the clock to 17:18 |

The homepage is the station's front door: a silence counter, and a short index. After the finale it shows the notice as it went out and "back on the air".

Secret for the curious: type `1717` anywhere on the 404.

## Accessibility and performance

- Keyboard: Home is first in tab order; the dial uses arrow keys; drag interactions have button alternatives (scratch, shade the page, pick-then-place parts).
- Screen readers: transcripts in live regions, labelled controls, decorative canvases hidden.
- `prefers-reduced-motion`: no drift, grain, particles or glitches; text appears whole; the loader is a static frame.
- Heavy effects mount only while their scene is near the viewport, run at capped resolution and frame rate, and the archive cards only run their WebGL effect while hovered.
- The carrier-lock loader is pure CSS, silent, plays once per session, and hides itself even without JavaScript.

## Credits

See `/credits` on the site.

- React Bits by David Haz (reactbits.dev), MIT + Commons Clause: Split Flap Text, Letter Glitch, Fuzzy Text, Particle Text, Noise, Halftone Reveal, Grid Scan, Decay Card, Tear Ticket, Dither and others in `components/reactbits`.
- shadcn/ui component pattern on Radix UI primitives (MIT); Motion (MIT).
- Fonts: Jost, JetBrains Mono, Major Mono Display, Rubik Glitch via Fontsource (SIL OFL).
- Night operator image and radio-head portrait: found via Pinterest, original artists unknown (see `/credits`).
- Corridor images and radio-part illustrations: made by our team.
- Sound: 25 CC0 field recordings from Freesound, listed in `public/sound/CREDITS.txt` and on `/credits`, mixed live with the Web Audio API. The pencil-on-paper noise and the "signal locked" chimes are synthesised in code. The homepage's static and interval signal are also synthesised.
- Inspiration: the DARK official guide (dark.netflix.io), for pacing, effects and how the sections are organised. Mood only; nothing copied.

## AI disclosure

Claude (Anthropic), used in the Claude app and in Claude Code: research of reference sites, concept and story, design tokens, code generation, refactors and review. All story and design decisions were reviewed and directed by the team.

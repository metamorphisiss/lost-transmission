# The Last Transmission

Our entry for the haX.baby 404 Hackathon (Transmission #002), world **04-A Haunted: "The Last Transmission"**.

Every page that does not exist on this site tunes into **KLST**, a radio station that went silent at 17:17 and is still broadcasting through the gap. The visitor tunes a dial worn smooth at one frequency, answers a call from the night operator, walks a corridor of the same empty room across five years, and tears a one-way ticket home. Keep scrolling instead and the hour starts again, slightly wrong.

Turn sound on (bottom left) for the full transmission. Sound is off until you click it.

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

- `app/not-found.tsx` is rendered by Next.js for **every URL that matches no route**, at any depth (`/nope`, `/deep/missing/route`), with a real **HTTP 404** status on direct load and reload. No redirects, no catch-all route, no root `loading.tsx`.
- The explanation, the broken path fallback and the **Return home** links are server-rendered, so they work without JavaScript and in a fresh tab with no history.
- Real routes (`/`, `/credits`) and every static file (`/_next/static/*`, images, fonts, favicon) return **200**. No `vercel.json` is needed.

Check after deploying:

```bash
curl -I https://<your-url>/this-does-not-exist   # HTTP/2 404
curl -I https://<your-url>/a/b/c                 # HTTP/2 404
curl -I https://<your-url>/                      # HTTP/2 200
```

## The journey (404 page)

| Scene | What happens | Built with |
| --- | --- | --- |
| Gate | "Nothing is broadcasting here", your broken path in red, Return home / Tune in | Server-rendered; React Bits Particle Text, Noise |
| 1 Receiver | Departure board, glitching letters, a tuning dial; three hidden voices; at 17.17 the signal locks and the way home lights up | React Bits Split Flap Text, Letter Glitch, Fuzzy Text; shadcn-style Slider (Radix) |
| 2 Call | The station rings; slide to answer; the night operator reads the final broadcast; he is only visible where your cursor looks | React Bits Slide Commit, Halftone Reveal, Particle Text |
| 3 Corridor | The same empty room in 1975, 1992, 2009, 2026, 2043; photos rot as you hover; optional game "Hold the Signal" | React Bits Grid Scan, Decay Card; shadcn-style Progress |
| Exit | One-way ticket, "Did you mean" guessed from your URL; tear it to go home | React Bits Tear Ticket |
| Loop | Scroll past the ticket and the Gate returns in another year | |

Everywhere: corner navigation in the style of the DARK site (Home, a clock counting to 17:17, Sound, Skip to exit), and eyes at the edges of the screen that watch your cursor and vanish when you approach.

Secret for the curious: type `1717` anywhere, or win the game.

## Accessibility and performance

- Keyboard: Home link first in tab order; the dial uses arrow keys; every drag interaction has a button alternative.
- Screen readers: transcript in a live region, labelled controls, decorative canvases hidden.
- `prefers-reduced-motion`: no drift, grain, particles or glitches; text appears whole.
- Effects load only when their scene is near the viewport; sound is synthesised with the Web Audio API (no audio files).

## Credits

See `/credits` on the site.

- React Bits by David Haz (reactbits.dev), MIT + Commons Clause: Split Flap Text, Letter Glitch, Fuzzy Text, Particle Text, Noise, Halftone Reveal, Slide Commit, Grid Scan, Decay Card, Tear Ticket, Dither.
- shadcn/ui component pattern on Radix UI primitives (MIT); Motion (MIT).
- Fonts: Jost, JetBrains Mono, Major Mono Display via Fontsource (SIL OFL).
- Night operator image and radio-head portrait: found via Pinterest, original artists unknown.
- Corridor images and radio-part illustrations: made by our team.
- 404 sounds: 25 CC0 recordings from Freesound (full list in `public/sound/CREDITS.txt` and on `/credits`). Homepage sounds: synthesised by our code.
- Inspiration: the DARK official guide (dark.netflix.io), mood only.

## AI disclosure

Claude (Anthropic), used in the Claude app: research of reference sites, concept and story, design document, design tokens, code generation and review.

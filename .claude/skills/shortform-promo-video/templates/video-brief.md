# Video brief template (intent + backing context + output + QA)

Copy to `~/.hermes/cache/scratch/brief-video-<name>.md` and fill before creative work.

```md
# <Project> promo video — <version>

## 1. Intent (why this film exists)
- Product / one-liner:
- Audience & platform (aspect, duration, where they watch, sound-off first?):
- Emotional promise / feeling (e.g. witty composed friend; calm clarity; bold viral reveal):
- One line + one price/URL viewers must remember after scrolling:
- Call to action:

## 2. Backing context (truth & constraints)
- Facts/prices from source of truth (file/line):
- Features/scenes that must appear:
- What must NOT appear / claims not allowed (no fake stats/testimonials, no changed UI data):
- Brand tokens (colors, logo, fonts, mascot):
- Assets available (paths to real UI mockups/screens):
- Reference films/skills + the transferable devices to borrow (not copy):
- Format constraints (e.g. keep 32.0s timeline & VO starts [...]):

## 3. Creative direction
- Chosen style mode (one of the 6 in shortform-promo-video):
- Motion spine (one sentence):
- One hero transition family + allowed accents:
- Beat map: 0–Xs hook → ... → CTA hold
- VO tone & wordplay notes:
- Sound: VO voice + subtle SFX / silent variant for trending audio

## 4. Explicit output spec
- Files & paths (final mp4 + silent + cover + storyboard + captions + SCRIPT.md + README + review.md)
- Video: 1080×1920, 30fps, exact duration, H.264 yuv420p, AAC, faststart, ≤12MB
- Audio levels: loudnorm I=-14 TP=-1.5; mean ≈ -14 dB, peak ≤ -1.5 dB
- Safe zones: keep key content within ~1080×1400 centered; bottom ~420px clear
- Scripts reproducible in scripts/

## 5. Process & QA loop (mandatory)
- Read motion rules/references first.
- Proof frames at every scene peak → inspect → fix → full render.
- Extract 10–12 frames from final MP4 → inspect → fix at least one more pass.
- Log frame timestamps checked + what changed in review.md.
- Report chosen spine, per-scene changes, iteration notes, files/sizes/durations.
```

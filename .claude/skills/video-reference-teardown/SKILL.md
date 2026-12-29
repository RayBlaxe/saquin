---
name: video-reference-teardown
version: 1.0.0
author: Ray / Hermes
license: MIT
description: Use when analyzing reference videos for style/motion.
metadata:
  hermes:
    tags: [video, reference, teardown, motion-design, promo]
    related_skills: [shortform-promo-video]
---

# Video reference teardown (turn reference links into actionable direction)

## When to Use
Use when the user sends reference videos/links (YouTube, Shorts, Reels, TikTok, local files) and asks to "pelajari", "ikuti gaya ini", "bikin videonya kayak gini", or when a promo video needs a style upgrade based on examples. Output = teardown notes + transferable devices + updated reference library, which then feeds the **shortform-promo-video** skill / Claude Code brief.

## Workflow

1. **Collect metadata & transcript.** For each URL, run `web_extract(url)` (or `yt-dlp` if working) to get title, channel, duration, views, description, transcript. Record length & platform (horizontal vs Shorts 9:16).
2. **Extract frames (works even when yt-dlp is blocked).** Use Hermes `browser_exec` on the normal watch URL (`https://www.youtube.com/watch?v=<id>`):
   - Load page, wait ~3s; ads may play first — wait/click skip until `video.duration` matches expected length (e.g. 146 not 30).
   - Start playback muted (`v.muted=true; v.play()`), wait 1.5s so the player initializes (the video element's rect can be wrong before play).
   - Loop sample times: `v.pause(); v.currentTime=t; wait 1.4s`, then get `#movie_player` bounding rect and call `cdp('Page.captureScreenshot', format='png', fromSurface=True, clip={x,y,width,height,scale:1})`; save base64 to `~/.hermes/cache/scratch/refs/<id>/frames/f_<ms>.png`.
   - Shorts: open `https://www.youtube.com/watch?v=<id>` (normal watch URL works for Shorts too; `/shorts/` player rect may be 0 and `#movie_player` hidden). Sample ~10–11 times across duration (for long videos, first 2–3 minutes is enough to learn intro/editing style).
   - If video already has ad offset, capture after ad ends; for long videos sample early beats.
3. **Make a contact sheet.** Run `node scripts/contact-sheet.js <frames-dir> <out.jpg>` (uses repo `sharp` via env `SHARP_PATH` or script arg). Inspect with `vision_analyze` — ask for: framing, palette, typography, shot types, UI display, motion cues, pacing, what makes it premium, concrete borrow points. Do 2 sheets (top half/bottom half) if `vision_analyze` times out on huge images.
4. **Write the teardown** in `templates/teardown.md` format. Separate **what to borrow** (transferable devices) from **what NOT to copy** (claims, logos, fonts/assets, copyrighted music). Always translate to the user's product truth (e.g. SaquIn price Rp 15.000, real UI).
5. **Feed the production brief.** Add 5–8 concrete devices + pacing/beat map + palette/type/motion spine recommendations to the video brief (use the **shortform-promo-video** skill's video-brief template). If a Claude Code lane will render, include the teardown bullets in the brief and ask it to read the motion rules + relevant references.
6. **Update `references/reference-library.md`** with new entries (id, title, duration, style mode, 5 borrow points, 1 avoid). Append, keep concise.

## Practical notes
- `yt-dlp` in scratch venv (`~/.hermes/cache/scratch/ttsvenv/bin/yt-dlp`) may fail on YouTube "page needs reload"; browser frame capture is reliable. Storyboard URLs on i.ytimg return 403 without extra sigh handling — don't waste time, use browser.
- Ad pre-roll can give wrong duration (30s ad vs 146s video) — always check `video.duration` and skip/wait.
- Browser tab must be "visible" for animation/video playback: call `cdp('Page.bringToFront')` and `cdp('Emulation.setFocusEmulationEnabled', enabled=True)`.
- Prefer 10–11 evenly spaced frames over 30 tiny frames; contact sheet 4 columns × 480×270 tiles is readable by vision.
- For local files (e.g. WhatsApp container paths blocked by macOS TCC): ask user to copy them into the workspace/Desktop folder; then use `ffmpeg -ss T -i file -frames:v 1` to extract frames.
- Teardown is research, not plagiarism: name the specific device (e.g. "typewriter thesis line with cursor") and adapt it to our brand/palette.

## Supporting files
- `references/reference-library.md` — summaries of the 5 studied reference films (Claude Personal Finance, Threshold, InsiderForce JCode Short, Mistral Voxtral, HTX Studio Q&A).
- `templates/teardown.md` — fill-in teardown format.
- `scripts/contact-sheet.js` — frames → labeled contact sheet via sharp.

# MathStars 🌟 — Year 1 Addition (MVP)

A gamified educational web app for UK primary-school children aged 5–7 (KS1).
This MVP focuses on **Year 1 Maths → Addition** and is deliberately small so it can
be validated with real children and teachers before expanding.

## ▶️ Run it

No build step, no dependencies — plain HTML/CSS/JS.

```bash
# Option 1: just open the file
open index.html            # macOS
# start index.html         # Windows

# Option 2: serve it (enables PWA/service worker)
python3 -m http.server 8080
# then visit http://localhost:8080
```

## 🎯 Features delivered (mapped to the brief)

| Requirement | Implementation |
|---|---|
| Child learner profiles | Create/pick profile with name + emoji avatar picker |
| Interactive lessons | 4-lesson path: Counting → Adding to 5 → Adding to 10 → Number bonds |
| Visual multiple-choice/counting questions | Emoji visuals with 3–4 big-tap answer options |
| Audio support | Web Speech API (en-GB, kid-pitch) for instructions, feedback & hints; mute toggle |
| Progressive hint system | 💡 Hint button reveals hints step-by-step; usage tracked |
| Correct/incorrect feedback | 🎉 celebration overlay / shake animation + spoken feedback |
| XP, stars, rewards | XP per answer (first-try bonus), 1–3 stars per lesson, star badges in header |
| Collectible rewards | **My Monsters** — 6 unlockable mascots (per lesson, 3★ bonus, 200 XP bonus), AdaptedMind-style |
| Lessons unlock progressively | Lesson N+1 unlocks when N is completed |
| Progress tracking | Every answer logged: first-try, wrong taps, hints used, timestamp |
| PIN-protected parent area | 4-digit PIN with setup/change/reset flow |
| Adult dashboard | Per-child stats, skill breakdown, "areas needing improvement", recent answers log |
| Design language | AdaptedMind-inspired: airy sky background, chunky white cards, big yellow CTAs, playful typography |
| Responsive design | Phone / tablet / desktop via fluid grid + clamp() typography |
| Scalable content system | All content lives in `js/curriculum.js` — add lessons without touching app code |
| Offline/PWA groundwork | `manifest.json` + `sw.js` (cache-first) — inline with the limited-connectivity goal |

## 🗂 Architecture

```
index.html          # shell; loads scripts in dependency order (no modules → file:// safe)
css/styles.css      # playful, responsive UI
js/curriculum.js    # CONTENT: question/lesson schema — the only file needed to add content
js/storage.js       # localStorage persistence (profiles, progress, PIN)
js/speech.js        # text-to-speech manager with mute toggle
js/app.js           # screens: profiles / lesson map / game engine / result / parent
manifest.json       # PWA manifest
sw.js               # service worker (cache-first)
icon.svg            # app icon
```

### Adding new content
Append a lesson object to `CURRICULUM.lessons` (schema documented at the top of
`js/curriculum.js`). Unlocking, analytics skill tags, and parent reporting all work
automatically.

## 🔮 Post-MVP roadmap
- Backend + multi-device sync (currently single-device localStorage)
- Full KS1 Maths & English, more year groups, other curricula (schema already topic/subject-aware)
- Real recorded voice-over files (swap TTS with audio file URLs in `Speech2.speak`)
- Teacher/classroom grouping, printable reports

## ⚠️ MVP notes
- Data is per-device (localStorage). The "Forgot PIN" reset wipes all data.
- Text-to-speech quality depends on the browser (Chrome/Safari recommended).
# Us, Unwrapped

A personal, recap-style story that ends with one question. Built for iPhone Safari, with no build step: just HTML, CSS and JavaScript.

## What's in here

```
index.html          page shell (you rarely touch this)
css/style.css       look and feel, colour themes
js/content.js       ← THE STORY. Edit this one.
js/app.js           the story engine (taps, timing, music, effects)
assets/images/      photos  (jpg / png / heic converted to jpg)
assets/video/       clips   (mp4, H.264)
assets/audio/       music   (mp3 or m4a)
STORY.md            planning worksheet for the story itself
```

Every photo, clip and song that's missing shows a labelled placeholder with the file path it expects, so the whole flow works before you add anything.

## See it on your iPhone

Safari won't run it properly from a double-clicked file. Serve the folder from your Mac:

```bash
cd ~/Documents/codeprojects/sissy-honey
python3 serve.py
```

Use `serve.py` rather than `python3 -m http.server`: iPhone Safari won't play music or video from a server that doesn't support byte-range requests, and the built-in one doesn't. `serve.py` also prints the iPhone address for you.

- **On the Mac:** open http://localhost:8000. Wider screens show it inside a phone frame.
- **On the iPhone (same Wi-Fi):** find the Mac's IP (`ipconfig getifaddr en0`) and open `http://<that-ip>:8000` in Safari.

Useful URL options while editing:

| URL | What it does |
|---|---|
| `?dev` | shows the slide number and type in the corner |
| `?s=12` | jumps to slide 12 after the opening tap |
| `?still&s=12` | skips the opening tap and freezes on slide 12 (no music), handy while editing one slide |

Controls: **tap right** = next, **tap left** = back, **hold** = pause. On a Mac, use the arrow keys and the spacebar.

## How she moves through it

- **Tap the right side, or swipe left:** next slide. **Tap the left side, or swipe right:** back.
- **Press and hold:** pause while holding. **The ⏸ button:** pause until tapped again.
- **Hands-on slides** (Badbuds scratch card, first chat, favours, days guess, quiz) wait until she's done; tapping ahead early just wiggles the hint. Everything else plays by itself and moves on.
- **Going back** to a slide she's finished shows it finished (scratched, liked, answered), never reset.
- **After she says Ou,** going back to the question shows the yes, not the question again.
- **Watch again** on the last card replays everything fresh. The "Official since" date stays the day she first said yes.

## Slide types you can use

Set `type:` on a slide in `js/content.js`. Each slide is either **hands-on** or **auto-play**:

- **Hands-on** slides wait for her: a hint chip says what to do, the progress bar fills as she plays, and "Tap to continue →" appears when she's done. By default these are the chat, favours and quiz, plus any slide marked `interactive: true` (currently the Badbuds photo and the days guess).
- **Auto-play** slides run the same animation by themselves (the gift unwraps, polaroids develop, cards flip…), wait a moment so she can read (`after:` in ms, default 3500), then move on. She can tap ahead any time.

Switch any slide with `interactive: true` or `interactive: false`. The table shows what she does when a slide is hands-on:

| type | what she does |
|---|---|
| `intro` | taps the gift-wrapped title to pull the bow, snap the ribbon and tear the paper |
| `text` | taps to bring each blurred line into focus |
| `chat` | taps to receive each message (with a typing indicator), then double-taps the bubble with `tag:` to ❤️ it |
| `photo` | scratches off a foil card to reveal the photo |
| `video` | taps ▶ to play; unlocks when the clip ends (`sound: true` plays the clip's audio) |
| `stat` | drags a slider to guess the number, locks it in, then the real one counts up with a verdict |
| `stats` | (auto-play) two or more numbers on one slide, counting up one after the other: `items: [{ kicker, value, suffix, unit, note }]` |
| `favours` | taps each favour to stamp **YES** on it |
| `collage` | taps each polaroid to develop it |
| `list` | flips face-down ranked cards; with `reveal: 'hearts'`, taps hearts to uncover each item |
| `timeline` | drags down the line to light up each moment |
| `spotlight` | taps the vinyl record (her photo is the label) to drop the needle |
| `quiz` | picks the right answer |
| `question` | the ask: Ou / Dili, with the cat |
| `finale` | the summary card to screenshot |

Other per-slide options: `theme:` (night, rose, blush, cream, plum, tangerine, lilac, wine), `song:` (a key from `songs`) and `hint:` (to change the hint text).

## Adding your media

- **Photos:** export as JPG at around 1200px on the long side. Full-res iPhone photos are 3–5 MB each and will make it slow to load.
- **Video:** MP4 (H.264), up to about 15 seconds, 720p or 1080p. In Photos: *Export → Most Compatible*. Clips play muted unless you set `sound: true`.
- **Music:** trimmed 20–40 s clips as M4A or MP3, listed under `songs` in `content.js` with a title and artist. Use `start:` (in seconds) to jump to the chorus. Each song restarts from `start` whenever its chapter begins.

## iPhone Safari notes

- **Music needs the first tap.** iPhone Safari blocks sound until the person taps something, which is what the opening heart is for. All tracks are unlocked during that tap so they can switch later on their own.
- **Silent switch:** on iOS 17 and later, the page asks Safari to play through silent mode. On older iOS the ring/silent switch may mute it, so the opening screen tells her to turn silent mode off.
- **Smooth music fades** use Web Audio, because iPhone ignores the normal volume setting on audio.
- **Layout** uses `100dvh` and the safe-area insets, so nothing sits under the notch, the Dynamic Island or the home bar, and the screen doesn't bounce or zoom.
- **Test on the real phone before the day.** Desktop Chrome is close, but it isn't Safari.

## Sharing it with her

For her to open it on her own phone, it has to be hosted somewhere: Netlify Drop, Vercel or GitHub Pages all work for free. Bear in mind that anyone with the link could see it, so pick an unguessable URL, or keep it local and show her on your phone.

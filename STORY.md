# Story worksheet

**Theme:** *How a simple yes to every little favour turned into a commitment.*

The story has 21 slides and runs about 5–6 minutes, depending on how long she plays. There are no `[placeholders]` left in `js/content.js`.

## Decisions so far

| Topic | Decision |
|---|---|
| Names | **Janaicah Marah** (opening screen, gift tag, finale) and **Joshua Ryle** (finale). Notes are signed *"Love, your Hon"*. |
| How we met | Badbuds queueing (badminton), **October 5, 2026**. The days counter starts here. |
| Theme | Small yeses → commitment. Her first *"Ou"* in your first chat (Oct 6) is the starting point. |
| The ask | **"So… can I make it official?"** with a red heart **Ou!** and a **Dili** guarded by a cat that eventually carries it away. |
| Finale | A keepsake ticket: "Official since [the day she says yes]", 70+ days, 10 cafés, 0 favours said no to, top memories and songs. |
| Delivery | Opened on her own phone from a QR code left in her room. |

## The story, slide by slide

| # | Slide | She… | Song |
|---|---|---|---|
| 1 | Us, Unwrapped (gift unwraps) | watches | Mundo |
| 2 | Badbuds clip under a scratch card: "It all started at Badbuds", “church girl” | **scratches** | |
| 3 | "Then came a simple question. The very next day." | watches | |
| 4 | First Instagram chat, Oct 6 (birthday mini tournament sign-up) | **double-taps her "Ou"** | Pasilyo |
| 5 | "Then came the favours." | watches | |
| 6 | Six real favour screenshots, each with context | **stamps each YES** | |
| 7 | First photos together as “friends” (Café Katunga) | watches | |
| 8 | Days since Badbuds | **guesses with the slider** | Dilaw |
| 9 | 10 cafés hopped · 100% of favours said yes to | watches | |
| 10 | Favourite versions of you (cat, café, helmet) | watches | Paraluman |
| 11 | Tinago Falls clip, on my birthday (Nov 21) | watches | |
| 12 | Top 5 places countdown, #1 Badbuds | watches | |
| 13 | Pop quiz: "Where was this?" (answer: Brew Break, zooms out to the full photo) | **answers** | Tahanan |
| 14 | Brew Break time-lapse | watches | |
| 15 | Café hopping: Fukuro ×2, Mad Cafe ×2 | watches | |
| 16 | Timeline: how the yeses added up | watches | |
| 17 | Chase the Bee clip, Dec 10, before you left for Manila | watches | |
| 18 | Top things I love about you (sealed notes) | can tap seals early | |
| 19 | "So many yeses later…" | watches | Wa Gyuy Nag Dahom |
| 20 | **So… can I make it official?** | **answers (Ou!)** | |
| 21 | Keepsake ticket + Watch again | — | Palagi |

**Still worth checking before she sees it:**
- The context lines on the favour cards were worked out from the screenshots (late night, sick, finished early). Fix any that are off.
- "nadakpan pa tang Naio" vs "patang" on the places slide.
- The 📸 timeline entry has no date because the date of the first “friends” photos isn't known.
- Watch the whole thing once on your iPhone with sound on, on mobile data.

## Music plan (song-per-slide)

On *Wa Gyuy Nag Dahom*: you're right that it leans towards marriage. Its title ("nobody expected it") fits the theme really well, though. Nobody expected a badminton sign-up to become this. So it's placed on the build-up and the question, where a nod to the future feels sweet rather than heavy. If it still feels like too much for that moment, swap it with **Pasilyo** and keep yours for the finale.

The other songs are suggestions based on mood. **Listen to the lyrics first.** I picked them from memory, so check that each one says what you want.

| Chapter | Suggested song | Why |
|---|---|---|
| Opening | Mundo – IV of Spades | warm, nostalgic start |
| First conversation & favours | Pasilyo – SunKissed Lola | early-crush, nervous energy |
| By the numbers | Dilaw – Maki | bright, giddy (kilig) |
| Moments | Paraluman – Adie | dreamy, all about her |
| Quiz → about her | Tahanan – Adie | "home" feeling |
| The ask | Wa Gyuy Nag Dahom – Oh! Caraga | your pick |
| Finale | Palagi – TJ Monterde | "always": the right note to end on |

To add a song, trim the best 20–40 seconds (QuickTime: *Edit → Trim*, then *File → Export As → Audio Only*) and save it in `assets/audio/` under the file name listed in `content.js`. You can give any slide its own song with `song: 'key'`.

## Getting it onto her phone (QR plan)

1. **Host it.** The easiest option is **Netlify Drop** (app.netlify.com/drop): drag the whole `sissy-honey` folder in and you get an `https://` link. GitHub Pages or Vercel also work.
2. **Keep it private-ish.** Anyone with the link can open it. Rename the site to something unguessable, and don't post the link anywhere.
3. **Keep it light.** She'll open it on mobile data, maybe. Use photos around 1200px wide, clips under 15 s, and trimmed songs. Aim for under 40 MB total.
4. **Make the QR.** Once you have the link, I can generate a QR code image for you. Print it on a card with a small hint, for example *"Scan me. Sound on 🔊"*.
5. **Test it end to end** on an iPhone with mobile data before you leave it in her room. Check the music, the clips and the cat.

## Ideas to add later

- **Voice note slide:** a short recording from you, played in place of the music.
- **"Swipe for a secret":** a hidden slide that only appears if she holds for 3 seconds.
- **"Rate our first date" slider**, or a this-or-that game ("pizza date or sushi date?").
- **Map slide:** pins for every place you've been together.
- **Getting the answer back:** let you know when she taps *Ou* (needs hosting; useful since you won't be in the room).
- **Badminton touches:** a shuttlecock in place of the heart on the opening screen, or a "match score" slide.
- **Add to Home Screen** icon so it opens like an app.

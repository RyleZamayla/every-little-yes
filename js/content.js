/* =========================================================================
   YOUR STORY — edit this file.
   Theme: "How a simple yes to every little favour turned into a commitment."
   Everything in [square brackets] is still a placeholder for you to replace.

   Text tricks:
     *word*      → italic serif accent (good for the romantic words)
     \n          → line break
     {to} {from} {year} {days} → filled in from `meta` below

   Media: drop files into assets/images, assets/video, assets/audio and point
   `src` at them. Until a file exists, a labelled placeholder is shown instead.

   Themes: night · rose · blush · cream · plum · tangerine · lilac · wine
   interactive: true → she has to play with the slide before it moves on.
     By default only the chat, favours and quiz are hands-on; every other slide
     plays its animation by itself and moves on. Set true/false per slide.
   after: milliseconds a finished slide waits before moving on
   song: which song from `songs` starts on this slide. Slides without one keep
   the song that's already playing.
   ========================================================================= */

window.STORY = {
  meta: {
    to: 'Janaicah Marah',     // her name
    from: 'Joshua Ryle',      // my name
    year: '2026',
    title: 'Us, Unwrapped',   // shown top-left during the story
    since: '2026-10-05',      // the day we met at Badbuds queueing → powers {days}
  },

  gate: {
    kicker: 'A little something for',
    title: 'Sissy — Honey',
  },

  /* ---------------- Songs (song-per-slide) ----------------
     Each file is a short clip cut from the full song (full songs are backed up
     in ../sissy-honey-songs). All clips are levelled to the same loudness.
     To re-cut one:  ./make-clip.sh ../sissy-honey-songs/dilaw.mp3 dilaw 1:06 1:51  */
  songs: {
    mundo:   { title: 'Mundo',             artist: 'IV of Spades',  src: 'assets/audio/mundo.mp3',             start: 0, volume: 0.85 },   // clip of 1:26–2:11 (music video version)
    pasilyo: { title: 'Pasilyo',           artist: 'SunKissed Lola', src: 'assets/audio/pasilyo.mp3',          start: 0, volume: 0.85 },   // clip of 0:54–1:44 (music video version)
    dilaw:   { title: 'Dilaw',             artist: 'Maki',          src: 'assets/audio/dilaw.mp3',             start: 0, volume: 0.85 },   // clip of 1:06–1:51 (music video version)
    paraluman: { title: 'Paraluman',       artist: 'Adie',          src: 'assets/audio/paraluman.mp3',         start: 0, volume: 0.85 },   // clip of 4:19–5:09 (music video version)
    tahanan: { title: 'Tahanan',           artist: 'Adie',          src: 'assets/audio/tahanan.mp3',           start: 0, volume: 0.85 },   // clip of 2:13–3:28 (music video version)
    wagyuy:  { title: 'Wa Gyuy Nag Dahom', artist: 'Oh! Caraga',    src: 'assets/audio/wa-gyuy-nag-dahom.mp3', start: 0, volume: 0.85 },   // clip of 2:36–4:06 (music video version)
    palagi:  { title: 'Palagi',            artist: 'TJ Monterde',   src: 'assets/audio/palagi.mp3',            start: 0, volume: 0.85 },   // clip of 2:12–3:42 (music video version)
  },

  slides: [
    /* ---------------- ACT 1 · It started with a yes ---------------- */
    {
      type: 'intro', theme: 'night', song: 'mundo',
      kicker: '{year} · a recap',
      title: 'Us,\n*Unwrapped*',
      sub: 'A recap of every little yes, and where they led.',
    },
    {
      type: 'photo', theme: 'rose', interactive: true,   // she scratches it off
      // A Badbuds clip (not from Oct 5 itself) loops silently behind the scratch card
      video: 'assets/video/badbuds.mp4', poster: 'assets/images/badbuds-poster.jpg',
      src: 'assets/images/badbuds-poster.jpg', label: 'Badbuds queueing, where we met',
      kicker: 'October 5, {year} · Badbuds queueing',
      title: 'It all started\nat *Badbuds*.',
      caption: '“church girl”',   // what I noticed about her first
      note: 'No photos that night. We just followed each other on IG.',
    },
    {
      type: 'text', theme: 'rose',
      lines: ['Then came', 'a *simple*', 'question.'],
      sub: 'The very next day.',
    },
    {
      type: 'chat', theme: 'cream', song: 'pasilyo',
      kicker: 'The very first conversation',
      time: 'Tue, 6 Oct · Instagram',
      messages: [
        { from: 'her', text: 'Naa naka sa gc?' },
        { from: 'me',  text: 'naa na hehe' },
        { from: 'me',  text: 'mag lista ka???' },
        { from: 'her', text: 'Ou sa beginner rako pag pa list igna lang LF Pair pag mid hahah', tag: '↑ the first yes' },
        { from: 'her', text: 'Partneran kag sir Roel' },
        { from: 'me',  text: 'HAHAHAHAHAHA chansing kaayos sir' },
      ],
      caption: 'A sign-up for a birthday mini tournament. I had to cancel on the day itself (sad times 🥲), but I never backed out of *this*.',
    },
    {
      type: 'text', theme: 'plum',
      lines: ['Then came', 'the *favours*.'],
      sub: 'Small ones. Every single time, the answer was yes.',
    },
    {
      type: 'favours', theme: 'blush',
      title: 'Every little *favour*',
      stamp: 'YES',
      // Glimpses of her real asks (cropped from the Instagram chat: just the
      // bubbles, no names or numbers). Top of the stack first.
      items: [
        { src: 'assets/images/favours/milktea.jpg', label: 'the milk tea run',
          note: 'Milk tea from Chingketea, if I finished early. You would GCash me, you said.' },
        { src: 'assets/images/favours/backup.jpg',  label: 'the work back-up',
          note: 'Your officemates were still in Lanao, so you needed *me*. You even offered to pay for my time.' },
        { src: 'assets/images/favours/load.jpg',    label: 'the load',
          note: 'Late at night: “TM EZ50, please.”' },
        { src: 'assets/images/favours/dula.jpg',    label: 'one more game',
          note: 'Leaving at 6am the next day, and you still wanted one more game.' },
        { src: 'assets/images/favours/kape.jpg',    label: 'coffee before you left',
          note: 'Coffee before your trip, and “get well already” so we could play one last time.' },
        { src: 'assets/images/favours/sundo.jpg',   label: 'when I thought I had nothing to offer',
          note: 'You sent it with a video that said: “…there is nothing left for a man to offer you, except the *way he treats you*.”' },
      ],
      summary: 'Every single one, *yes*.',
      foot: 'I never once wanted to say no.',
    },
    {
      // No first date, but these: our first photos together, at Café Katunga
      type: 'collage', theme: 'plum',
      kicker: 'No first date. Just this.',
      title: 'Our first photos together,\nas *“friends”*',
      photos: [
        { src: 'assets/images/friends-1.jpg', label: 'First photo together', caption: '“friends”' },
        { src: 'assets/images/friends-2.jpg', label: 'First photo together', caption: '“friends?”' },
        { src: 'assets/images/friends-3.jpg', label: 'First photo together', caption: '“friends” 🙃' },
      ],
      foot: 'Café Katunga. In the middle, *we matter*.',
    },

    /* ---------------- ACT 2 · By the numbers ---------------- */
    {
      type: 'stat', theme: 'tangerine', song: 'dilaw', interactive: true,   // she guesses first
      kicker: 'Since we met at Badbuds, it has been',
      value: null,              // null = use {days} automatically
      unit: 'days',
      foot: 'And somehow not one of them felt long enough.',
    },
    {
      // Two numbers on one slide; they count up one after the other
      type: 'stats', theme: 'wine',
      items: [
        { kicker: 'Cafés we’ve hopped', value: 10, unit: 'and counting',
          note: 'Katunga, Brew Break, Chase the Bee, Fukuro, Mad Cafe, Cafe 14:15, 1% Cafe, Higala Ridge Food & Park, AM/PM Cafe, Dongee & Co. And probably more I’ve lost track of. Next one’s on *me* ☕' },
        { kicker: 'Favours I said yes to', value: 100, suffix: '%', unit: 'of them',
          note: 'Honestly, I stopped counting. I just kept saying yes.' },
      ],
    },

    /* ---------------- ACT 3 · Moments ---------------- */
    {
      type: 'collage', theme: 'blush', song: 'paraluman',
      title: 'Some of my favourite *versions* of you',
      photos: [
        { src: 'assets/images/fav-1.jpg', label: 'You and the cat', caption: 'Duha ka cute, usa ka frame 🐱', wide: true },
        { src: 'assets/images/fav-2.jpg', label: 'You at the café', caption: 'Bisan ing-ana nga face, crush gihapon tika 😂' },
        { src: 'assets/images/fav-3.jpg', label: 'You in my helmet', caption: 'Safety first, akong favorite angkas 🛵' },
      ],
    },
    {
      type: 'video', theme: 'night',
      src: 'assets/video/tinago-falls.mp4', poster: 'assets/images/tinago-falls-poster.jpg',
      label: 'Tinago Falls, on my birthday',
      sound: false,             // true = play the clip's own audio (music ducks under it)
      loop: true,               // short clip: keep looping instead of freezing
      kicker: 'On repeat in my head',
      title: 'Tinago Falls,\non my *birthday*',
      caption: 'Iligan · November 21',
    },
    {
      type: 'list', theme: 'map',
      title: 'Our top 5 *places*',
      countdown: true,          // cards flip from #5 up to #1
      items: [
        { icon: '🏸', name: 'Badbuds queueing', sub: 'Where it all started. Oct 5.' },
        { icon: '🌄', name: 'Higala Ridge',     sub: '“Daks nga gasto, daks nga oras. Kutob jud 3:00am??”' },
        { icon: '☕', name: 'Café Katunga',     sub: '“Mao untay suki, nadakpan pa tang Naio haha.”' },
        { icon: '🍢', name: 'Nia ra jud!',      sub: '“ISAAAAAAAAAW”' },
        { icon: '☕', name: 'Brew Break',       sub: '“Pinaka lami nga cinnamon coffee ever.”' },
      ],
    },
    {
      type: 'quiz', theme: 'lilac', song: 'tahanan',
      kicker: 'Pop quiz',
      question: 'Where was *this*?',
      src: 'assets/images/quiz-1.jpg', label: 'Quiz photo', aspect: '3 / 4',
      full: 'assets/images/quiz-1-full.jpg', fullFocus: '58% 44%',   // shown after the right answer; focus = where the close-up sits in it
      options: ['Chase the Bee', 'Brew Break', 'Fukuro'],
      answer: 1,                // index of the right option (0 = first)
      reveal: 'Brew Break! Home of the *pinaka lami* nga cinnamon coffee ever. ☕\nP.S. Kuya was caught smiling while we took our photos 👀',
    },
    {
      type: 'video', theme: 'night',
      src: 'assets/video/brew-break.mp4', poster: 'assets/images/brew-break-poster.jpg', loop: true,
      kicker: 'Brew Break · Pala-O',
      title: 'Cinnamon coffee,\ntuna sandwich,\nand *you*',
      caption: 'The long version of that photo.',
    },
    {
      type: 'collage', theme: 'espresso',
      kicker: 'Different days, same mirror',
      title: 'Café hopping,\n*together*',
      photos: [
        { src: 'assets/images/cafe-fukuro-1.jpg',   label: 'Fukuro, first snap',   caption: 'Fukuro ☕' },
        { src: 'assets/images/cafe-fukuro-2.jpg',   label: 'Fukuro, second snap',  caption: 'Fukuro, take 2 😂' },
        { src: 'assets/images/cafe-mad-cafe-1.jpg', label: 'Mad Cafe, first snap', caption: 'Mad Cafe 🌸' },
        { src: 'assets/images/cafe-mad-cafe-2.jpg', label: 'Mad Cafe, second snap', caption: 'Mad Cafe, take 2' },
      ],
      foot: 'Lain-laing café, same ra gihapon ang *kauban*. 🤍',
    },
    {
      type: 'timeline', theme: 'plum',
      title: 'How the yeses *added up*',
      items: [
        { date: 'Oct 5', text: 'We met at *Badbuds* queueing' },
        { date: 'Oct 6', text: 'Your first *Ou*' },
        { date: 'Oct 15', text: 'The milk tea run 🧋 (one of many *favours*)' },
        { date: '📸', text: 'Our first photos, as *“friends”*' },
        { date: 'Nov 21', text: 'Tinago Falls, on my *birthday*' },
        { date: 'Dec 10', text: 'Coffee at Chase the Bee, before you left for *Manila*' },
        { date: 'Today', text: 'The biggest ask yet…' },
      ],
    },
    {
      type: 'video', theme: 'night',
      // The coffee before she left for Manila: 2 minutes sped up 5x
      src: 'assets/video/before-manila.mp4', poster: 'assets/images/before-manila-poster.jpg',
      label: 'The coffee before you left for Manila',
      loop: true,
      kicker: 'Before you left for Manila',
      title: 'The coffee before\nyou *left*',
      caption: 'Chase the Bee · December 10',
    },

    /* ---------------- ACT 4 · About you ---------------- */
    {
      type: 'list', theme: 'paper', reveal: 'hearts',   // each reason is a note sealed with a heart
      after: 6000,              // stay a little longer once every reason is showing
      kicker: 'A few notes, sealed',
      title: 'Top things I *love* about you',
      items: [
        { icon: '⏰', name: 'The way you always consider my time, even while you’re juggling everything in your own life.' },
        { icon: '🪄', name: 'How you always have something up your sleeve to make me smile on my off days, and how you notice them without me having to say a word.' },
        { icon: '🤲', name: 'How you keep giving to the people around you, even on days when you have so little left for yourself.' },
        { icon: '🐈', name: 'That you love cats as much as I do.' },
        { icon: '♾️', name: 'Everything else.' },
      ],
      sign: 'Love, your *Hon* 🤍',
    },

    /* ---------------- ACT 5 · The ask ---------------- */
    {
      type: 'text', theme: 'night', song: 'wagyuy',
      lines: ['So many yeses later,', 'it is *my* turn', 'to ask you for one.'],
    },
    {
      type: 'question', theme: 'moon',
      pre: ['Every favour, I said yes.', 'This time, I am the one asking.'],
      question: 'So… can I make it *official*?',
      yes: 'Ou!',
      no: 'Dili',
      // 'dodge' = a cat swats the No button away, then carries it off for good
      // 'honest' = No works and shows noMessage
      noMode: 'dodge',
      noLines: ['Sure jud?', 'Really sure?', 'Think again', 'Pretty please?'],
      // A cat sleeps on the Dili button. Each tap wakes it more: surprised → annoyed → hissing,
      // then it carries the button away in its mouth.
      catLines: ['Meow? 🙀', 'Nope.', 'Hiss!', 'Stop it 😾', 'Mine now. 😼'],
      cat: { fur: '#f4a259', stripe: '#d17a22', belly: '#fff1dc' },   // orange tabby; change to match a real cat
      noMessage: 'That is okay. Thank you for watching all of this. It was all true. ❤️',
      yesMessage: 'Another *Ou*.\nMy favourite one.',
    },

    /* ---------------- Finale ---------------- */
    {
      type: 'finale', theme: 'moon', song: 'palagi',
      kicker: 'Us, Unwrapped · {year}',
      title: '{to} & {from}',
      src: 'assets/images/quiz-1-full.jpg', label: 'Us at Brew Break',
      stats: [
        { value: '{days}', label: 'days of us' },
        { value: '10',     label: 'cafés hopped' },
        { value: '0',      label: 'favours I said no to' },
      ],
      topMemories: ['Badbuds queueing', '“Naa naka sa gc?”', 'Tinago Falls'],
      topSongs: ['Wa Gyuy Nag Dahom', 'Palagi', 'Tahanan'],
      stub: [
        { label: 'Started', value: 'Badbuds · Oct 5' },
        { label: 'Next stop', value: 'Café no. 11 ☕' },
      ],
      note: 'Screenshot this. It’s officially official.',
      // Shown a few seconds into the card: saves an all-day event on the day she said yes, every year
      calendar: {
        title: 'Our anniversary ❤️ Janaicah & Joshua',
        description: 'The day you said Ou. Every favour, every yes, and this one most of all. — Joshua',
        repeat: 'yearly',        // or 'monthly' for monthsaries
        prompt: 'Save our *date*?',
        promptSub: 'So every year, your phone remembers the day you said Ou.',
      },
    },
  ],
};

# Sara Lobo Library

Interface pieces by [Sara Lobo](https://www.saralobodesign.com/), designed, tested and polished one detail at a time: a liquid glass nav bar, a bursting heart, a magnetic icon, an iridescent 3D card, a glass piggy bank, two "thinking" indicators, the Magic sphere and the Sweep, the Panorama, a hero for moving pictures, the Map pin, an address picker, the Token wheel, an onboarding screen, the Thumbs reaction, a like and a dislike with simulated physics, the Fold orb, an AI assistant orb that watches what you type, the Leporello, a brand book folded in CSS 3D, the Record crate, a music library whose player grows out of the cover, and the Winter set, nine everyday controls for December. Each one is the exact piece from the library, with its own CSS and motion, for React 18+ or plain HTML. The only dependency is three.js, for the 3D pieces that need it, and it loads only when one of them is on the page.

```bash
npm install craft-library
```

<a href="https://saralobolibrary.com/?ref=github"><img src="https://saralobolibrary.com/og/home.jpg" width="600" alt="Sara Lobo Library: micro-interactions with craft, to use and remix"></a>

**See every piece live, and copy a short prompt for Claude Code, Cursor, Lovable, Codex, Figma Make or Gemini: [saralobolibrary.com](https://saralobolibrary.com/?ref=github)**

## Liquid glass nav bar

<a href="https://saralobolibrary.com/glassnav?ref=github"><img src="https://saralobolibrary.com/og/glassnav.jpg" width="600" alt="Liquid glass nav bar, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/glassnav?ref=github)

A 291×60 liquid glass bar for a dark app, the Figma glass layer by layer. The white capsule stretches as it travels to the chosen item, the neighbours step aside and each icon has its own gesture.

```jsx
import { GlassNav } from 'craft-library';

const [tab, setTab] = useState(0);
<GlassNav active={tab} onSelect={setTab} />
```

| Prop | | |
|---|---|---|
| `active` | `0–4` | The chosen item: Home, Search, Ask AI, Messages, Settings. Changing it moves the capsule there. Default `2`. |
| `onSelect` | `(index) => void` | Every choice, by tap, drag or arrow keys. |
| `labels` | `string[5]` | The five accessible names, in order. |
| `label` | `string` | The bar's own name. Default `"Main navigation"`. |

The glass blends with what is behind it, so put the bar on a solid background and keep `transform`, `opacity`, `filter` and `isolation` off the bar and its wrapper.

## Bursting heart

<a href="https://saralobolibrary.com/like?ref=github"><img src="https://saralobolibrary.com/og/like.jpg" width="600" alt="Bursting heart, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/like?ref=github)

A 40px round like button, black at 60%, made to sit over photos and mid-tone backgrounds. Liking: the heart vanishes, a pink disc grows into a lilac ring, 14 dots and 2 or 3 small hearts burst out, and the heart springs back filled. Unliking only takes the colour away.

```jsx
import { LikeButton } from 'craft-library';

<LikeButton onChange={(liked) => saveLike(liked)} />
```

| Prop | | |
|---|---|---|
| `defaultLiked` | `boolean` | Starts liked, with no animation. |
| `onChange` | `(liked) => void` | After every tap. |
| `label` | `string` | The accessible name. Default `"Like"`. |

## Magnetic icon

<a href="https://saralobolibrary.com/magnet?ref=github"><img src="https://saralobolibrary.com/og/magnet.jpg" width="600" alt="Magnetic icon, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/magnet?ref=github)

A round search button with a brushed-metal rim, for dark backgrounds. Near the cursor the rim acts like metal near a strong magnet: the disc is drawn toward the pointer, the rim creases and trembles and, where it is pulled, comes apart in small voxels of metal; its tip cracks into shards and the voxels fly off to the pointer.

```jsx
import { MagneticIcon } from 'craft-library';

<MagneticIcon onClick={openSearch} />
```

| Prop | | |
|---|---|---|
| `size` | `number \| string` | px or any CSS length; the whole effect scales with it. Default `40`. |
| `label` | `string` | The accessible name. Default `"Search"`. |
| `onClick` | `(event) => void` | |

## Iridescent card

<a href="https://saralobolibrary.com/card?ref=github"><img src="https://saralobolibrary.com/og/card.jpg" width="600" alt="Iridescent card, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/card?ref=github)

A 3D metal credit card: a brushed iridescent plate, a fine struck frame along the edge, a chip and the Visa mark. It arrives showing its back and makes a slow half turn to its face; a tap or a drag turns it over to show the numbers, heavy and without bounce. At rest it breathes slowly, and the light slides across the metal with its angle.

```jsx
import { IridescentCard } from 'craft-library';

<IridescentCard height={480} onTurn={(face) => console.log(face)} />
```

| Prop | | |
|---|---|---|
| `height` | `number \| string` | The box the card fills: 100% wide (at least 300px) and this tall, the card centred in it. Default `480`. |
| `size` | `0–1` | The card's height as a share of the box's. Default `0.72`. |
| `onTurn` | `(face) => void` | After every turn: `"front"` or `"back"`. |
| `name`, `number`, `expiry`, `cvv` | `string` | What the back shows. `number` as `"4532 8890 1274 3306"`. |
| `entrance` | `boolean` | `false` skips the half turn on mount. Default `true`. |
| `logo` | `string` | An image URL for the mark on the face, printed in white. Default: the Visa mark. |
| `label` | `string` | The accessible name. |

It is WebGL (three.js 0.169, which comes with the package and loads the first time a card mounts), so one card per screen is best. It is made for a dark background; black is best. The Visa mark is a trademark of Visa Inc., there to show a card: pass your own `logo` for anything real.

## Glass piggy bank

<a href="https://saralobolibrary.com/piggy?ref=github"><img src="https://saralobolibrary.com/og/piggy.jpg" width="600" alt="Glass piggy bank, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/piggy?ref=github)

A congratulations moment in 3D, made for a phone screen: a frosted glass piggy bank hops in from the right with a full turn, lands on its hind feet, nearly tips over and clacks back down, rocking like the rigid glass it is. Coins pop into the air above it and drop in through the slot; each one knocks the glass, and its eyes close a little more until they curve, happy. It plays the first time it comes into view; a tap plays it again.

```jsx
import { PiggyBank } from 'craft-library';

<PiggyBank height={560} onDone={() => console.log('saved!')} />
```

| Prop | | |
|---|---|---|
| `height` | `number \| string` | The box the moment fills: 100% wide (at least 280px) and this tall. Default `560`. |
| `autoplay` | `boolean` | `false` waits instead of playing when it comes into view. Default `true`. |
| `replay` | `any` | Change it (a counter, say) to play the moment again. |
| `interactive` | `boolean` | `false` turns off tap-to-replay and the drag that turns it once it is still. Default `true`. |
| `onDone` | `() => void` | After each play, when its eyes open again. |
| `label` | `string` | The accessible name. |

It is WebGL (three.js 0.169, which comes with the package and loads the first time it mounts), so one per screen is best. It is made for a dark background; black is best.

## Map pin

<a href="https://saralobolibrary.com/pin?ref=github"><img src="https://saralobolibrary.com/og/pin.jpg" width="600" alt="Map pin, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/pin?ref=github)

A 3D address picker: a hollow frosted-glass map pin over a dark city map in perspective. A click or a tap on a street sends the pin flying on springs to the nearest curb: it lifts, its head leans with the acceleration, it rises a touch to aim, falls under gravity and sticks its tip in, the glass vibrating about it. The map is sharp where it lands and soft further away, the streets carry their names, and a card along the bottom shows the address, with the number on the right side of the street, to confirm. With a mouse, hovering shows the address a click would give. The city and its names are invented, to show the gesture.

```jsx
import { MapPin } from 'craft-library';

<MapPin height={560} onConfirm={(a) => saveAddress(a)} />   // saveAddress: your own handler
```

| Prop | | |
|---|---|---|
| `height` | `number \| string` | The box it fills: 100% wide and this tall. Default `560`. |
| `onChange` | `(address) => void` | Each address the pin is sent to: `{ address, neighbourhood, place }`. |
| `onConfirm` | `(address) => void` | When Confirm is pressed, with the same address. |
| `labels` | `{ title, confirm, confirmed }` | The card's words. Defaults `"Delivery address"`, `"Confirm"`, `"Confirmed"`. |
| `replay` | `any` | Change it (a counter, say) to fly the pin off and back in. |
| `autoplay` | `boolean` | `false` keeps the pin out until `replay` changes. Default `true`. |
| `fonts` | `boolean` | `false` doesn't load DM Sans from Google Fonts. Default `true`. |
| `label` | `string` | The map's accessible name. |

It is WebGL (three.js 0.169, which comes with the package and loads the first time it mounts), so one per screen is best. It paints its own dark ground.

## Token wheel

<a href="https://saralobolibrary.com/tokens?ref=github"><img src="https://saralobolibrary.com/og/tokens.jpg" width="600" alt="Token wheel, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/tokens?ref=github)

An account onboarding screen in 3D: eight silver tokens (Pix, card, Bitcoin, insurance, investments, exchange, cashback, boleto) turn slowly on a wheel, and the one at the top comes forward and makes a full turn to show what it is. Turn the phone on its side and the tokens let go: they fall, roll and pile up against the edge of the screen with rigid-body physics, a metal bounce and a wobble at every knock; stand it up and, once they rest, they float back into the wheel. The screen sits in a phone that scales to fit the box at every angle, with two round buttons beside it: turn the phone, replay.

```jsx
import { TokenWheel } from 'craft-library';

<TokenWheel height={900} onContinue={() => goToNextStep()} />   // goToNextStep: your own handler
```

| Prop | | |
|---|---|---|
| `height` | `number \| string` | The box it fills: 100% wide and this tall. Default `900`. |
| `labels` | `{ eyebrow, title, cta, initials }` | The screen's words. Defaults `"Account · BRL"`, `"One account for everything"`, `"Continue"`, `"SL"`. |
| `onContinue` | `() => void` | When the white pill is pressed. |
| `turned` | `boolean` | `true` lays the phone on its side, `false` stands it up. |
| `frame` | `boolean` | `false` fills the box with the screen itself, for a real phone (give it `100svh`): the phone's own tilt then moves the tokens (on iOS, after a tap on the wheel). Default `true`. |
| `controls` | `boolean` | `false` hides the two round buttons. Default `true`. |
| `replay` | `any` | Change it (a counter, say) to play the opening again. |
| `autoplay` | `boolean` | `false` keeps the tokens out until `replay` changes. Default `true`. |
| `gyroscope` | `boolean` | `false` never reads the phone's tilt. Default `true`. |
| `fonts` | `boolean` | `false` doesn't load DM Sans from Google Fonts. Default `true`. |

It is WebGL (three.js 0.169, which comes with the package and loads the first time it mounts), so one per screen is best. The screen is true black; put it on a dark page.

## Thumbs reaction

<a href="https://saralobolibrary.com/joinha?ref=github"><img src="https://saralobolibrary.com/og/joinha.jpg" width="600" alt="Thumbs reaction, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/joinha?ref=github)

A thumbs up and a thumbs down drawn like Apple's symbols, 24px by default, in the text colour. Nothing is recorded: every frame is simulated. A tap on the up thumb opens a ring of dots from its middle and the thumb jumps, leaning back in the air, and lands upright on a soft silicone contact with one small hop, the tip landing a moment after the base. Hold it to charge: it crouches and trembles, and the jump and the ring grow. The down thumb only bows its head. A second tap clears; choosing one clears the other.

```jsx
import { ThumbsReaction } from 'craft-library';

<ThumbsReaction onChange={(value) => saveRating(value)} />   // "up", "down" or null
```

| Prop | | |
|---|---|---|
| `value` | `"up"`, `"down"` or `null` | Sets it without the animation, and follows the prop when it changes. |
| `onChange` | `(value) => void` | After every tap: `"up"`, `"down"` or `null`. |
| `size` | `number` or CSS length | The icons. Default `24`. |
| `labels` | `{ up, down }` | The buttons' accessible names. Default `"Like"`, `"Dislike"`. |
| `label` | `string` | The group's name. Default `"Rate"`. |

It takes the text colour: set `color` on it or its parent. The jump and the ring leave the icons' box, so keep room around it, with no `overflow: hidden` right next to it.

## Fold orb

<a href="https://saralobolibrary.com/orb?ref=github"><img src="https://saralobolibrary.com/og/orb.jpg" width="600" alt="Fold orb, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/orb?ref=github)

An AI assistant orb that pays attention without a face, drawn by one WebGL shader (no dependencies): a glass sphere with two twisted folds of light inside, in three sibling tones that each paint their own ground. Typing, it sharpens and turns its fold and its rim toward the caret, and every key gives it a small push; listening and speaking, the voice ripples its folds; thinking, its folds turn faster and it defocuses into soft stripes of colour. Every motion runs on its own spring, so a change of state or tone never jumps.

```jsx
import { useRef, useState } from 'react';
import { FoldOrb } from 'craft-library';

const field = useRef(null);
const [state, setState] = useState('idle');   // yours: "idle", "typing", "listening", "thinking" or "speaking"

<FoldOrb tone="steel" state={state} height={420} follow={field} />
<input ref={field} />

// or as the library shows it, with its own dashboard: the tones and the states inside it
<FoldOrb tone="blue" height={560} controls />
```

| Prop | | |
|---|---|---|
| `tone` | `"steel"`, `"mist"` or `"blue"` | Mid grey with a white glow, a light ground with clear glass, or night blue. Default `"steel"`. |
| `state` | `"idle"`, `"typing"`, `"listening"`, `"thinking"`, `"speaking"` | Default `"idle"`. |
| `height` | `number` or CSS length | It is 100% wide. Default `420`. |
| `follow` | a ref, an element or a selector | A text field: while it has focus, the orb watches its caret and reacts to every key. |
| `level` | `0`–`1` | Your own audio, for `"listening"` and `"speaking"`. Leave it out and a built-in voice drives them. |
| `mic` | `boolean` | `"listening"` uses the microphone (it asks for permission). |
| `label` | `string` | Its accessible name. Default `"AI assistant"`. |
| `controls` | `boolean` | Its dashboard inside it: a glass bar with the three tones and the five states. |
| `labels` | `{ tones, states }` | The dashboard's words, e.g. `{ states: { idle: "Ready" } }`. English by default. |
| `onChange` | `({ tone, state }) => void` | Each choice made on the dashboard. |

It paints its own ground in each tone, so give it a box: a hero area or the top of a chat screen. Each orb uses one WebGL context.

## Leporello

<a href="https://saralobolibrary.com/leporello?ref=github"><img src="https://saralobolibrary.com/og/leporello.jpg" width="600" alt="Leporello, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/leporello?ref=github)

A brand book folded like a leporello, in CSS 3D with no dependencies: the pages fold against each other on alternate creases, flat in the middle and tighter towards the edges, each lit by the angle of its fold. The strip drifts on its own at a speed that breathes (slow with a page in the middle, quick between pages), stops under the pointer, and can be dragged or leafed with the arrow keys; the background takes the blurred light of the middle page. A click on the middle page grows it on four springs into a page of its own, with its title, text and arrows; the × or Esc puts it back where it came from.

```jsx
import { Leporello } from 'craft-library';

<Leporello height={560} />   // the library's own book (Olea)

<Leporello height={560} pages={[
  { title: 'Cover', text: 'One line about it.', image: '/img/cover.jpg' },
  // … four or more
]} onOpen={(i) => console.log('opened', i)} />
```

| Prop | | |
|---|---|---|
| `height` | `number` or CSS length | It is 100% wide and paints its own dark ground. Default `560`. |
| `pages` | `[{ title, text, image }]` | Four or more. Leave it out to show the library's own brand book (loaded from the CDN). Portrait pictures (3:4) fit best. |
| `kicker`, `title` | `string` | The small word and the heading above the strip. Defaults `"OLEA"` and `"Brand <em>book</em>"`. |
| `autoplay` | `boolean` | `false` keeps it still until someone drags it. Default `true`. |
| `onChange`, `onOpen`, `onClose` | `(index) => void` | The page in the middle, a page opened, a page closed. |
| `labels` | `{ open, close, prev, next, region }` | The "Open" disc's word and the buttons' names. |

Made for desktop: give it a wide box, about 880×560 or more. The headings use Cormorant Garamond from Google Fonts (`fonts: false` in `mountLeporello` leaves it to you).

## Record crate

<a href="https://saralobolibrary.com/crate?ref=github"><img src="https://saralobolibrary.com/og/crate.jpg" width="600" alt="Record crate, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/crate?ref=github)

A record collection browsed like a crate, with no dependencies. The records stand in depth and drift on their own; the one in front tips forward on a hinge as you drag or scroll, and its title, artist and year tip with it while the next record's stand up behind. Play turns the cover into the record itself: it flies to the player on three springs, rounds into a circle and shrinks into the label, uncovering the vinyl, while the player's ground grows out of the cover's square. Play and pause are one shape; the next track presses its label on and floods the backdrop from the record. Minimising contracts the ground into the mini player, bottom edge first, and the record keeps spinning in it. Nothing fades in; every change runs on springs and can be interrupted half-way.

```jsx
import { RecordCrate } from 'craft-library';

<RecordCrate height={640} />   // the library's own records

<RecordCrate height={640} records={[
  { title: 'Midnight Drive', artist: 'Night Sail', year: '1986', cover: '/img/midnight.jpg', track: 'Highway 84', duration: 252 },
  // … three or more
]} onPlay={(i) => myPlayer.play(i)} onPause={() => myPlayer.pause()} />
```

| Prop | | |
|---|---|---|
| `height` | `number` or CSS length | It is 100% wide and paints its own dark ground. At least `420`; default `640`. |
| `records` | `[{ title, artist, year, cover, track, duration, songs, tint }]` | Three or more. `cover`: a square picture. `track` and `duration` (seconds) are the song the player shows; `tint` colours the mini player. Leave it out for the library's own records (loaded from the CDN). |
| `layout` | `'auto'`, `'phone'`, `'desktop'` | `auto` uses the phone layout below 720 px of width and the desktop one above. |
| `autoplay` | `boolean` | `false` keeps the crate still until someone drags it. Default `true`. |
| `playing` | `boolean` | Starts with the mini player playing. |
| `start` | `number` | The record in front at first. Default `2`. |
| `avatar` | URL | The picture at the top left. |
| `onChange`, `onOpen`, `onClose`, `onPlay`, `onPause`, `onSkip` | `(index) => void` | The record in front, the player opened or minimised, playback started or paused, the track skipped. It plays no sound: hook your audio up to these. |
| `labels` | `{ home, search, library, album, songs, playingFrom, play, pause, previous, next, … }` | Every word and button name (English by default). |

The words use Figtree from Google Fonts (`fonts: false` in `mountRecordCrate` leaves it to you).

## Magic sphere and Sweep

<a href="https://saralobolibrary.com/sphere?ref=github"><img src="https://saralobolibrary.com/og/sphere.jpg" width="296" alt="Magic sphere, Sara Lobo Library"></a> <a href="https://saralobolibrary.com/sweep?ref=github"><img src="https://saralobolibrary.com/og/sweep.jpg" width="296" alt="Sweep, Sara Lobo Library"></a>

[See the Magic sphere live and copy its prompt →](https://saralobolibrary.com/sphere?ref=github) · [See the Sweep live and copy its prompt →](https://saralobolibrary.com/sweep?ref=github)

Two "thinking" indicators for the wait while an answer is being written: a ball of dots, drawn on a canvas, with the word beside it. The **Magic sphere** is a Rubik's cube on a ball, one grey tone per face: its slices turn and scramble the pieces, retrace their steps until every piece is home, and the ball lights up for a moment while a light passes through the word. In the **Sweep**, a wave crosses a dotted globe from left to right, lifting the dots it passes, runs on through the word at the same speed, and rests.

```jsx
import { MagicSphere, SweepSphere } from 'craft-library';

{isThinking && <MagicSphere />}
{isThinking && <SweepSphere label="Searching" />}
```

| Prop | | |
|---|---|---|
| `label` | `string` | The word beside the ball. Default `"Thinking"`; `""` shows the ball alone (still announced as "Thinking"). |
| `size` | `number \| string` | The ball, px or any CSS length. Default `32`. Under 64px it draws more, finer dots, made to sit beside text; larger, it shows the full detail. |

Both are made for a dark background: the dots and the word are light. On a light one, set `--thinking-ink` (the dots and the light in the word) and `--thinking-dim` (the word at rest) on it or a parent. The element is a `role="status"`.

## Panorama

<a href="https://saralobolibrary.com/panorama?ref=github"><img src="https://saralobolibrary.com/og/panorama.jpg" width="600" alt="Panorama, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/panorama?ref=github)

A hero for people who work with moving pictures. A clip opens full-bleed under letterbox bars while the title tracks in, its letters closing up from a wide spacing and out of a blur, centre first; then the clip shrinks into one screen of a panorama of monitors around you, and the other screens arrive in a wave from it. The pointer turns your head. The screens are black and white: colour lives only in a soft circle around the pointer, and the screen under it lights the dark with its own colours while focus brackets lock on and name it.

```jsx
import { PanoramaReel } from 'craft-library';

<PanoramaReel height="100vh" title="Northlight" text="Films for the" textItalic="long evening." />
```

| Prop | | |
|---|---|---|
| `height` | `number \| string` | The box it fills: 100% wide and this tall. Default `640`. |
| `title`, `text`, `textItalic` | `string` | The title, and the line under it (`textItalic` follows `text` in the display face). Defaults: "Lorem ipsum", "Dolor sit amet," "consectetur adipiscing." |
| `video` | `{ src, poster, title, year }` | The opening clip, which then becomes the screen in the middle. |
| `stills` | `{ src, title, year }[]` | Up to 16 pictures for the other screens, cropped to 16:10. With neither `video` nor `stills`, it shows the library's own clip and 15 stills (served from jsDelivr). |
| `labels` | `boolean` | "CAM 07" on each screen. Default `true`. |
| `intro` | `boolean` | `false` starts it settled, without the opening. Default `true`. |
| `cursor` | `boolean` | The dot-and-ring pointer, for a mouse or trackpad. Default `true`. |
| `fonts` | `boolean` | `false` doesn't load Cormorant Garamond, Geist and Geist Mono from Google Fonts. Default `true`. |
| `replay` | `any` | Change it (a counter, say) to play the opening again. |

It is WebGL with no dependencies, so one per screen is best. Your clip and pictures must come from your own site or one that allows CORS. The opening plays the first time it comes into view; without WebGL it shows the poster and the title, still.

## Winter set

<a href="https://saralobolibrary.com/winter?ref=github"><img src="https://saralobolibrary.com/og/winter.jpg" width="600" alt="Winter set, Sara Lobo Library"></a>

[See it live and copy its prompt →](https://saralobolibrary.com/winter?ref=github)

Nine everyday controls for December, in 3D, each in three climates: `night` (dark glass and amber light), `snow` (a white morning) and `classic` (lacquered red and green, like an old toy).

- **Toggle**: a snow globe rolls across a valley. Off is night, with a moon and stars; on is broad day.
- **Slider**: you push a snowball. It grows, and the ground shows where it has passed.
- **Radio**: glass baubles on threads. The chosen one lights up and swings.
- **Checkbox**: a Christmas cookie, and the check is piped on in icing.
- **Button**: two of them. `gift` folds itself into a parcel with a bow; `sleigh` turns into Santa's sleigh, flies off and comes back empty. Both end on "Sent".
- **Progress**: a candy cane that turns as it fills a glass tube.
- **Tabs**: a string of lights, with the bulb of the current tab lit.
- **Bell**: rings when the count goes up.
- **Loader**: an ice crystal that grows branch by branch, never the same twice.

```jsx
import { WinterToggle, WinterRadio, WinterTabs, WinterProgress } from 'craft-library';

<WinterToggle theme="night" checked={on} onChange={setOn} label="Snow mode" />
<WinterRadio options={['Standard', 'Express', 'Pickup']} value={delivery} onChange={setDelivery} label="Delivery" />
<WinterTabs tabs={['Home', 'Gifts', 'Orders', 'You']} value={tab} onChange={(name, index) => setTab(index)} />
<WinterProgress theme="classic" value={64} />
```

| Component | Its own props |
|---|---|
| `WinterToggle` | `checked`, `defaultChecked`, `onChange(checked)`, `label`, `disabled` |
| `WinterSlider` | `value`, `defaultValue`, `onChange(number)`, `min`, `max`, `step`, `label`, `disabled` |
| `WinterRadio` | `options`, `value`, `defaultValue`, `onChange(option, index)`, `label`, `name` |
| `WinterCheckbox` | `checked`, `defaultChecked`, `onChange(checked)`, `text`, `label`, `name`, `disabled` |
| `WinterButton` | `variant` (`"gift"` or `"sleigh"`), `text`, `done` (the word at the end, default `"Sent"`), `onClick` (at the press), `type`, `disabled` |
| `WinterProgress` | `value` (0–100), `label` |
| `WinterTabs` | `tabs`, `value` (index), `defaultValue`, `onChange(name, index)`, `label` |
| `WinterBell` | `count`, `onClick`, `label` |
| `WinterLoader` | `text` (`""` for the crystal alone) |

All of them take `theme` (`"night"`, `"snow"` or `"classic"`, default `"night"`) and `size`, the piece's height in px or any CSS length. The text uses your page's font. Put `night` on a dark ground, `snow` on a light one and `classic` on deep red. They are WebGL (three.js 0.169, which comes with the package and loads the first time one mounts) and share one context, so a whole form of them is fine. A piece at rest stops drawing, except the loader, and nothing draws off screen.

## Plain HTML

One script registers twenty-three tags. Same pieces, same props as attributes.

```html
<script src="https://cdn.jsdelivr.net/npm/craft-library@0/dist/craft.js"></script>

<glass-nav active="0"></glass-nav>        <!-- "select" event: e.detail.index -->
<like-button></like-button>               <!-- "change" event: e.detail.liked -->
<magnetic-icon size="40"></magnetic-icon>
<iridescent-card></iridescent-card>       <!-- "cardturn" event: e.detail.face; 100% wide, 480px tall unless you size it -->
<piggy-bank></piggy-bank>                 <!-- "piggydone" event after each play; el.play() replays; 100% wide, 560px tall unless you size it -->
<magic-sphere></magic-sphere>             <!-- label="Thinking" (default; label="" for the ball alone), size="32" -->
<sweep-sphere></sweep-sphere>
<panorama-reel heading="Lorem ipsum"></panorama-reel>  <!-- text, text-italic; video and stills as JSON; el.replay(); 100% wide, 640px tall unless you size it -->
<map-pin></map-pin>                       <!-- "pinchange" and "pinconfirm" events: e.detail { address, neighbourhood, place }; label-title, label-confirm, label-confirmed; el.replay(); 100% wide, 560px tall unless you size it -->
<token-wheel></token-wheel>               <!-- "tokenscontinue" event; label-eyebrow, label-title, label-cta, initials; frame="false", controls="false", turned; el.turn(true|false), el.replay(); 100% wide, 900px tall unless you size it -->
<thumbs-reaction></thumbs-reaction>       <!-- "change" event: e.detail.value ("up", "down" or null); value, size="24", label-up, label-down; el.set(v), el.play("up") -->
<fold-orb tone="steel" follow="#ask"></fold-orb>  <!-- tone steel|mist|blue, state idle|typing|listening|thinking|speaking (change the attribute or el.state), height="420", level="0.6", mic, controls (its dashboard; "change" event: e.detail { tone, state }); el.pulse(), el.lookAt(x, y) -->
<leporello-book style="height:560px"></leporello-book>  <!-- "leporellochange", "leporelloopen", "leporelloclose" events: e.detail.index; pages as JSON, kicker, heading, autoplay="false"; el.open(), el.close(), el.next(), el.prev() -->
<record-crate style="height:640px"></record-crate>  <!-- "cratechange", "crateopen", "crateclose", "crateplay", "cratepause", "crateskip" events: e.detail.index; records as JSON, layout="phone"|"desktop", autoplay="false", playing, start; el.open(), el.close(), el.play(), el.pause(), el.next(), el.prev() -->

<!-- the winter set: theme="night | snow | classic", size; "winterchange" event: e.detail.value; el.set(value) -->
<winter-toggle checked label="Snow mode"></winter-toggle>
<winter-slider value="58" label="Volume" theme="classic"></winter-slider>
<winter-radio options="Standard, Express, Pickup" value="Express" label="Delivery"></winter-radio>
<winter-checkbox text="Gift wrap" checked></winter-checkbox>
<winter-button variant="sleigh" text="Send gift" done="Sent"></winter-button>
<winter-progress value="64"></winter-progress>
<winter-tabs tabs="Home, Gifts, Orders, You" value="1"></winter-tabs>
<winter-bell count="3"></winter-bell>
<winter-loader text="Loading"></winter-loader>
```

With a bundler and no React: `import 'craft-library/elements'`.

## Motion and access

Every item is a real `<button>` with an accessible name; the nav marks the chosen one with `aria-current` and moves with the arrow keys. The card is a `role="button"` that Enter, Space and the arrow keys turn over; the piggy bank and the map pin's map are labelled images; the pin's address is announced as it changes and Confirm is a real button. With `prefers-reduced-motion`, the heart only changes colour, the nav only slides, the magnet stays still, the card swaps faces with a fade, with no entrance and no breathing, the piggy bank stays in place while the coins appear inside it and its eyes close, the thinking balls hold still and only breathe, the panorama skips its opening and starts settled, the map pin appears in place without its flight, the token wheel starts formed and still, the thumbs only fill, the orb stops swaying and turns its folds slowly, the leporello stops drifting on its own and its page opens and closes in place, and the record crate stops drifting on its own and its changes become cuts, and the winter pieces change state without the springs or the falling snow. The token wheel's wheel is a `role="button"` that Enter and Space replay, its title is a heading and its round buttons are real buttons with names. The panorama's title is a heading; its screens and cursor are decorative. The thumbs are a group of two `<button aria-pressed>`, each with a name, and holding Enter or Space charges the jump like a press. The orb is a labelled image (`role="img"`). The leporello is a labelled region (`aria-roledescription="carousel"`): the arrow keys leaf through it, Enter opens the middle page, Esc closes it, and focus moves to its close button. The record crate's stack is a labelled region (`aria-roledescription="carousel"`): the arrow keys browse it, Enter plays the record in front and Esc minimises the player; every button has a name. The winter pieces are real controls underneath (a switch, an input, a range, radios, a checkbox, buttons, tabs, a progress bar and a status), so forms, the keyboard and screen readers work as usual.

MIT · [Sara Lobo Library](https://saralobolibrary.com)

## Credit

The pieces are free and MIT-licensed. If you use one, a credit is welcome, never required:

- every file keeps a one-line `/*!` comment saying where it comes from (minifiers keep that kind);
- in the browser console, the package says once, quietly, where the pieces come from. To skip it, set `window.CRAFT_LIBRARY_QUIET = true` right after importing the package;
- to show it in your README or on your site, paste this badge:

```md
[![Made with Sara Lobo Library](https://img.shields.io/badge/made_with-Sara_Lobo_Library-111214?style=flat-square)](https://saralobolibrary.com/?ref=badge)
```

[![Made with Sara Lobo Library](https://img.shields.io/badge/made_with-Sara_Lobo_Library-111214?style=flat-square)](https://saralobolibrary.com/?ref=github)

# Suno Player

An unofficial web player for public [Suno](https://suno.com) playlists.
Paste a playlist link and listen in the browser without an account or build step.

## Run it

```bash
npm install
npm start
# → http://localhost:3000
```

Or directly:

```bash
PORT=4173 node server.js
```

Requires Node.js 18 or newer (uses the built-in `fetch`).

## How it works

- `server.js` serves `index.html` and proxies Suno's playlist API. The browser can't
  call Suno directly because its API doesn't send CORS headers.
- Suno's newer audio files are AES-128-CTR encrypted and delivered as `m4a`/Opus.
  The server asks Suno's rights endpoint for the wrapped key and IV, unwraps them
  with AES-256-GCM, and decrypts the audio on the fly.
- Audio is streamed through `/api/audio/<clipId>` with HTTP Range support, so seeking
  works without downloading whole tracks first. The server does not write audio to
  disk; offline opt-in stores selected tracks in the browser's cache.
- Playlists, clips and keys are cached in memory for a few minutes.

## Features

- Playlists are curated by an admin (see below). The home page shows the admin's
  playlists. New visitors open “Semua Lagu” by default; returning visitors get
  their last-played playlist. “Semua Lagu” combines tracks across admin playlists.
  Tracks are ordered by when they were added, newest first. Play counts are
  shown for statistics but do not affect the order.
- Search tracks, including lyrics and prompts, and view details, tags and comments for each song.
- Karaoke view with time-synced lyrics, click-to-seek lines, tap-to-sync calibration and per-track offset; timing is saved in the browser.
- Play counts come from playback started on this site, not Suno's counters.
- Visitors can like songs and leave comments without providing a name. Admins can like and reply to comments.
- Playback continues while switching playlists or opening the About view.
- New-song alerts show the title and playlist for five seconds. Select “Mainkan sekarang” to play the song.
- Visitors can opt in to browser push notifications, with a “Mainkan sekarang” action for each new song. In-app alerts remain available while the site is open.
- The donation QR is served from `QRIS.png` and cached by browsers for one day.
- The public player, About page, playlist data and app settings are cached in each
  browser for offline use. A track is saved automatically after playback starts;
  its title is marked “Offline” when available in the cache. You can also save or
  remove tracks from their details. Cached audio is stored per device and older
  tracks are removed when the configured limit is reached.
- The About page at `/about` describes Budijoi and links to the supplied music, social and photography profiles.
- Downloading audio requires a PIN; by default it uses the admin PIN.
- Queue drawer, shuffle, repeat one/all, playback speed, volume, mute.
- Keyboard shortcuts: `Space` play/pause, `←`/`→` seek, `N`/`P` next/previous,
  `M` mute, `S` shuffle, `R` repeat, `Q` queue.
- Remembers your last playlist and position in `localStorage`.
- Saves imported playlists, individual songs, and combined URL collections in the library.
- Responsive layout and Media Session integration for track details and playback controls in supported mobile notifications and lock screens.

## Admin

Playlist management lives at `/nugaduhna` and is protected by a PIN
(default `170884`, initially configurable with `ADMIN_PIN`):

```bash
ADMIN_PIN="your-pin" npm start
# → http://localhost:3000/nugaduhna
```

Set `DOWNLOAD_PIN` to use a different initial PIN for audio downloads. If omitted,
downloads use the admin PIN. Admins can change either PIN from the panel; saved
overrides are hashed in a private server-side file and take precedence over the
environment values.

Admin features:

- Add, edit and delete playlists.
- Add songs to a playlist by pasting a Suno song URL (`https://suno.com/song/<id>`);
  the server fetches title, artist, cover and audio. Manual entries are also possible.
- Edit the app name, tagline, hero title/subtitle, eyebrow, footer and theme color
  shown on the public player.
- Review notifications from the top-right icon, open the dedicated comments page,
  like or reply to visitor comments, and delete comments.
- Change the admin login PIN and audio download PIN.
- Enable or disable offline caching, set the per-browser audio limit, and request
  that offline caches be cleared. Open browsers receive the clear request while
  online; offline browsers apply it the next time they reconnect and open the site.

Data is stored server-side in `config.json`, `playlists.json`, `comments.json`,
`likes.json`, `play-counts.json`, `admin-notifications.json` and `push-subscriptions.json`.
The server creates a VAPID key pair in `web-push-keys.json` for browser push delivery.
Keep both push files between restarts; they contain private subscription data and key material.
PIN overrides are stored separately in `admin-pins.json`; the server excludes it from static routes.

## Private playlists

Public playlists work out of the box. For private ones, give the server a Suno
session token:

```bash
SUNO_TOKEN="your-suno-bearer-token" npm start
```

The token is only used server-side and is never sent to the browser.

## Notes

- This is an unofficial project and is not affiliated with Suno.
- Suno can change its API or encryption at any time; playback may break if it does.
- Please respect Suno's terms of service and the rights of the artists.

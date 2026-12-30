# Media app compatibility

PhoneBox uses the operating system's media-session interface rather than automating a streaming service's private web
player. This keeps playback control local and avoids storing streaming-service credentials.

## Supported players

| App | Windows | Linux | macOS | Notes |
|---|---|---|---|---|
| Apple Music | Windows media session | MPRIS when exposed by the installed player | macOS Now Playing | Native media-session transport and metadata; macOS permissions/OS behavior apply. |
| Amazon Music | Windows media session | MPRIS when exposed by the installed player | macOS Now Playing | Recognized by `AMAZONMOBILELLC.AMAZONMUSIC` / `Amazon Music.exe`; plain alias matching preserves prior app filters. |
| VLC | Windows media session when published | MPRIS via `playerctl` | macOS Now Playing when published | Linux requires VLC's MPRIS interface and `playerctl`. |
| Netflix | Browser media session or native app session | Browser MPRIS session | Browser/macOS Now Playing session | Browser sessions are identified as Chrome, Edge, Firefox, etc.; the OS does not reliably expose the website name. |
| Prime Video | Browser media session or native app session | Browser MPRIS session | Browser/macOS Now Playing session | Same browser attribution limitation as Netflix. |

## Controls

The existing Media Remote uses the platform media-session controls for play/pause, previous/next and seek when the
active player advertises those capabilities. The phone displays metadata and artwork supplied by the player. The
existing system volume and per-application audio controls remain separate from transport controls.

The Now Playing app counter separates **Active players** from **Installed apps — launch**, and remains accessible when
no session is currently active so installed apps can still be launched. Active-player choices bind the snapshot and
transport controls to that exact published session. Installed-app choices launch the selected application via
`POST /api/media/launch?id=...` (guarded by `ControlDeck.MediaSelectionAllowed` and phone authorization); launching does
not itself create a media session or guarantee playback has started. Once the app publishes a session, it appears under
Active players and can be selected. Windows discovers Start Menu `.lnk` shortcuts in the user's and common Start Menus;
macOS discovers `.app` bundles; Linux discovers the desktop launchers shown by the desktop environment. Windows uses
Global System Media Transport Controls session IDs, Linux selects an MPRIS player through `playerctl`, and macOS uses
its Now Playing source. Windows also retains artwork-swipe cycling through eligible active sessions. An explicit active-
player choice overrides the automatic follow/ignore filter and stays pinned when that player stops, rather than silently
redirecting transport commands or global media keys to another player.

### Synced lyrics and seeking

- Local `.lrc` files support word-level timestamps when provided.
- Synced lyrics follow players that report a live advancing position even without a total duration (`PosKnown`).
- The playback position slider continues following player position updates after a seek while retaining focus.

### Limitations

Windows GSMTC does not provide generic subtitle-track or audio-language selection. Service-specific features such as
Apple Music/Spotify private APIs or Netflix/Prime Video subtitle and audio-track controls are not implemented here.

### Browser playback

For Netflix and Prime Video in a browser, use a browser that publishes media-session metadata to the operating system.
The active session is controlled as a browser media session; PhoneBox cannot reliably distinguish two streaming sites
running in separate tabs when the browser exposes only one combined session. Some services or browser versions may
not publish seek/previous/next capabilities, in which case those controls remain unavailable rather than being simulated.

### Native applications

Native app names are normalized for the known Apple Music, VLC, Netflix and Prime Video package identifiers. The
underlying transport remains the operating system media-session interface; this is not a private API integration and
does not bypass DRM, subscription checks, or service restrictions.

## Verification

The cross-platform name-normalization tests cover known native package identifiers. Runtime playback still depends on
the installed app, OS version, media-session publication, and the controls the player advertises. Validate each target
on the actual desktop before treating all controls as available.

# Media app compatibility

PhoneBox uses the operating system's media-session interface rather than automating a streaming service's private web
player. This keeps playback control local and avoids storing streaming-service credentials.

## Supported players

| App | Windows | Linux | macOS | Notes |
|---|---|---|---|---|
| Apple Music | Windows media session | MPRIS when exposed by the installed player | macOS Now Playing | Native media-session transport and metadata; macOS permissions/OS behavior apply. |
| VLC | Windows media session when published | MPRIS via `playerctl` | macOS Now Playing when published | Linux requires VLC's MPRIS interface and `playerctl`. |
| Netflix | Browser media session or native app session | Browser MPRIS session | Browser/macOS Now Playing session | Browser sessions are identified as Chrome, Edge, Firefox, etc.; the OS does not reliably expose the website name. |
| Prime Video | Browser media session or native app session | Browser MPRIS session | Browser/macOS Now Playing session | Same browser attribution limitation as Netflix. |

## Controls

The existing Media Remote uses the platform media-session controls for play/pause, previous/next and seek when the
active player advertises those capabilities. The phone displays metadata and artwork supplied by the player. The
existing system volume and per-application audio controls remain separate from transport controls.

The Now Playing app counter opens an exact app picker. Windows also retains artwork-swipe cycling through
eligible sessions. The picker lists apps with an OS media session, not every installed app: a player appears once it
publishes a session. Windows selects a Global System Media Transport Controls session by its app user-model ID; Linux
selects an MPRIS player through `playerctl`. An explicit picker choice overrides the automatic follow/ignore filter
until that player disappears. macOS can select its current system Now Playing source and running Spotify/Music apps
through AppleScript. It cannot independently enumerate or select arbitrary browser tabs or other apps that do not expose
their own per-app media controls.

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

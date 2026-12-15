# Apps

Web apps

## How to Use
1. Open **(https://kchen2241.github.io/Apps/)** in **Safari**.
2. Choose the web app you want to use.
3. Tap the **Share** button.
4. Scroll down and tap **Add to Home Screen**.
5. Tap **Add** in the top-right corner to place the app icon on your Home Screen.

## Apps
* **goodlist** – Simple checklist app for all purposes.
* **brainPatch** – Grow a cozy garden with your focus.

<details>
<summary>brainPatch details</summary>

# brainPatch

**Rewire your life.**

Live site: https://brainpatch.vercel.app/

brainPatch is a cozy, mobile-first focus timer that turns time spent studying,
reading, or doing deep work into a growing isometric garden. Every completed
session adds focus minutes, restores garden stability, and can earn a decorative
treasure to place in the garden.

## What it includes

- A customizable focus timer with activity labels, 5–180 minute durations,
  a separate 5–30 minute break timer, saved durations, and a fullscreen timer
  view.
- A Three.js orthographic isometric garden with grid-based object placement,
  animated scenery, stage-specific environments, lighting, and shadows.
- Five garden stages, from a neglected plot to a flourishing sanctuary.
- Stability progression where each focused hour restores 50% stability.
  Stability carries over between stages: reaching 125% advances the garden and
  leaves 25% stability for the new stage.
- Inactivity does not reduce garden stability or regress its stage. Optional
  doomscroll regression is off by default.
- A Garden Storage Box for timer rewards and purchased decorations, with
  placement, movement, rotation, pickup, and persistent grid coordinates.
- Garden Shop decorations purchased with study minutes.
- Focus, doomscroll, and garden-addition statistics with a patch log.
- PWA support for installing brainPatch on a phone or desktop. PNG icons are
  provided for browser bookmarks, PWA installs, and the iOS Home Screen.

## Account sign-in

Sign up with a unique name and password. Names are case-insensitive, 3–32
characters long, and use letters, numbers, underscores, or hyphens (starting
with a letter or number). Choose to add your email to your account or sign up without an email.
Emails can be changed in the settings.

New accounts start at 50% stability. Existing gardens keep their progress.
Signed-in users can permanently delete their account and synced garden from the
profile menu; this also clears the garden on the current device.
The garden-sync migration adds missing garden fields and patch-log
storage and updates the version and minute types. Signed-in patch notes sync
with the garden (up to 24 entries). Open devices refresh notes while visible
and when returning to the app. When a device has notes missing from the
account, you can import them. On the first sync after this migration, you can
also choose whether to use that device's saved garden instead of the account's.
Declined local data is backed up in browser storage under
`brainpatch-unimported-log-` or `brainpatch-unimported-garden-` keys. Sync other
devices before making changes: concurrent offline changes are not merged.

Signed-in users can view and copy their personal account token in the profile
menu under iOS Sync / Settings to automate doomscroll logging with Apple
Shortcuts. Apply the latest migration before deploying to enable the optional
regression setting for Shortcut sessions. Refresh the app after a Shortcut
session and before making other changes so its updated garden state is loaded.
Keep this token private.

## How progression works

Focus time is added to the lifetime focus total after a session completes.
Stability is a separate progress meter:

- 30 minutes restores 25% stability.
- 60 minutes restores 50% stability.
- 90 minutes restores 75% stability.
- When stability reaches 100%, the garden advances one stage and keeps any
  overflow.
- Doomscroll minutes are shown alongside lifetime focus minutes. Regression is
  off by default; enable it in the gear menu to reduce stability by 2
  points per 5 minutes (0.4 per minute), including Apple Shortcut sessions.

</details>

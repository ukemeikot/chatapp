# HNG Stage 5 — React Native Chat

One-to-one chat built on top of the HNG Stage 5 React Native starter. Expo SDK 55, TypeScript, Firebase (Auth + Firestore + Storage), Zustand for state.

---

## Features

All six Stage 5 required features plus the prerequisite "new chat" flow.

### Prerequisite — Start a new chat
- Search users by email or display name (live, debounced).
- Opens or reuses a conversation document keyed by both UIDs so two users can never end up with duplicate threads.
- Loading / empty / no-results / error states on the search list.
- Files: [src/app/chats/new.tsx](src/app/chats/new.tsx), [src/hooks/useUserSearch.ts](src/hooks/useUserSearch.ts), [src/services/conversations.ts](src/services/conversations.ts).

### 1. Typing indicator
- Animated three-dot indicator in the chat header.
- Backed by per-user typing markers under `conversations/{id}/typing/{uid}`; throttled writes while typing, auto-clears after a 3 s idle window.
- Files: [src/components/TypingDots.tsx](src/components/TypingDots.tsx), [src/hooks/useTyping.ts](src/hooks/useTyping.ts), [src/services/typing.ts](src/services/typing.ts).

### 2. Emoji reactions
- Long-press a message → reaction row (`👍 ❤️ 😂 😮 😢 🙏`) + action sheet.
- One reaction per user per message; tapping the same emoji removes it. Reactions render under the bubble and update in real time.
- Files: [src/components/MessageActionsSheet.tsx](src/components/MessageActionsSheet.tsx), [src/components/ReactionsBar.tsx](src/components/ReactionsBar.tsx), [src/services/reactions.ts](src/services/reactions.ts).

### 3. Audio messages
- Hold-to-record button. Recording state shown inline; release sends.
- Playback bubble with play/pause + 1× / 2× speed toggle and a progress bar.
- Files: [src/components/RecordButton.tsx](src/components/RecordButton.tsx), [src/components/AudioMessage.tsx](src/components/AudioMessage.tsx), [src/hooks/useAudioRecorder.ts](src/hooks/useAudioRecorder.ts), [src/hooks/useAudioPlayer.ts](src/hooks/useAudioPlayer.ts).

### 4. Image & video messages
- Attach sheet offers **Take Photo / Record Video / Choose from Gallery** ([src/components/MediaSourceSheet.tsx](src/components/MediaSourceSheet.tsx)).
- **Client-side compression is mandatory.** Images are resized to a 1600 px long edge and re-encoded as JPEG quality 0.7 via `expo-image-manipulator`. Videos run through `react-native-compressor`'s `auto` profile. Raw uploads never hit Storage.
- Videos generate a thumbnail (`expo-video-thumbnails`) that is uploaded alongside the `.mp4` so the bubble shows a still frame with a play badge and duration.
- Fullscreen viewer with loading spinner, error state, native video controls (scrub / replay / volume).
- Files: [src/services/media.ts](src/services/media.ts), [src/components/MediaMessage.tsx](src/components/MediaMessage.tsx), [src/components/AttachButton.tsx](src/components/AttachButton.tsx), [src/app/viewer.tsx](src/app/viewer.tsx).

### 5. Read receipts
- Per-user `reads.{uid}` timestamp on each conversation doc; updated when the receiver opens the chat.
- Status ticks on outgoing bubbles: **Sending** (clock) → **Sent** (single check) → **Delivered** (double check) → **Seen** (blue double check).
- Files: [src/utils/messageStatus.ts](src/utils/messageStatus.ts), [src/components/MessageBubble.tsx](src/components/MessageBubble.tsx), [src/services/conversations.ts](src/services/conversations.ts).

### 6. In-chat search
- Search icon in the header opens an inline search field that filters the visible message list and highlights matches inside each bubble.
- Loading skeleton, "no results" empty state, and a quick toggle to clear and exit.
- Files: [src/components/HighlightedText.tsx](src/components/HighlightedText.tsx), search controls in [src/app/chats/[id].tsx](src/app/chats/[id].tsx).

### 7. Edit / Delete
- Long-press your own message → **Edit** or **Delete**.
- Edited messages render with an `edited` label; original `text` field is overwritten, `editedAt` timestamp is set.
- **Delete for me** — adds the caller's UID under `deletedFor.{uid}`; hidden only on that device.
- **Delete for everyone** — sets `deletedForEveryone: true` and strips `text` / `audio` / `media` via `deleteField()`. Bubble renders as "Message deleted" for both sides. Server-enforced: Firestore rules only permit deletes/updates where `request.auth.uid == resource.data.senderId`.
- Files: [src/services/messages.ts](src/services/messages.ts), [firestore.rules](firestore.rules).

---

## Non-functional must-haves

| Requirement | How it's met |
| --- | --- |
| Declared state-mgmt lib | **Zustand** — [`authStore`](src/stores/authStore.ts), [`usersStore`](src/stores/usersStore.ts). No `setState` pyramids. |
| Loading + error + empty on every async screen | Login, chat list, chat room, new-chat search, viewer all have all three states. |
| Realtime under 2 s | Direct Firestore `onSnapshot` listeners — no manual refresh anywhere. |
| Offline send queues | Firestore SDK persists writes locally and replays on reconnect. Outbound text messages use `serverTimestamp()` so order is preserved across reconnect. |
| Auth route guard | [`AuthGuard`](src/app/_layout.tsx) redirects unauthenticated users to `/login` and authed users away from `/login`. |
| Server-enforced ownership | [firestore.rules](firestore.rules) checks `senderId == auth.uid` on create and only permits delete by sender. Storage rules ([storage.rules](storage.rules)) require the caller's UID to be a conversation participant. |

---

## Architecture

Expo Router file-based routing under [src/app/](src/app/). Everything else under [src/](src/) is grouped by responsibility:

```
src/
├─ app/                  Screens (expo-router)
│  ├─ _layout.tsx        Root layout + AuthGuard
│  ├─ index.tsx          Entry redirect
│  ├─ login.tsx          Email/password auth
│  ├─ viewer.tsx         Fullscreen image / video viewer
│  └─ chats/
│     ├─ index.tsx       Conversation list
│     ├─ new.tsx         New-chat search
│     └─ [id].tsx        Chat room
├─ components/           Reusable UI (bubbles, sheets, buttons, audio/media views)
├─ hooks/                Encapsulated Firestore listeners + recorder/player
├─ services/             Firebase reads/writes (auth, conversations, messages, reactions, typing, storage, media)
├─ stores/               Zustand stores (auth, users cache)
├─ theme/                Colors, spacing, radius, typography tokens
├─ types/                TS interfaces for User / Conversation / Message
└─ utils/                time formatting, message status derivation
```

**Data shape**

- `users/{uid}` — profile (`displayName`, `email`, `createdAt`). Created on first sign-up.
- `conversations/{conversationId}` — `participants: [uidA, uidB]`, `lastMessage`, `lastMessageAt`, `lastSenderId`, `reads.{uid}`.
- `conversations/{conversationId}/messages/{messageId}` — `senderId`, `type: 'text'|'audio'|'image'|'video'`, `text?` / `audio?` / `media?`, `createdAt`, `editedAt?`, `deletedAt?`, `deletedForEveryone?`, `deletedFor.{uid}?`, `reactions.{uid}?`.
- `conversations/{conversationId}/typing/{uid}` — `at` timestamp.
- Storage paths — `chats/{conversationId}/media/{messageId}.jpg|.mp4|-thumb.jpg`, `chats/{conversationId}/audio/{messageId}.m4a`.

---

## Setup

```bash
pnpm install
cp .env.example .env
# fill in EXPO_PUBLIC_FIREBASE_* from your Firebase web app config
```

### Firebase setup

1. Create a project at https://console.firebase.google.com.
2. Enable **Email/Password** sign-in under Authentication → Sign-in method.
3. Create **Firestore Database** (production mode).
4. Create a **Storage bucket** (default settings — requires Blaze plan).
5. Project settings → General → Your apps → add a **Web app** and copy the config into `.env`.

### Deploy security rules

[firestore.rules](firestore.rules) and [storage.rules](storage.rules) live at the repo root. Deploy with the Firebase CLI:

Create `firebase.json`:

```json
{
  "firestore": { "rules": "firestore.rules" },
  "storage": { "rules": "storage.rules" }
}
```

Create `.firebaserc` (replace with your project ID):

```json
{ "projects": { "default": "your-firebase-project-id" } }
```

Then:

```bash
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules,storage
```

Alternative: paste the contents of each file into the Firebase Console (Firestore → Rules / Storage → Rules) and publish.

### Run the app

```bash
pnpm android   # builds + boots Android
pnpm ios       # builds + boots iOS
pnpm start     # Metro only (use with Expo Go / dev build)
```

The app prebuilds native code, so the first run will generate `android/` and `ios/`. After changing `app.json` plugins (e.g. permissions), regenerate them:

```bash
npx expo prebuild --clean
pnpm android
```

---

## Corrections made

A list of bugs and gaps in the original starter (and earlier iterations of this implementation) that were fixed during development.

### 1. Media attach was gallery-only — added camera capture
The first cut of the attach flow only called `ImagePicker.launchImageLibraryAsync`. Demo flow needs to record and snap too.
- Added `pickFromCamera('photo' | 'video')` in [src/services/media.ts](src/services/media.ts) that requests camera permission and launches the camera in the right mode.
- New [`MediaSourceSheet`](src/components/MediaSourceSheet.tsx) presents **Take Photo / Record Video / Choose from Gallery** when the paperclip is tapped.
- Registered `expo-image-picker` in [app.json](app.json) with `photosPermission`, `cameraPermission`, and `microphonePermission` strings so prebuild stamps them into Info.plist and AndroidManifest. Required `npx expo prebuild --clean` afterwards because `android/` had already been generated without the camera permission.

### 2. Fullscreen viewer rendered black for both sender and receiver
[src/app/viewer.tsx](src/app/viewer.tsx) originally used `<Image style={{ flex: 1, width: '100%' }} />` inside a `View` with `justifyContent: 'center'`. expo-image needs a measured frame before it will paint; that layout sometimes resolves to height 0 on first mount on Android until something triggers a remeasure, so the viewer just stayed black.
- Pinned the media to all four edges with `StyleSheet.absoluteFillObject` so the bounding box is unambiguous.
- Added `onLoad` / `onError` handlers on the image and a `statusChange` listener on the video player to surface real load failures instead of silently rendering black.
- Added a loading spinner and an explicit error overlay so a bad URL or denied permission shows a message, not an empty screen.
- Enabled `nativeControls` on the video so users can scrub, replay, and adjust volume during the demo.

### 3. Storage rules required cross-service Firestore reads
[storage.rules](storage.rules) gates `chats/{conversationId}/**` on the caller being a participant. The cross-service `firestore.get()` call works but bills a Firestore read on every Storage operation and only succeeds if the Storage bucket lives in the same project as Firestore. Documented this trade-off so future contributors don't accidentally split Firestore and Storage across projects.

### 4. Two project directories — `C:\chat\react-native-chat-starter` vs `C:\rn\react-native-chat-starter`
Running `pnpm android` from `C:\rn\react-native-chat-starter` resolved to `C:\chat\react-native-chat-starter` via a junction. Worth noting because edits made in one path show up in the other and can cause "my change didn't apply" confusion. Verify with `(Get-Item C:\rn\react-native-chat-starter).Target` — if it prints the chat path, you have a junction (fine); otherwise the two are independent copies.

### 5. Stale Android emulator / adb state during demo runs
`expo run:android` sometimes failed with `could not connect to TCP port 5554` even though no emulator window was visible. Caused by a half-dead emulator process leaving an `emulator-5554` entry in adb. Recovery:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" kill-server
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" start-server
& "$env:LOCALAPPDATA\Android\Sdk\emulator\emulator.exe" -avd Pixel_9
# wait for boot, then in another shell:
pnpm android
```

If the emulator window opens then dies, cold-boot the AVD in Android Studio's Device Manager (snapshot corruption) and check that Docker Desktop / WSL2 isn't hogging the Windows hypervisor.

---

## Deliverables checklist

- [x] Public GitHub repo with clean commit history
- [ ] Appetize.io link
- [ ] Demo video, 2–3 min, **two devices side-by-side**
- [ ] LinkedIn / X post tagging `@hnginternship` with `#HNGInternship` `#HNGStage5`

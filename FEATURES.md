# ROB Studio feature inventory

This inventory covers the editor on this branch. Items in the main table were identified in source. The last section lists the checks actually run. [Legacy adventure and batch tools](README.md) have separate workflows.

## Create an episode

1. Open or create a series and start an episode. Choose a blank project, reuse a cast and theme, or remix a built-in episode.
2. Open the shot inspector and expand **Build a scene**. Try *Eli gives Mia a key in the forest. “Keep it.” “Why?”* Select **Draft shots from description**.
3. Check the cast, location, reaction, timing and lines. **Preview four frames** shows a still from each shot without inserting anything. The preview uses the current stage and does not play audio.
4. Insert the sequence, then edit the individual shots. Use **Scenes** to jump, move, duplicate or remove groups. Save the episode before closing the browser.

## Studio inventory

| Area | Features | Source |
| --- | --- | --- |
| Projects | Series, episodes, pilot remix, She Came Back, reuse, recent work, local drafts, saved videos, project backup and restore | [Editor](app/page.tsx), [backup](app/roblox/cinema/backup.ts) |
| Library | Asset search, character, theme, action, dialogue and music presets, voice clips, finished exports | [Library](app/roblox/cinema/library.ts) |
| Story creation | Episode prompts, quiet stories, game prompts, script and director JSON import, reference input, manual storyboards, changes of location | [Prompt](app/roblox/cinema/prompt.tsx), [story](app/roblox/cinema/story.ts) |
| Cast | Named left and right actors, custom looks, saved models, VRM asset loading, animation clip choice, voice assignment | [Stage](app/roblox/cinema/stage.ts) |
| Sets | Sunset and midnight rooftops, school and forest, lighting and theme selection | [Locations](app/roblox/cinema/locations.ts) |
| Game worlds | Gems, lava, tower, camp, garden, town, pet, hotel, dock, island, runway, factory, mystery and arena. Round steps, courses and gem scoring | [Worlds](app/roblox/cinema/worlds.ts) |
| Scene builder | Eight four-shot patterns, choice of lead, prop, place, expression, opening and closing lines, three paces, manual controls, placement and duration checks | [Builder](app/roblox/cinema/scene-builder.tsx) |
| Timeline | Shot thumbnails, scrubbing, undo and redo, drag reorder, duplicate, delete, duration fitting, group boundaries, scene navigation and reordering, pose and prop resets | [Timeline](app/roblox/cinema/timeline.ts) |
| Physical acting | Solo, paired and joint actions. Jump, run, wave, dance, hug, cry, arrive, leave, find, give, read, drop, hold, nod, shake, look, startle, kneel, stand, close or open eyes, turn, smile, clutch, point and shrug | [Movement](app/roblox/cinema/movement.ts) |
| Facial acting | Joy, shock, concern, anger and relief. Blinks, gaze changes, tears, listener reactions and speech cues | [Renderer](app/roblox/cinema/rooftop.js) |
| Props | Letter, phone, gift, star and key. Pickup, drop, transfer and ownership continuity | [Movement](app/roblox/cinema/movement.ts) |
| Camera | Wide, two shot, left, right, flowers and tracking. Auto, push, pull back, orbit and still. Action-dependent framing | [Renderer](app/roblox/cinema/rooftop.js) |
| Dialogue | Left or right speech, silent text, recording, audio uploads, voice audition and generation, saved lines, pace, lip cues and missing voice checks | [Editor](app/page.tsx) |
| Sound | Soundtrack choice, music upload, independent levels, dialogue fitting and centring, mixing and game effects | [Audio](app/roblox/cinema/audio.ts) |
| Captions | Pulse, classic and dialogue-off options, text cards, word timing, status notices, chat overlays and SRT output | [Captions](app/roblox/cinema/captions.ts) |
| Delivery | Portrait 720 × 1280 or 1080 × 1920, MP4 or WebM depending on encoder support, PNG stills, WAV tracks, subtitles and editing ZIP | [Finish](app/roblox/cinema/finish.tsx), [encoding](app/roblox/export.ts) |
| Additional tools | Screenshot grids, thumbnail batches, title library, reference discovery, quick adventures, Sky Rescue, rehearsal, manifests, ZIP downloads, cost estimates and resumable storyboards | [Documented tools](README.md) |

## Upgrade checklist

- [x] 1. Match a description to a scene, lead, prop, set, reaction and pace. Protect quoted lines from keyword matching. Suggest close action spellings.
- [x] 2. Add Farewell, Argument and Celebration alongside Conversation, Handoff, Discovery, Reunion and Mishap.
- [x] 3. Time listener gaze, head tilt and nods to dialogue without random playback state.
- [x] 4. Frame both actors during handoffs, turns, pointing and waving. Leave space for wide jumps.
- [x] 5. Show a four-frame preview with the existing renderer and restore the playhead image.
- [x] 6. Validate generated shots and reject incomplete quotes, extra lines and overlong dialogue.
- [x] 7. Test the direction combinations, timeline edits and selected rendered frames.

## GitHub integration review

| Repository and code | Licence | Integration |
| --- | --- | --- |
| [Leven v4.0.0](https://github.com/sindresorhus/leven/blob/v4.0.0/index.js) | [MIT](https://github.com/sindresorhus/leven/blob/v4.0.0/license) | TypeScript adaptation in [leven.ts](app/roblox/cinema/leven.ts) with original notice. Suggest a verb at edit distance one without changing dialogue. |
| [Three.js MathUtils](https://github.com/mrdoob/three.js/blob/dev/src/math/MathUtils.js) | [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE) | Existing dependency. Clamp and smooth the listener response. |
| [Tween.js easing](https://github.com/tweenjs/tween.js/blob/main/src/Easing.ts) | [MIT](https://github.com/tweenjs/tween.js/blob/main/LICENSE) | Existing dependency. Ease camera travel and nod timing from the playhead. |
| [Zod schemas](https://github.com/colinhacks/zod/blob/main/packages/zod/src/v4/classic/schemas.ts) | [MIT](https://github.com/colinhacks/zod/blob/main/LICENSE) | Existing dependency. Check candidate shots against ROB's film schema before preview or insertion. |

## Verification and boundaries

- Ten focused local tests passed, including 960 combinations of eight patterns, two leads, four locations, five props and three paces. The test harness bundled the modules with esbuild and used a stand-in for the character preset factory.
- Reviewed 32 Chromium WebGL samples and rerendered eight after adjusting framing. These are sampled frames, not an end-to-end recording.
- The local scene matcher covers one action pattern, two cast positions and up to two double-quoted lines. It uses the first named actor as lead and fixed pattern priority when several actions match. Review the proposed shots for ambiguous descriptions. No remote inference or API key is used for this feature.
- Studio limits are 40 shots and 60 seconds per episode. Each shot is 1–8 seconds, with up to 62 characters per line. The scene builder uses the four narrative locations. Game worlds have their own workflow.
- Full Next.js build, production deployment, imported avatar coverage and end-to-end audio/video export remain unverified in this pass.

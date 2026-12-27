# Last Online release checks

Run npm test and npm run build. Check the following brief in New episode with Auto, Kokoro and music enabled. Leave the default cast in place. Run at phone width and again on a physical phone before recommending a paid launch.

```
[School]
Mia whispers, “Did you keep it?” Eli gives Mia a golden star.
[Forest]
Eli replies, “Every single day.” 8 seconds.
```

Download the video and Editing ZIP. Run `python qa/check_cut.py film.webm editing.zip` with NumPy, SciPy, FFmpeg and ffprobe installed. The check is specific to this short fixture. It checks the files locally and does not upload the episode.

## Before selling

- Inspect both sides of the location cut. The star should pass from Eli to Mia and remain with her. Captions should stay clear of faces and the prop.
- Listen with phone speakers and headphones. Verify intelligibility, consistent cast, a believable quiet question and an unhurried reply. An audio correlation check cannot assess acting.
- Reopen the draft after a reload. Replace one take, scrub across the cut, export again and confirm the other take is unchanged.
- Repeat at 1080 × 1920 on the actual target devices with a 45-second episode. Check thermals, memory, sync, storage errors and recovery after cancellation.
- Test several previously unseen briefs with different casts, actions and endings. Review unsupported action captions, duplicate scripts, visual continuity and whether an independent viewer understands the story without explanation.
- Verify commercial rights for all shipped assets, music and voices. Keep private episodes isolated and check backup and restore before accepting customer work.

Log the device, version, failed checks and fixes. Never infer launch readiness from a passing build alone.

## Recovery and dialogue regression checks

1. Create an episode with qa/director.json via ChatGPT import. Cancel while voices are loading. Refresh and verify the incomplete episode can be opened from the library.
2. Render a fresh copy. In Editing files select Download project backup. Keep this unencrypted .rob file private. It contains the episode, prompt, voice takes, song and imported stage assets. The video download and unrelated library items are separate. Built-in pilot takes reference studio resources.
3. In Series choose Restore a project backup. Verify the original remains and the new copy survives refresh. Reopen and verify all three shots and their music and voices. A truncated file should be rejected.
4. Reassign the first line to the other speaker. Export should flag the missing take. Choose the flagged shot and record or generate its new line. Verify no stale lip cues remain.
5. Test a right-only recording and a recording longer than its shot. Expect centred speech and a shot-specific warning respectively. Check both actors initiating an embrace and releasing into a spoken shot.

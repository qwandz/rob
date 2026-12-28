# ROB · Adventure studio

[Studio feature inventory, scene builder guide and GitHub integration review](FEATURES.md)

## Shows and episodes

1. **Create character** accepts a prompt or a saved model. Preview your prompt, then choose **Save character & continue**. Open **Customise look** for wardrobe and face options.
2. **Create theme** accepts a saved theme or a prompt like “a scary mine in a storm”. Expand **Edit cast** or **Change the vibe** for more control. **Save theme & continue** keeps the setup for later.
3. **Add action** accepts a saved action or a prompt like “Rescue a friend and jump the bridge”. **Save & preview story** saves the action and opens rehearsal. Choose **Make video** to export.

Save celebrations close automatically. Click or press Escape to dismiss them. Turn off studio lights or enable reduced motion to stop dashboard animations. Classic intensity skips comic impact graphics in the rendered video.

Give each actor a unique name. The first guest joins the chase and the second joins the breakout.

Set the location, mission and stunt or leave them on **From prompt**. For example, try “Rescue a missing friend in a mine during a storm. Jump the bridge.” Storm, fire and ice trigger different lighting and particles. Cinematic adds camera movement and impact effects. Nightmare adds an ending scare. Classic reduces the extra motion. These are local, keyword-driven scenes with editable scripts.

**Next episode** copies the cast, sound and direction into a separately numbered story. **Save as theme** makes a reusable setup. You can also start from **Themes → Create theme**. Using a template clears the prompt and script for the new episode. Set a show name to filter episodes together. Stories, templates, uploaded music and characters stay in this browser. Clearing site data removes them.

## My stories

In advanced settings, enter a title and an optional hint, then customise the hero, companion and hunter. **Artwork** estimates colours and a head style from a single character on a plain or transparent background. Choose Block, Round, Chibi, Slim or Giant and add a backpack, wings or a tail. Randomise changes the body, head style, accessory and palette locally while keeping the name and script. Undo restores the previous design. Detailed patterns and exact likenesses are not reconstructed. Rotate the preview and adjust the colours and head style before rehearsing. Use **Save character** to keep an independent copy in **Characters**. Older stories with artwork build models when opened. Images up to 10 MB and 24 MP are resized locally to a maximum side of 768 pixels. Uncheck **Auto name** to enter a unique name.

The hint selects from the existing adventure branches using keywords and a deterministic fallback. It does not generate arbitrary new locations. Edit lines before recording. Changing the hint can regenerate dialogue. Name changes preserve custom lines.

**Random music** chooses one of three included tracks. Shuffle changes the choice. Uploading a song switches off random mode. Music under 30 MB is decoded locally and plays from the start for up to 40 seconds. Short tracks end without looping. Set either music or effects to zero to silence that layer. The rehearsal WAV and WebCodecs export share the same mixed samples. The renderer selects H.264/AAC MP4 when supported or VP9/Opus WebM.

Named stories save automatically in **Stories**, including artwork and dialogue edits. Wait for the saved message before closing the tab. **Save to library** also saves on demand. Stories and characters live in this browser’s IndexedDB. Anyone with access to this browser profile can view saved projects. Clearing site storage deletes them. Other browsers and origins have separate libraries. Download the script and finished video separately.

## Thumbnail grid

Open **Thumbnail grid** and upload or paste a screenshot. Adjust the grid, search card numbers, concepts or scanned titles and filter selected, skipped or unnamed cards. Choose **Large view** or click a thumbnail to browse with the arrow keys. **New story** saves that crop as a reference and opens a separate story draft. The batch stays in its original tab.

## Quick adventure

Open **Quick adventure** for the earlier preset editor. Choose a setting, hero, mission and crossing. **Generate story** opens a 40-second adventure with ten timed lines and two jump scares. **Surprise me** changes the selections. The local generator combines three settings, three story arcs and three crossings. Matching selections reuse choreography and music. Dialogue edits change the script and optional captions.

Play the preview to rehearse with the instrumental and effects. Select any timestamp to start from that line. Download **Script (.txt)** before starting another story. This browser saves the latest valid script in local storage. Anyone with access to this browser profile can read it.

Choose **Export video** and **Render video**. The default HD export has music and effects, with no spoken voice or burned-in captions. Record your voice in your editor against the timing guide. Keep ROB open while rendering and download the finished file before leaving.


## Start locally

Use Node 24 and npm. From this checkout in PowerShell run

    npm ci
    Copy-Item .env.example .env.local
    notepad .env.local

Set ROB_OWNER_PASSWORD to a unique random password of at least 16 ASCII characters. Save, then run `npm run dev`. Open http://localhost:3000 and use **owner** and that password. Missing configuration locks the studio. Use HTTPS outside localhost. Close the private browser session to clear cached Basic credentials.

## Batch tools

Open **Batch tools** at /tools for the title library, screenshot batches, snapshots and classic Sky Rescue. Paste, drop or choose a cropped grid up to 10 MB and 24 MP. Verify row and column estimates (1–10 each, fallback 5). Equal cells include gutters. Changing dimensions clears edits. Select cards, add short concepts and export JSON before refreshing. Screenshots and drafts stay in memory until you explicitly save a snapshot. No upload endpoint, paid inference, spending or publishing. Title keywords seed new adventures. A batch uses all 27 setting, mission and crossing combinations before recycling them. Each storyboard ZIP includes a voice-over script and SRT for every card. English OCR can read text. The planner does not interpret image artwork.

## Make clips without a video API

1. Upload a grid or import storyboard JSON. Select cards and create a plan.
2. For classic five-scene courier imports, expand **Write scripts with your chat subscription**. Copy a prompt for up to five concepts into your usual chat app, paste the JSON reply into ROB and review before applying. If concepts are missing, enable grid positions and attach your original cropped grid manually in chat. ROB never uploads the screenshot. This manual workflow needs no third-party key or account connection. You decide what to share. Your chat plan's usage limits apply.
3. Save a snapshot after editing. Open **Render videos**. Start with one 360 × 640 draft at 15 fps. HD uses 720 × 1280 at 30 fps without the draft badge. Both use a local 3D renderer with optional captions and sound. The renderer makes no video API requests.
4. Adventure batches select their own settings automatically. For classic imports choose Courier for scripted camera cues (Run, Wide, Inspect, Jump, Reveal). Flying cap always uses its own five shots. Auto selects Flying cap for hat, cap or snowman in the title or concept. Freeform scene text does not create custom 3D assets.
5. The queue runs one clip at a time. Leave the tab open and the computer awake. Stop cancels the active clip. To resume, reopen the same snapshot or JSON on this device, choose the same quality and preset, then render the remaining clips. Completed videos are unencrypted in this browser profile until removed or evicted. Caption, camera, quality or animation changes may require another render. Old versions use storage until deleted or site data is cleared.
6. Download individual clips or a **Video ZIP** of selected completed clips up to 160 MB per ZIP. Larger batches can be split using checkboxes. Download before deleting local copies. MP4 requires an H.264 WebCodecs encoder, with VP9 WebM as fallback. No AI inference fees apply. Your device does the rendering and normal hosting costs may apply.

## Local tools

- **Scan selected text** runs Tesseract in the browser, one selected cell at a time. Review confidence and use a suggestion or type an original concept. The app downloads its own worker, English data and engine from the same origin. npm run dev and npm run build prepare these assets automatically.
- **Scan titles below images** looks for a horizontal gap toward the bottom of each cell and enlarges the label below it. Use this on cropped Shorts grids with labels. Tiny text and uneven gutters can still produce errors. You can fill empty selected concepts from suggestions with OCR confidence of at least 80%. Always review before use.
- **Save snapshot** creates a named copy in IndexedDB. This includes the screenshot, selection, text and edited scenes. These copies are unencrypted and accessible in the browser profile. Use a private device and delete snapshots you no longer need. Switching domains or clearing site data makes local drafts unavailable.
- **Download ZIP** exports a manifest and one folder per selected card with a storyboard, draft metadata and SRT captions. Timing follows scene boundaries. Review against real dialogue before posting. ZIP files exclude the screenshot and contain no rendered media.

## Verification and rollout

Run npm test, npm run build, then npm run lint (TypeScript). npm run format formats app and tests. CI uses the same Node version. For a private Vercel preview use the Next.js preset, set the owner secret separately in each environment and enable deployment protection. No deployment is required.

The initial SQL migration is for a future empty PostgreSQL database and is not run by the app. Durable storage, database integration, production access controls, AI planning and rendering remain open. Keep live generation disabled pending approval.

## 3D timing preview

Open a storyboard and choose **Render 3D draft**. The browser builds a 30-second vertical clip locally, with five fixed camera moves, a block courier and captions from the current dialogue fields. Use this to review pacing. The courier reads exact camera cues. Freeform prop, action and sound instructions are ignored. It is not a finished Short.

This preview needs WebGL 2 and a WebCodecs encoder (HTTPS or localhost). It targets H.264 MP4 and falls back to VP9 WebM. Drafts are 360 × 640 at 15 fps. Keep the tab open during encoding. Download before closing the dialog. Snapshots and ZIPs exclude rendered movies.

## Estimate video costs

From Review storyboards, expand Optional paid video estimate. The owner-only API checks the public Vercel AI Gateway catalog when requested. It filters advertised reference-to-video operations, six-second duration and 9:16 ratios. These independent fields cannot guarantee a combination works together. Only simple, unique resolution-specific rates are used. Compare the first attempt to three attempts per shot. Figures exclude all other charges and do not authorize any spend. No API key, prompt, screenshot or user credentials are sent to the catalog.

After building, run `node tests/check-access.mjs` to exercise anonymous and owner requests against an isolated production server on port 3169.

## Resume a storyboard export

Choose **Import JSON** and open an exported ROB storyboard file or an extracted manifest.json up to 2 MB. This restores the selected plans and titles without a screenshot. Save a snapshot, edit scripts, render the courier timing test or export another ZIP. Only five-scene, zero-spend mock-v1 drafts are accepted. Importing never runs a job.

### Flying cap preset

Choose **Render flying cap** for the snowy route. The fixed five-shot sequence follows a runaway cap past mailboxes, reveals a tag, climbs a spiral stair and delivers the cap to a snowman. Use dialogue that fits these beats. All presets use the selected card’s dialogue for captions. Sound cues follow the preset timeline.

## Character & title library

Open **Character & title library** to browse eight original block characters and 24 editable scripts. Select visible titles or build a shortlist across filters, then start a batch. Each script includes five scenes. Change the character in a storyboard to update the action descriptions, chat prompt and local 3D model. Dialogue remains editable. The flying cap replaces top-mounted accessories during the winter sequence.

The YouTube tab is a curated set of public search results collected on December 23, 2026. Titles and creator names link to the original listings. Hooks and casting suggestions are editorial interpretations, not a ranking or confirmation of playback or Shorts status. Source media is never downloaded. Follow a suggested character to explore original scripts.

Use **Add a YouTube reference** to enter a watch, Shorts or youtu.be URL along with the channel, title and your story idea. Personal entries and favorites stay in the current browser profile. **Export library** saves a JSON reference catalog including these entries. For a file you can reopen as a ROB batch, select the desired scripts, start the batch and use **Export JSON**.

## Discover more YouTube references

Open **Character & title library → YouTube references → Discover & import**. Use **Search YouTube** to open results in another tab, or **Copy research prompt** for a chat with web search. Paste links, a JSON array from the prompt, or the contents of an exported ROB library. The import restores reference rows only.

**Review entries** skips known video IDs, invalid URLs and repeated links. One import accepts up to 100 new rows. For the first 20 missing a title or channel, ROB sends the video ID to its owner-only route, which requests public YouTube oEmbed metadata. No API key, source video or thumbnail is required. Missing fields can be completed manually. Review the title-based suggestions and skip unwanted entries before saving. Personal entries stay in the local browser profile.

Select up to 50 references and click **Draft from hooks**. ROB uses the editable premise and cast assignment to build local five-scene templates. Source titles, links and channel names stay out of the storyboard. Refine the drafts using the script editor or chat handoff. Discovery runs on demand. This is not a continuous crawler or popularity ranking.

## Sky Rescue and voice-over

Choose **Load Sky Rescue** for a rooftop chase, battery handoff and dive rescue. Auto recognises the five camera cues Escape, Vault, Choice, Fall and Rescue in sequence. Keep those cues when editing dialogue or select Sky Rescue explicitly in **Render videos**.

Open **Rehearse voice-over** on the storyboard and select a line to hear the auto mix from its six-second cue. For a clean edit, choose HD, clear **Burn in captions** and add your narration in your editor. The storyboard ZIP contains an SRT timing guide.

The default mixes pair original instrumental music with preset effects. Courier and Rescue share a score. Flying cap has its own score. Music only and Silent are available in the batch renderer. Audio is bundled locally as AAC and Opus, with no microphone use or generation service at render time. Custom shot orders can put effects out of sync.

### Optional AI director

Character, theme and action steps have an optional AI director. Copy the brief into a chat service of your choice, then paste its JSON reply into ROB. The app validates fields before applying them. Only the selected take is saved with the episode. Keep the original JSON if you want to try the other takes later.

For one-click generation, set ROB_GEMINI_KEY as a private server variable on the owner-protected app and restart or redeploy. Use a dedicated Google AI Studio project without billing for free-tier use where available. A billed project may charge for requests. Never paste a key into a prompt, reply, source file or client variable. Remove the variable and redeploy to disable direct access.

Ask Gemini once sends a text brief to Gemini 3.1 Flash-Lite. Actions include theme text, mode and cast names. No artwork or rendered media is uploaded. The route limits input and output per call, with no automatic retries. There is no aggregate spending cap. Normal creation, rendering and replay make no model calls. The model directs supported movements and settings only. Review output before publishing.

For ChatGPT Plus, use Copy ChatGPT brief in the AI director and paste it into a regular text chat. Choose Instant if offered. Copy the reply back and apply it. The website cannot choose a ChatGPT model or access a subscription. The latest 12 successfully applied briefs and replies are stored locally in this browser. Reuse last reply restores a matching result without contacting a model. Clear reply history removes that cache while preserving saved projects.

# Folio
[Experimental self-hosted video generation](engine/README.md) lives at /generate. The rest of this guide describes the browser drawing studio.


Install with npm ci on Node 24. Run npm run dev, npm test, npm run lint and npm run build. Open over HTTPS or localhost.

A story becomes a validated drawing and shot list. Use the brief with a chat subscription and paste the JSON back, paste a saved plan directly, or supply a Gemini API key for direct planning. Only direct planning sends the brief to Google and it may incur charges. Artwork quality and factual accuracy require review. Sample is an original cartoon interpretation of the 1932 Emu War, with fictional visual jokes.

The renderer uses Canvas, projected ground coordinates, flat vector actors and four procedural environments. No generated JavaScript runs. No Blender or paid video endpoint. See app/plan.mjs for the drawing contract. Background reading includes the 2.5D workflow by treyscalez and Histórias em Código by paullabs. No third-party engine or artwork copied.

Check the cue stills, adjust staging, watch the preview, then export. Attach voice and a licensed soundtrack under shot adjustments. Narration timing is estimated from signal energy. Supply word starts for precise sync. No speech synthesis. The browser caches JPEG frames by scene in IndexedDB. Restart export to reuse completed frames and re-encode. Clear frames to release disk space. Save the story JSON before starting a new film. Audio must be reattached after a reload.

Requires WebCodecs AVC encoding for MP4, adequate RAM and free browser storage. Keep the tab active. AAC fallback uses @mediabunny/aac-encoder. Test the draft before committing to a long render.

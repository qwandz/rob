import {
  BufferSource,
  Input,
  ALL_FORMATS,
  EncodedPacketSink,
  EncodedAudioPacketSource,
} from "mediabunny";
import type { Recording } from "./episode";
// Remux the pre-mixed recording. No browser audio encoder or microphone required.
export async function soundtrack(
  mp4: boolean,
  mix: Recording,
  signal: AbortSignal,
) {
  const response = await fetch("/audio/" + mix + (mp4 ? ".m4a" : ".webm"), {
    signal,
  });
  if (!response.ok) throw Error("Soundtrack unavailable");
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BufferSource(await response.arrayBuffer()),
  });
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw Error("Missing audio track");
  const config = await track.getDecoderConfig();
  if (!config) throw Error("Missing audio configuration");
  const source = new EncodedAudioPacketSource(mp4 ? "aac" : "opus");
  const sink = new EncodedPacketSink(track);
  const it = sink.packets();
  let next = await it.next();
  return {
    source,
    async advance(until: number) {
      while (!next.done && next.value.timestamp < until) {
        signal.throwIfAborted();
        const packet = next.value;
        if (packet.timestamp >= 0)
          await source.add(
            packet.clone({
              duration: Math.min(
                packet.duration,
                (mix === "night" || mix === "dread" ? 40 : 30) -
                  packet.timestamp,
              ),
            }),
            { decoderConfig: config },
          );
        next = await it.next();
      }
    },
    close() {
      input.dispose();
    },
  };
}

// Feed short sections alongside video so muxer backpressure stays bounded.
import { AudioBufferSource } from "mediabunny";
export function editedTrack(
  mp4: boolean,
  buffer: AudioBuffer,
  signal: AbortSignal,
) {
  const source = new AudioBufferSource({
    codec: mp4 ? "aac" : "opus",
    bitrate: 128000,
  });
  let offset = 0;
  return {
    source,
    async advance(until: number) {
      while (offset < buffer.length && offset < until * buffer.sampleRate) {
        signal.throwIfAborted();
        const length = Math.min(12000, buffer.length - offset);
        const chunk = new AudioBuffer({
          length,
          numberOfChannels: 2,
          sampleRate: buffer.sampleRate,
        });
        for (let c = 0; c < 2; c++)
          chunk
            .getChannelData(c)
            .set(buffer.getChannelData(c).subarray(offset, offset + length));
        await source.add(chunk);
        offset += length;
      }
    },
    close() {},
  };
}

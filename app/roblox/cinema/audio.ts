import { jumpClock } from "./stunts";
import { classify } from "./mouth";
import { wave } from "../../mixer";
import { rooftop, total, type Film } from "./script";
let clips: Promise<AudioBuffer> | undefined;
// A fixed gain for each complete line. Ignore the silent windows when
// measuring speech so long dramatic pauses don't make the next words louder.
export function measuredLevel(
  data: Float32Array,
  start: number,
  end: number,
  hz: number,
  speech: boolean,
) {
  const block = Math.max(1, Math.round(0.02 * hz));
  const energies: number[] = [];
  let sum = 0,
    n = 0;
  for (let i = start; i < end; i += block) {
    let energy = 0;
    const stop = Math.min(i + block, end);
    for (let j = i; j < stop; j++) energy += data[j] * data[j];
    sum += energy;
    n += stop - i;
    energies.push(energy / (stop - i));
  }
  const average = sum / Math.max(n, 1);
  if (!speech || !average) return Math.sqrt(average);
  const active = energies.filter((e) => e >= average * 0.1);
  return Math.sqrt(
    active.reduce((a, b) => a + b, 0) / Math.max(active.length, 1),
  );
}
// Phone recordings can be one-sided or have polarity-inverted microphones.
// Centre the dialogue before metering, lip analysis and playback, taking only
// the louder channel if summing would cancel the performance.
export function centerDialogue(planes: Float32Array[]) {
  const mono = new Float32Array(planes[0].length);
  let strongest = planes[0],
    maxEnergy = 0;
  for (const channel of planes) {
    let energy = 0;
    for (let i = 0; i < mono.length; i++) {
      mono[i] += channel[i] / planes.length;
      energy += channel[i] * channel[i];
    }
    if (energy > maxEnergy) {
      maxEnergy = energy;
      strongest = channel;
    }
  }
  let mixEnergy = 0;
  for (const sample of mono) mixEnergy += sample * sample;
  if (mixEnergy < maxEnergy * 0.26) mono.set(strongest);
  return mono;
}

// Trim only excess quiet padding. An edit shortening a recorded line must
// never quietly cut off a word or shift existing word/viseme timestamps.
export function fitDialogue(
  data: Float32Array,
  hz: number,
  seconds: number,
  shotNumber: number,
  canShift: boolean,
) {
  const frames = Math.round(seconds * hz);
  let peak = 0,
    min = Infinity,
    max = -Infinity;
  for (const sample of data) {
    min = Math.min(sample, min);
    max = Math.max(sample, max);
    peak = Math.max(peak, Math.abs(sample));
  }
  if (!(max - min > 0.0002) || !Number.isFinite(peak))
    throw Error(
      "Shot " +
        shotNumber +
        " has silent audio. Replace or regenerate the voice.",
    );
  if (data.length <= frames) return data;
  const gate = Math.max(0.0001, peak * 0.002);
  let end = data.length;
  while (end && Math.abs(data[end - 1]) < gate) end--;
  if (end <= frames) return data.subarray(0, frames);
  let first = 0;
  if (canShift) while (first < end && Math.abs(data[first]) < gate) first++;
  const earliest = Math.max(0, first - Math.round(hz * 0.025));
  const padded = Math.min(data.length, end + Math.round(hz * 0.045));
  const needed = Math.max(0, padded - frames);
  if (needed <= earliest) return data.subarray(needed, needed + frames);
  // For a tight untimed take, spend optional room tone before rejecting
  // the edit. Keep both 4 ms mixer fades outside detected speech.
  const fade = Math.ceil(hz * 0.004);
  const latestStart = first - fade;
  const requiredStart = end + fade - frames;
  if (canShift && requiredStart <= latestStart && end + fade <= data.length) {
    const shift = Math.max(requiredStart, earliest);
    return data.subarray(shift, shift + frames);
  }
  const duration = Math.ceil(((padded - earliest) * 100) / hz) / 100;
  throw Error(
    "Shot " +
      shotNumber +
      " would cut off speech. " +
      (duration <= 8
        ? "Extend it to " + duration + " seconds or shorten the take."
        : "Split or shorten this recording."),
  );
}

// Stay linear up to -2.5 dBFS; round off only exceptional peaks.
export function ceiling(sample: number) {
  const magnitude = Math.abs(sample);
  return magnitude <= 0.75
    ? sample
    : Math.sign(sample) * (0.75 + 0.22 * Math.tanh((magnitude - 0.75) / 0.22));
}
export async function mix(f: Film, music?: Blob, level = 18) {
  const ctx = new OfflineAudioContext(
    2,
    Math.round(total(f.shots) * 48000),
    48000,
  );
  const lips = Object.assign(new Float32Array(Math.ceil(total(f.shots) * 30)), {
    shapes: [] as string[],
  });
  const decode = async (file: Blob) =>
    ctx.decodeAudioData(await file.arrayBuffer());
  function play(
    buffer: AudioBuffer,
    start: number,
    offset: number,
    length: number,
    volume: number,
    shotNumber?: number,
  ) {
    const musicBed = shotNumber === undefined;
    const src = ctx.createBufferSource(),
      gain = ctx.createGain();
    src.buffer = buffer;
    // One constant gain per take or score. Dialogue never changes the music level.
    const plane = buffer.getChannelData(0);
    const end = Math.min(
      plane.length,
      Math.floor((offset + length) * buffer.sampleRate),
    );
    const rms = Math.max(
      ...Array.from({ length: buffer.numberOfChannels }, (_, channel) =>
        measuredLevel(
          buffer.getChannelData(channel),
          Math.floor(offset * buffer.sampleRate),
          end,
          buffer.sampleRate,
          !musicBed,
        ),
      ),
    );
    if (!musicBed && volume > 0 && !(rms > 0.0001))
      throw Error(
        "Shot " +
          shotNumber +
          " is too quiet. Replace or regenerate the voice.",
      );
    const target =
      (volume / 100) *
      Math.min(
        musicBed ? 4 : 18,
        (musicBed ? 0.078 : 0.176) / Math.max(0.001, rms),
      );
    src.loop = musicBed;
    const edge = Math.min(length * 0.2, musicBed ? 0.045 : 0.004);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(target, start + edge);
    // End the score gently without pumping under speech.
    const fadeOut = musicBed ? Math.min(0.65, length * 0.23) : edge;
    gain.gain.setValueAtTime(target, start + length - fadeOut);
    gain.gain.linearRampToValueAtTime(0, start + length);
    if (musicBed) src.connect(gain);
    else {
      // Remove rumble from recorded dialogue without filtering the score.
      const rumble = ctx.createBiquadFilter();
      rumble.type = "highpass";
      rumble.frequency.value = 68;
      rumble.Q.value = -3;
      src.connect(rumble).connect(gain);
    }
    gain.connect(ctx.destination);
    src.start(start, offset, length);
    return target;
  }
  let start = 0;
  for (const [index, shot] of f.shots.entries()) {
    if (shot.voice || shot.sample !== undefined) {
      const offset = shot.voice ? 0 : (shot.sample ?? 0);
      const buffer = shot.voice
        ? await decode(shot.voice).catch(() => {
            throw Error(
              "Shot " +
                (index + 1) +
                " could not be decoded. Replace the recording with a WAV or MP3 file.",
            );
          })
        : await (clips ??= fetch("/rooftop-voices.txt")
            .then((r) => r.text())
            .then((s) =>
              ctx.decodeAudioData(
                Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer,
              ),
            )
            .catch((e) => {
              clips = undefined;
              throw e;
            }));
      const hz = buffer.sampleRate;
      const first = Math.round(offset * hz);
      const span = shot.voice
        ? buffer.length
        : Math.round(
            (rooftop().shots.find((s) => s.sample === offset)?.seconds ?? 0) *
              hz,
          );
      const mono = centerDialogue(
        Array.from({ length: buffer.numberOfChannels }, (_, channel) =>
          buffer.getChannelData(channel).subarray(first, first + span),
        ),
      );
      const data =
        f.volume > 0
          ? fitDialogue(
              mono,
              hz,
              shot.seconds,
              index + 1,
              !shot.cues?.length && !shot.wordTimes?.length,
            )
          : mono.subarray(0, Math.round(shot.seconds * hz));
      if (!data.length) {
        start += shot.seconds;
        continue;
      }
      const centered = ctx.createBuffer(1, data.length, hz);
      centered.getChannelData(0).set(data);
      const length = centered.duration;
      const gain = play(centered, start, 0, length, f.volume, index + 1);
      const cues = shot.cues?.length
        ? shot.cues
        : await classify(data).catch(() => []);
      let point = -1;
      for (let i = 0; i < length * 30; i++) {
        while (point + 1 < cues.length && cues[point + 1].at <= i / 30) point++;
        if (point >= 0 && i / 30 - cues[point].at < 0.22)
          lips.shapes[Math.floor(start * 30) + i] = cues[point].shape;
        let peak = 0;
        for (let j = 0; j < 1600; j += 8)
          peak = Math.max(peak, Math.abs(data[1600 * i + j] || 0));
        lips[Math.floor(start * 30) + i] = Math.min(
          1,
          peak * 2 * Math.min(6, Math.max(1, gain)),
        );
      }
    }
    start += shot.seconds;
  }
  if (music) play(await decode(music), 0, 0, start, level);
  const out = await ctx.startRendering();
  gameEffects(out, f);
  for (let i = 0; i < 2; i++) {
    const a = out.getChannelData(i);
    for (let j = 0; j < a.length; j++) a[j] = ceiling(a[j]);
  }
  return { lips, file: wave(out) };
}


// Render directly into the stereo mix, after voice analysis and before the
// peak ceiling. Seeds depend on the cut, so repeated exports sound identical.
export function gameEffects(buffer: AudioBuffer, film: Film) {
  if (!(film.volume > 0)) return;
  const hz = buffer.sampleRate;
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  let elapsed = 0;
  for (const [index, shot] of film.shots.entries()) {
    const start = elapsed;
    elapsed += shot.seconds;
    const { world, roundStep: step, blocking } = shot;
    if (!shot.ink && !world && (!blocking || shot.mood === "Title")) continue;
    const level = Math.min(1, film.volume / 100) * (shot.speaker === "Text" ? 1 : .68);
    let seed = 31279 + index * 1543 + (world ?? "scene").charCodeAt(0);
    const side = blocking?.actor === 0 ? -.32 : blocking?.actor === 1 ? .32 : 0;

    // Blend a sliding resonant impact with filtered air. Fast attacks give
    // hard surfaces a click, slower attacks create a moving rush of air.
    function burst(p: number, seconds: number, hz0: number, hz1: number,
      grit: number, gain: number, pan = side, endPan = pan, soft = false) {
      const offset = Math.round((start + p * shot.seconds) * hz);
      const n = Math.min(Math.round(seconds * hz), left.length - offset);
      let phase = 0, low = 0;
      for (let i = 0; i < n; ++i) {
        const t = i / n;
        const env = soft ? Math.sin(Math.PI * t) ** 2 :
          Math.min(1, i / (.002 * hz)) * (1 - t) ** 4;
        const freq = hz0 + (hz1 - hz0) * (soft ? t : 1 - (1 - t) ** 4);
        phase += 2 * Math.PI * freq / hz;
        seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
        const noise = seed / 2147483648 - 1;
        low += (noise - low) * Math.min(.85, .09 + freq / 2200);
        const sample = gain * level * env *
          ((1 - grit) * Math.sin(phase) + grit * (1.65 * low + .18 * noise));
        const position = pan + (endPan - pan) * t;
        left[offset + i] += sample * (1 - .65 * position);
        right[offset + i] += sample * (1 + .65 * position);
      }
    }
    if (shot.ink) {
      const beat=shot.ink;
      const slam=(p:number)=>{
        burst(p,.62,182,39,.17,.48);
        burst(p,.27,1900,77,.98,.22);
        burst(p+.035,.38,340,51,.95,.16,-.7,.7,true);
      };
      if(beat==="free"&&shot.tracks){
        const tracks=shot.tracks;
        if(tracks.link&&tracks.solo==="Both"){
          burst(0,shot.seconds,83,195,.46,.115,-.6,.6,true);
          for(let i=0;i<shot.seconds*13;i++)burst(i/13/shot.seconds,.084,1380,123,.88,.08);
        }
        for(const name of ["Lead","Companion"] as const){
          if(tracks.solo!=="Both"&&tracks.solo!==name)continue;
          const keys=tracks[name];
          keys.forEach((key,i)=>{
            const p=key.at/100;
            if(key.pose==="run")for(let n=p;n<(keys[i+1]?.at??100)/100;n+=.25/shot.seconds)
              burst(n,.13,290,72,.45,.13);
            if(key.pose==="jump"||key.pose==="strike")burst(p,.28,120,810,.92,.18,-.5,.5,true);
            if(key.pose==="hit"||key.pose==="brace"&&keys[i-1]?.pose==="jump")slam(p);
          });
        }
      }
      if(beat==="sprint"||beat==="dash")burst(.39,shot.seconds*.21,145,1250,.96,.24,-.8,.8,true);
      if(beat==="vault")burst(.25,.62,950,92,.83,.21,.8,-.8,true);
      if(beat==="press")slam(.57);
      if(beat==="release"){
        burst(0,.91,180,810,.87,.17,.44,.44,true);
        burst(.92,.18,340,90,.53,.17);
      }
      if(beat==="family")for(let i=0;i<4;i++)
        burst((1.24+.33*i)/shot.seconds,.15,580+i*115,255,.29,.12,-.3,.1);
      if (["follow","dash","hunt","sprint","pursuit","ride","retreat"].includes(beat) || (beat==="finish"&&!shot.amber)){
        const heavy=beat!=="sprint"&&beat!=="dash";
        for(let i=0;i<shot.seconds*4;i++){
          const p=i/4/shot.seconds;
          if(heavy && shot.mount==="Ray"){
            if(i%2===0) burst(p,.46,110,610,.93,.14,-.55,.55,true);
            continue;
          }
          if(heavy && shot.mount==="Walker") burst(p,.115,1700,465,.21,.094);
          burst(p,.19,heavy?159:340,heavy?42:85,.32,heavy?.32:.14,i%2?.3:-.3);
          burst(p,.12,1800,230,.95,.12);
        }
        burst(0,shot.seconds,440,110,.99,.088,-.7,.7,true);
      }
      if(beat==="hunt"||beat==="turn") slam(0);
      if(beat==="vault"||beat==="pounce"||beat==="counter"){
        burst(.01,shot.seconds*.45,150,1550,.97,.23,-.9,.9,true);
        slam(beat==="vault"?.88:beat==="counter"?.46:.74);
      }
      if(beat==="pounce"||beat==="hunt"){
        for(let j=0;j<6;j++)burst(.025,.89,145+j*17,42+j*8,.54,.083,-.6,.4,true);
      }
      continue;
    }
    const action = blocking?.action;
    if (!world) {
      if (shot.visitor === "dragon") {
        for (let flap = .17; flap < shot.seconds; flap += 2 * Math.PI / 8.5)
          burst(flap / shot.seconds,.34,170,48,.91,.088,-.36,.36,true);
        burst(.04,.63,102,42,.65,.107);
      } else if (shot.visitor === "ghost") {
        burst(.05,.7 * shot.seconds,480,115,.76,.058,-.6,.6,true);
      }
      // Tie foley to the prop and movement curves, including quiet reaction shots.
      if (action === "drop" && blocking?.prop) {
        const hit = .19 + .58 / shot.seconds;
        const hard = blocking.prop === "key" || blocking.prop === "phone";
        burst(hit,.15,hard ? 1350 : 260,95,.64,.114);
        burst(hit + .12 / shot.seconds,.075,hard ? 970 : 180,85,.8,.055);
      }
      if (action === "give" || action === "find")
        burst(.32,.28,310,115,.99,.053,side,action==="give" ? -side : side,true);
      if (action === "run" || action === "leave" || action === "arrive") {
        const span = action === "leave" ? 1 : Math.min(1,(action==="run"?2.5:3.3)/shot.seconds);
        for (let k=0;k<6;k++) burst((.12+.12*k)*span,.105,175,65,.56,.082,side);
      }
      if (shot.chat === "received" || / is online[.!]?$/i.test(shot.line))
        burst(.015,.16,1230,790,.13,.086);
      if (shot.chat === "typing")
        for (const p of [.12,.17,.3,.57,.65]) burst(p,.045,1040,270,.81,.042);
      if (action !== "jump") continue;
    }
    if(shot.storyCut){
      burst(0,shot.seconds,100,125,1,.024,-.35,.35,true);
      if(shot.line) burst(.025,.16,850,240,.37,.075);
      if(action==="stand" || action==="kneel" || action==="hug")
        burst(.09,.48,180,70,.96,.11,side,0,true);
      if(world==="pet" && step!==undefined && step<3){
        burst(.25,.18,190,75,.23,.15);
        burst(.4,.13,145,82,.43,.105);
      }
      if(world==="pet" && step===3){
        for(const d of [-1,1]) burst(.6+.09*d,.21,550,1540,.12,.12,d*.45,d*.7,true);
      }
    }
    if (action === "jump" && step !== undefined && step < 5 &&
        (world === "tower" || world === "gems" || world === "lava")) {
      for (const actor of [0,1]) {
        const clock = jumpClock(world,step,actor);
        const pan = actor ? .55 : -.55;
        burst(clock.launch,.23,260,790,.78,.073,pan,pan*.5,true);
        burst(clock.land,.2,205,54,.38,.155,pan);
      }
      if (world !== "gems" && (step === 1 || step === 3))
        burst(.14,.29,110,680,.81,.13,-.45,.45,true);
      if (world !== "gems" && step === 2)
        burst(.22,.46,270,940,.91,.12,-.38,.38,true);
    } else if (action === "jump") {
      burst(.12,.28,260,790,.78,.112,side,-side,true);
      burst(.8,.23,222,54,.26,.25);
      burst(.81,.105,1650,320,.96,.13);
    } else if (action === "give" || action === "find") {
      burst(action === "give" ? .55 : .33,.14,1700,580,.4,.128);
    } else if (action === "run") {
      for(let j=0;j<6;j++) burst(.08+j*.15,.11,215,73,.47,.148,j%2 ? .2 : -.2);
    }
    if (step === undefined) continue;
    switch(world) {
      case "gems":
        if(step<5){
          for(const pan of step===4?[-.72,.72]:[step%2?.62:-.62]){
            burst(.72,.18,1940,590,.22,.17,pan);
            burst(.74,.24,3100,1500,.58,.08,pan,0,true);
          }
        }else burst(.12,.42,740,86,.85,.12,0,0,true);
        break;
      case "lava":
        if(step<5){
          burst(.18,.47,180,38,.63,.22,-.46,.4);
          burst(.23,shot.seconds*.5,310,1080,.99,.13,.45,-.38,true);
          for(let j=0;j<5;j++)burst(.29+j*.063,.11,1100-j*120,220,.81,.083,j%2?.63:-.63);
        }
        if(step===4)burst(.79,.32,106,32,.34,.3);
        break;
      case "tower":
        if (step === 4) burst(.6,.38,140,610,.62,.14,0,0,true);
        break;
      case "town":
      case "island":
        if (step === (world === "town" ? 2 : 1) || step === 4) {
          const direction = step === 4 && world === "town" ? 1 : -1;
          const vehicle = world === "town";
          burst(vehicle ? .18 : .28,shot.seconds*(vehicle ? .58 : .4),
            vehicle ? 202 : 870,vehicle ? 83 : 235,.7,.2,direction,-direction,true);
        }
        break;
      case "camp":
        for (let j=0;j<4;j++) burst(.09+j*.22,.08,1100+j*330,215,.96,step===2 ? .025 : .086,j%2 ? .3 : -.3);
        if(step===3) burst(.02,.72,245,910,.98,.18,0,0,true);
        break;
      case "garden":
        if(step===2 || step===3) for(let j=0;j<4;j++)
          burst(.04+j*.22,.19,250+j*42,1150,.21,.13,j%2 ? .4 : -.4);
        break;
      case "pet":
        if(step===2) for(let j=0;j<3;j++) burst(.54+j*.16,.11,2200,267,.94,.2);
        if(step===3) for(const d of [-1,1]) burst(.02+d*.02,.33,384,1530+d*240,.2,.18,0,d*.65,true);
        break;
      case "hotel":
      case "mystery":
        if(step===4) {
          burst(0,.86,94,208,.69,.165,0,0,true);
          burst(.53,.27,215,57,.48,.25);
        }
        break;
      case "dock":
        if(step===2 || step===3) burst(.03,.64,525,1850,.99,.145,-.35,.35,true);
        break;
      case "runway":
        if(step<5) burst(.6,.12,2450,710,.91,.18,step%2 ? .47 : -.47);
        break;
      case "factory":
        for(let j=0;j<=step;j++) burst((j+.2)/(step+1),.115,380,92,.52,.13,j%2 ? .35 : -.35);
        break;
      case "arena":
        burst(.01,.2,835,111,.34,.19,step%2?-.58:.58);
        burst(.15,shot.seconds*.7,290,540,.8,.104,step%2?-.7:.7,step%2 ? .7 : -.7,true);
        break;
    }
    if(step===5) burst(.06,.44,540,1560,.31,.116,0,0,true);
  }
}


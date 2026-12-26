export const moods = [
  "Alarm",
  "Worried",
  "Determined",
  "Joy",
  "Heartbroken",
  "Shy",
] as const;
export type Beat = {
  speaker: number;
  mood: (typeof moods)[number];
  voice?: File;
  sample?: number;
};
export function beats(duo: boolean): Beat[] {
  return [0, 1, 2, 3].map((i) => ({
    speaker: duo ? i % 2 : 0,
    mood: moods[i],
  }));
}
export function story(action: number, duo: boolean, item: string) {
  return [
    [
      "The crown picks the winner.",
      "It's watching me.",
      "Don't look down.",
      "Okay. It picked me.",
    ],
    [
      "Don't touch the red tile.",
      "Which one?",
      "The one under your feet!",
      "Too late.",
    ],
    [
      "That last jump is impossible.",
      "Unless that’s a spring…",
      "Please be a spring.",
      "Can we go again?",
    ],
    duo
      ? [
          "Who's deleting the bridge?!",
          "Don't stop. Trust me.",
          "There's nowhere left to go!",
          "I never said we'd walk.",
        ]
      : [
          "Who's deleting the bridge?!",
          "I'm running out of road!",
          "Okay. One last jump.",
          "Wait… I can fly?!",
        ],
    [
      "I've seen this gate before.",
      "Same sky. Same road.",
      "What if I stop running?",
      "Oh. It's waiting for me.",
    ],
    [
      "Someone hid a message.",
      item + " in every box.",
      "One box left…",
      "It says, ‘Welcome home.’",
    ],
  ][action];
}
export function acting(
  t: number,
  parts: Beat[],
  lips: Float32Array | undefined,
  solo: boolean,
) {
  const i = Math.min(3, Math.floor(t / 3)),
    beat = parts[i],
    age = t - 3 * i;
  return {
    speaker: solo ? 0 : beat.speaker,
    mood: beat.mood,
    open: lips?.[Math.floor(t * 30)] ?? 0,
    age,
    close: age < 0.85,
  };
}

// Each six-metre deck section has a fixed world coordinate even as
// the renderer recycles meshes. No simulation state is needed on seek.
export function deckPose(world: number, time: number) {
  const broken = world >= 282 && world <= 348;
  const fall = broken ? Math.max(0, time - 24 - (world - 282) / 19) : 0;
  return {
    y: -6 * fall * fall,
    roll: Math.sin(world) * fall,
    pitch: fall * 0.7,
  };
}

export function bridgeScript(hero: string, rival: string) {
  return [
    [
      "Cold open",
      hero,
      "Who stole the BRIDGE?!",
      "Flash forward over the shattered crossing, then cut to the grid.",
    ],
    [
      "The bet",
      rival,
      "Winner gets the wish. Loser walks.",
      "The rival pulls ahead under the neon towers.",
    ],
    [
      "Roadblock",
      hero,
      "Do cones count as pedestrians?",
      "The trailing car clears the cones.",
    ],
    [
      "Star catch",
      hero,
      "Got it! I wish for…",
      "The star settles above the car.",
    ],
    ["Sky flip", rival, "A driving lesson?", "The hero rolls off the ramp."],
    [
      "Breakdown",
      rival,
      "Go on. I can walk.",
      "The rival swerves in a cloud of smoke.",
    ],
    [
      "The choice",
      hero,
      "Across THAT? I wish for two wingsuits!",
      "The road falls away. The star splits between the drivers.",
    ],
    [
      "Wings",
      rival,
      "You could’ve won.",
      "Both cars soar over the missing span.",
    ],
    [
      "Photo finish",
      hero,
      "Yeah. But you'd walk forever.",
      "They land together at the flag.",
    ],
    [
      "The loophole",
      rival,
      "Tie. Guess the cars walk.",
      "Both drivers bob their cars in alternating steps.",
    ],
  ];
}

type Beat = [string, string, string, string];
export function story(
  index: number,
  setting: string,
  prop: string,
  concept: string,
): Beat[] {
  const key = concept.toLowerCase();
  const theme = [
    /escape|trap|run|chase|prison/,
    /sleep|night|ghost|haunt/,
    /friend|family|team|rescue/,
    /race|obby|tower|jump|speed/,
    /food|eat|cook|pizza/,
  ].findIndex((re) => re.test(key));
  const arc = theme < 0 ? (index + Math.floor(index / 5)) % 5 : theme;
  const hint = concept === "Card " + (index + 1) ? setting : concept;
  const intro = "At " + setting + ", Pip carries " + prop + ". ";
  const route = ((index * 7 + Math.floor(index / 5) * 3) % 101) + 1;
  const clue = "The parcel shows a symbol for " + hint + ". ";
  const scripts: Beat[][] = [
    [
      [
        "Dolly in",
        intro + "An exit slams shut behind Pip.",
        "Did the exit just lock itself?",
        "Metal slam",
      ],
      [
        "Wide",
        "A bright trail runs straight into a wall.",
        "Route " + route + " goes nowhere!",
        "Alarm chirp",
      ],
      [
        "Insert",
        clue + "The arrow points at Pip’s shadow.",
        "Wait. The arrow moves when I do.",
        "Tick",
      ],
      [
        "Low angle",
        "Pip jumps until the shadow touches the wall switch.",
        "Catch this!",
        "Spring",
      ],
      [
        "Reverse",
        "The wall slides open. A tiny door runs past Pip.",
        "The DOOR was trying to escape!",
        "Latch click",
      ],
    ],
    [
      [
        "Push in",
        intro + "An alarm rings inside the parcel.",
        "Who shipped me an alarm clock?",
        "Rattle",
      ],
      [
        "Wide",
        "Every window goes dark as Pip walks by.",
        "Hey, where did everyone go?",
        "Switch clicks",
      ],
      [
        "Macro",
        clue + "The label reads tomorrow, minute " + route + ".",
        "This hasn’t happened yet.",
        "Tick",
      ],
      [
        "Tracking",
        "Pip races back through the last pool of light.",
        "I have to wake myself up!",
        "Footsteps",
      ],
      [
        "Overhead",
        "A sleeping Pip hits snooze. The parcel reappears.",
        "Five more minutes.",
        "Rattle",
      ],
    ],
    [
      [
        "Handheld",
        intro + "A knock comes from under the road.",
        "Someone’s under my feet!",
        "Knock",
      ],
      [
        "Top down",
        "A second shadow taps out a rhythm on tile " + route + ".",
        "Knock twice if you need help.",
        "Two knocks",
      ],
      [
        "Close-up",
        clue + "A mirrored hand reaches through.",
        "That’s my glove!",
        "Crackle",
      ],
      [
        "Tracking",
        "Pip leaps and pulls a tiny twin through the tile.",
        "We got you!",
        "Pop",
      ],
      [
        "Pull back",
        "The twin points up. A giant glove reaches down.",
        "Wait. Am I the tiny one?",
        "Knock",
      ],
    ],
    [
      [
        "Chase",
        intro + "A finish line races away on wheels.",
        "The finish line is cheating!",
        "Wheel squeak",
      ],
      [
        "Wide",
        "Pip overtakes runner " + route + " but the gap grows.",
        "It matches every step.",
        "Footsteps",
      ],
      [
        "Insert",
        clue + "The race timer counts backwards.",
        "What if I go backwards too?",
        "Tick",
      ],
      [
        "Side",
        "Pip jumps backwards. The ribbon rolls toward Pip.",
        "Come on, just a little closer.",
        "Wheel squeak",
      ],
      [
        "Freeze",
        "The ribbon crosses Pip. A medal drops on the ribbon.",
        "It won its own race.",
        "Click",
      ],
    ],
    [
      [
        "Whip pan",
        intro + "The parcel takes a bite out of the street.",
        "My delivery is hungry!",
        "Crunch",
      ],
      [
        "Wide",
        "Pip dodges a gap shaped like a giant cookie.",
        "It’s already eaten " + route + " tiles!",
        "Crumble",
      ],
      [
        "Close-up",
        clue + "A tiny menu unfolds from the lid.",
        "It wants something square.",
        "Paper rustle",
      ],
      [
        "Tracking",
        "Pip offers a spare packing cube in midair.",
        "One snack, coming up!",
        "Snap",
      ],
      [
        "Reverse",
        "The box spits out a perfectly rebuilt street.",
        "It was a recycling bin?",
        "Clatter",
      ],
    ],
  ];
  const beats = scripts[arc];
  const devices = [
    [
      "Pip slips the shrinking key into a tiny slot.",
      "Tiny key, big shortcut!",
    ],
    ["Pip wakes the rocket with a tap.", "Wake up, rocket!"],
    ["The map whispers a new direction.", "The map says turn around."],
    ["The boot snaps onto a passing rail.", "My boot found a shortcut!"],
    ["Pip grabs an invisible rung overhead.", "I can climb thin air!"],
  ];
  const [action, line] = devices[Math.floor(index / 5) % 5];
  beats[1][2] = setting + "! " + beats[1][2];
  beats[3][1] = action + " " + beats[3][1];
  beats[3][2] = line + " " + beats[3][2];
  return beats;
}

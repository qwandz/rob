// Indexed public YouTube metadata, collected 2026-12-23. Hooks are editorial interpretations.
export const references: [string, string, string, string, string][] = [
  [
    "Nv28LD_T7_A",
    "Playing a 2 player obby be like😭 #roblox #robloxshorts",
    "AdooRoblox",
    "Two partners, one obstacle",
    "Bolt",
  ],
  [
    "aHXibakzdcM",
    "This Funny Roblox Obby Got Me Mad!🤬#roblox #obby #robloxshorts",
    "AdooRoblox",
    "An impatient runner",
    "Bolt",
  ],
  [
    "lNT8Z1vAecg",
    "the school bullies stole her stuff..😡😤#robloxshorts #roblox",
    "Layla Roblox",
    "A missing possession",
    "Nori",
  ],
  [
    "_o7puKceqo4",
    "I beat the strongest boy in the school😤😋#robloxshorts #roblox",
    "Layla Roblox",
    "Underdog challenge",
    "Dot",
  ],
  [
    "-F50nLbMJZI",
    "ROBLOX Brookhaven 🏡RP: Police Chase Runaway Thieves | Roblox Animation",
    "Roblox short",
    "A chase through town",
    "Nori",
  ],
  [
    "9L5dXkA0bc0",
    "We Found my Sister 🥺 | Michael Roblox",
    "Michael Roblox",
    "A family reunion",
    "Pip",
  ],
  [
    "9sBmbzbLXzg",
    "😂 brother vs. sister in roblox! /w @RealRosa",
    "Qcraft",
    "Sibling rivalry",
    "Kiko",
  ],
  [
    "9DqGubwALXI",
    'roblox noob vs roblox "pro".. 🤯😭',
    "LostScout2",
    "Rookie versus expert",
    "Dot",
  ],
  [
    "AgLs7u--Y8s",
    "Teamwork Obby With Troller🤯",
    "AlexissRoblox",
    "A prankster teammate",
    "Kiko",
  ],
  [
    "AtVK840mkyM",
    "Poor vs. Rich in Roblox! ⚔️ #shorts",
    "Roblox Tayfa",
    "Wealth and status swap",
    "Lux",
  ],
  [
    "SfZCyD5yvfc",
    "Bacon Tried to Save Noob From QUICKSAND… 💀 #roblox #shorts",
    "Roblox Films",
    "An unlikely rescuer",
    "Moss",
  ],
  [
    "2KjOijEkf3I",
    "Hide And Seek Is REAL...  #roblox #shorts",
    "playit",
    "A hiding challenge",
    "Echo",
  ],
  [
    "TjhN27A-cHM",
    "Roblox Adopt Me beggars  #adoptme #roblox #robloxshorts #adoptmeroblox #adoptmepets",
    "IamLulu",
    "An unexpected gift request",
    "Lux",
  ],
  [
    "RV2W6JPD5QM",
    "When your family comes to the RESCUE… 😎😂 #adoptme #robloxshorts",
    "Avocado Playz",
    "Family rescue",
    "Moss",
  ],
  [
    "n-WVBSilZdo",
    "How to Make & Deliver Pizza in Roblox 🍕#Roblox #Shorts #robloxshorts",
    "HerrGynterBlox",
    "Pizza delivery challenge",
    "Pip",
  ],
  [
    "-VVOtgGE4RM",
    "ESCAPE the CURSED ELEVATOR in ROBLOX😱 | ROBI AND KIKU",
    "Kiku",
    "Trapped passengers",
    "Echo",
  ],
  [
    "ZFhtu7o44Sk",
    "How to prank your Roblox friend? #shorts",
    "Zaze RP",
    "A prank between friends",
    "Kiko",
  ],
  [
    "o_I9j4wBqOY",
    "Who's following me? Chasing on thief #roblox #police #animation #shorts",
    "RobloxSS",
    "Who is following the detective?",
    "Nori",
  ],
  [
    "23dLksaSsAM",
    "Never Trust Your Friends in a Roblox Obby! 😭💀 #shortsviral #shorts",
    "BloxObby",
    "Trust at the checkpoint",
    "Bolt",
  ],
];
export type Reference = (typeof references)[number];
export function youtubeId(input: string) {
  try {
    const url = new URL(input.trim());
    if (!["https:", "http:"].includes(url.protocol)) return null;
    const host = url.hostname.replace(/^(www|m)\./, "");
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1)
        : host === "youtube.com"
          ? url.pathname === "/watch"
            ? url.searchParams.get("v")
            : url.pathname.match(/^\/shorts\/([^/]+)\/?$/)?.[1]
          : null;
    return id && /^[\w-]{11}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

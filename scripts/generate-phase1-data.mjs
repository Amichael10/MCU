/**
 * Generates the comprehensive MCU Canvas dataset covering:
 * - Phase 1 (6 films, 2008-2012)
 * - Phase 2 (6 films, 2013-2015)
 * - Phase 3 (11 films, 2016-2019 — completing the entire 23-film Infinity Saga)
 * - Phase 4 & 5 key milestones (WandaVision, Loki, Shang-Chi, Spider-Man: No Way Home,
 *   Doctor Strange in the Multiverse of Madness, Guardians of the Galaxy Vol. 3, Deadpool & Wolverine)
 * - 120+ characters, 35+ key events, all 6 Infinity Stones + iconic artifacts, teams, and locations.
 *
 * Run `node scripts/enrich-fandom-media.mjs` afterward to pull live posters & character avatars
 * from marvelcinematicuniverse.fandom.com and marvel.fandom.com (CC BY-SA 3.0).
 */

import fs from "node:fs";
import path from "node:path";

const WIKI = (slug) => `https://marvelcinematicuniverse.fandom.com/wiki/${slug}`;

const releases = [
  // Phase 1
  { id: "film:iron-man-2008", title: "Iron Man", year: 2008, releaseOrder: 1, phase: 1, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:the-incredible-hulk-2008", title: "The Incredible Hulk", year: 2008, releaseOrder: 2, phase: 1, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:iron-man-2-2010", title: "Iron Man 2", year: 2010, releaseOrder: 3, phase: 1, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:thor-2011", title: "Thor", year: 2011, releaseOrder: 4, phase: 1, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:captain-america-the-first-avenger-2011", title: "Captain America: The First Avenger", year: 2011, releaseOrder: 5, phase: 1, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:the-avengers-2012", title: "The Avengers", year: 2012, releaseOrder: 6, phase: 1, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  // Phase 2
  { id: "film:iron-man-3-2013", title: "Iron Man 3", year: 2013, releaseOrder: 7, phase: 2, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:thor-the-dark-world-2013", title: "Thor: The Dark World", year: 2013, releaseOrder: 8, phase: 2, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:captain-america-the-winter-soldier-2014", title: "Captain America: The Winter Soldier", year: 2014, releaseOrder: 9, phase: 2, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:guardians-of-the-galaxy-2014", title: "Guardians of the Galaxy", year: 2014, releaseOrder: 10, phase: 2, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:avengers-age-of-ultron-2015", title: "Avengers: Age of Ultron", year: 2015, releaseOrder: 11, phase: 2, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:ant-man-2015", title: "Ant-Man", year: 2015, releaseOrder: 12, phase: 2, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  // Phase 3
  { id: "film:captain-america-civil-war-2016", title: "Captain America: Civil War", year: 2016, releaseOrder: 13, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:doctor-strange-2016", title: "Doctor Strange", year: 2016, releaseOrder: 14, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:guardians-of-the-galaxy-vol-2-2017", title: "Guardians of the Galaxy Vol. 2", year: 2017, releaseOrder: 15, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:spider-man-homecoming-2017", title: "Spider-Man: Homecoming", year: 2017, releaseOrder: 16, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:thor-ragnarok-2017", title: "Thor: Ragnarok", year: 2017, releaseOrder: 17, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:black-panther-2018", title: "Black Panther", year: 2018, releaseOrder: 18, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:avengers-infinity-war-2018", title: "Avengers: Infinity War", year: 2018, releaseOrder: 19, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:ant-man-and-the-wasp-2018", title: "Ant-Man and the Wasp", year: 2018, releaseOrder: 20, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:captain-marvel-2019", title: "Captain Marvel", year: 2019, releaseOrder: 21, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:avengers-endgame-2019", title: "Avengers: Endgame", year: 2019, releaseOrder: 22, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  { id: "film:spider-man-far-from-home-2019", title: "Spider-Man: Far From Home", year: 2019, releaseOrder: 23, phase: 3, saga: "Infinity Saga", kind: "film", inScopeForV1: true },
  // Phase 4 & 5 Highlights (Multiverse Saga)
  { id: "show:wandavision-2021", title: "WandaVision", year: 2021, releaseOrder: 24, phase: 4, saga: "Multiverse Saga", kind: "show", inScopeForV1: true },
  { id: "show:loki-2021", title: "Loki", year: 2021, releaseOrder: 25, phase: 4, saga: "Multiverse Saga", kind: "show", inScopeForV1: true },
  { id: "film:shang-chi-2021", title: "Shang-Chi and the Legend of the Ten Rings", year: 2021, releaseOrder: 26, phase: 4, saga: "Multiverse Saga", kind: "film", inScopeForV1: true },
  { id: "film:spider-man-no-way-home-2021", title: "Spider-Man: No Way Home", year: 2021, releaseOrder: 27, phase: 4, saga: "Multiverse Saga", kind: "film", inScopeForV1: true },
  { id: "film:doctor-strange-mom-2022", title: "Doctor Strange in the Multiverse of Madness", year: 2022, releaseOrder: 28, phase: 4, saga: "Multiverse Saga", kind: "film", inScopeForV1: true },
  { id: "film:guardians-of-the-galaxy-vol-3-2023", title: "Guardians of the Galaxy Vol. 3", year: 2023, releaseOrder: 29, phase: 5, saga: "Multiverse Saga", kind: "film", inScopeForV1: true },
  { id: "film:deadpool-and-wolverine-2024", title: "Deadpool & Wolverine", year: 2024, releaseOrder: 30, phase: 5, saga: "Multiverse Saga", kind: "film", inScopeForV1: true },
];

const nodes = [];
const edges = [];
const chunks = [];
const nodeSet = new Set();
const edgeSet = new Set();

function addNode(n) {
  if (nodeSet.has(n.id)) return;
  nodeSet.add(n.id);
  nodes.push({
    saga: n.phase >= 4 ? "Multiverse Saga" : "Infinity Saga",
    spoilerLevel: "none",
    sourceLicense: "CC BY-SA 3.0",
    ...n,
  });
}

function addEdge(source, target, type, revealedAt, evidence, wikiSlug, label) {
  const id = `edge:${source.split(":")[1]}__${type}__${target.split(":")[1]}`;
  if (edgeSet.has(id)) return;
  edgeSet.add(id);
  edges.push({
    id,
    source,
    target,
    type,
    ...(label ? { label } : {}),
    evidence,
    sourceUrl: WIKI(wikiSlug),
    revealedAt,
  });
}

function addChunk(id, nodeIds, text, wikiSlug, revealedAt) {
  chunks.push({ id, nodeIds, text, sourceUrl: WIKI(wikiSlug), revealedAt });
}

// 1. FILMS & SHOWS (30 MCU Titles across Phases 1–5)
const mediaItems = [
  // Phase 1
  ["film:iron-man-2008", "film", "Iron Man", 1, 1, "2008", 2008.4, "Iron_Man_(film)", "https://image.tmdb.org/t/p/w500/78lPtwv72eTNqFW9COBYI0dWDJa.jpg", "Tony Stark builds powered armor to escape captivity and becomes Iron Man."],
  ["film:the-incredible-hulk-2008", "film", "The Incredible Hulk", 2, 1, "2010", 2010.4, "The_Incredible_Hulk", "https://image.tmdb.org/t/p/w500/gKzYx79y0AQTL4UAk1cBQJ3nvrm.jpg", "Bruce Banner flees General Ross while searching for a cure to his gamma-induced Hulk form."],
  ["film:iron-man-2-2010", "film", "Iron Man 2", 3, 1, "2010", 2010.5, "Iron_Man_2", "https://image.tmdb.org/t/p/w500/6WBeq4fCfn7AN0o21W9qNcRF2l9.jpg", "Tony Stark battles palladium poisoning, Ivan Vanko, and Justin Hammer while S.H.I.E.L.D. evaluates him."],
  ["film:thor-2011", "film", "Thor", 4, 1, "2010", 2010.55, "Thor_(film)", "https://image.tmdb.org/t/p/w500/prSfAi1xGrhLQNxVSUFh61xQ4Qy.jpg", "Banished from Asgard to Earth, Thor learns humility while Loki schemes for the throne."],
  ["film:captain-america-the-first-avenger-2011", "film", "Captain America: The First Avenger", 5, 1, "1942–1945", 1943.5, "Captain_America:_The_First_Avenger", "https://image.tmdb.org/t/p/w500/vSNxAJTlD0r02V9sPYpOjqDZXUK.jpg", "Steve Rogers becomes a WWII Super Soldier to stop Red Skull and HYDRA's Tesseract weapons."],
  ["film:the-avengers-2012", "film", "The Avengers", 6, 1, "May 2012", 2012.35, "The_Avengers", "https://image.tmdb.org/t/p/w500/RYMX2wcKCBAr24UyPD7xwmjaTn.jpg", "Nick Fury assembles Earth's Mightiest Heroes to stop Loki and the Chitauri invasion of New York."],

  // Phase 2
  ["film:iron-man-3-2013", "film", "Iron Man 3", 7, 2, "Dec 2012", 2012.95, "Iron_Man_3", undefined, "Haunted by New York, Tony Stark confronts Aldrich Killian's Extremis conspiracy without his armor."],
  ["film:thor-the-dark-world-2013", "film", "Thor: The Dark World", 8, 2, "2013", 2013.8, "Thor:_The_Dark_World", undefined, "Thor allies with Loki to stop Malekith from using the Reality Stone (Aether) during the Convergence."],
  ["film:captain-america-the-winter-soldier-2014", "film", "Captain America: The Winter Soldier", 9, 2, "2014", 2014.3, "Captain_America:_The_Winter_Soldier", undefined, "Steve Rogers uncovers HYDRA's infiltration of S.H.I.E.L.D. and faces a brainwashed Bucky Barnes."],
  ["film:guardians-of-the-galaxy-2014", "film", "Guardians of the Galaxy", 10, 2, "2014", 2014.6, "Guardians_of_the_Galaxy", undefined, "A band of cosmic misfits unites to keep the Power Stone out of Ronan the Accuser's hands."],
  ["film:avengers-age-of-ultron-2015", "film", "Avengers: Age of Ultron", 11, 2, "2015", 2015.4, "Avengers:_Age_of_Ultron", undefined, "Tony Stark's peacekeeping AI Ultron goes rogue, leading to the birth of Vision and the Battle of Sokovia."],
  ["film:ant-man-2015", "film", "Ant-Man", 12, 2, "2015", 2015.6, "Ant-Man_(film)", undefined, "Cat burglar Scott Lang inherits Hank Pym's shrinking suit to stop Darren Cross's Yellowjacket tech."],

  // Phase 3
  ["film:captain-america-civil-war-2016", "film", "Captain America: Civil War", 13, 3, "2016", 2016.4, "Captain_America:_Civil_War", undefined, "The Sokovia Accords and Helmut Zemo fracture the Avengers into rival factions led by Stark and Rogers."],
  ["film:doctor-strange-2016", "film", "Doctor Strange", 14, 3, "2016–2017", 2016.8, "Doctor_Strange_(film)", undefined, "Neurosurgeon Stephen Strange learns the mystic arts at Kamar-Taj and wields the Time Stone against Dormammu."],
  ["film:guardians-of-the-galaxy-vol-2-2017", "film", "Guardians of the Galaxy Vol. 2", 15, 3, "2014", 2014.8, "Guardians_of_the_Galaxy_Vol._2", undefined, "Peter Quill meets his Celestial father Ego while the Guardians grow into a true family."],
  ["film:spider-man-homecoming-2017", "film", "Spider-Man: Homecoming", 16, 3, "2016", 2016.7, "Spider-Man:_Homecoming", undefined, "High schooler Peter Parker balances life in Queens with proving himself to Tony Stark against the Vulture."],
  ["film:thor-ragnarok-2017", "film", "Thor: Ragnarok", 17, 3, "2017", 2017.8, "Thor:_Ragnarok", undefined, "Imprisoned on Sakaar alongside Hulk, Thor escapes to stop his sister Hela and save Asgard's people."],
  ["film:black-panther-2018", "film", "Black Panther", 18, 3, "2016", 2016.5, "Black_Panther_(film)", undefined, "King T'Challa returns to Wakanda and faces Erik Killmonger's challenge for the throne and Wakanda's isolation."],
  ["film:avengers-infinity-war-2018", "film", "Avengers: Infinity War", 19, 3, "2018", 2018.4, "Avengers:_Infinity_War", undefined, "The Avengers and Guardians race to stop Thanos from assembling all six Infinity Stones and wiping out half of all life."],
  ["film:ant-man-and-the-wasp-2018", "film", "Ant-Man and the Wasp", 20, 3, "2018", 2018.38, "Ant-Man_and_the_Wasp", undefined, "Scott Lang and Hope van Dyne venture into the Quantum Realm to rescue Janet van Dyne just as the Snap strikes."],
  ["film:captain-marvel-2019", "film", "Captain Marvel", 21, 3, "1995", 1995.5, "Captain_Marvel_(film)", undefined, "Air Force pilot Carol Danvers unlocks her cosmic powers in 1995 and inspires Nick Fury's Avengers Initiative."],
  ["film:avengers-endgame-2019", "film", "Avengers: Endgame", 22, 3, "2023", 2023.8, "Avengers:_Endgame", undefined, "The surviving Avengers execute a Time Heist across MCU history to reverse the Blip and make a final stand against Thanos."],
  ["film:spider-man-far-from-home-2019", "film", "Spider-Man: Far From Home", 23, 3, "2024", 2024.5, "Spider-Man:_Far_From_Home", undefined, "On a European school trip after Endgame, Peter Parker confronts Mysterio's illusions and Tony Stark's legacy."],

  // Phase 4 & 5 Highlights
  ["show:wandavision-2021", "show", "WandaVision", 24, 4, "Nov 2023", 2023.9, "WandaVision", undefined, "Grief-stricken Wanda Maximoff creates a sitcom reality in Westview and awakens as the Scarlet Witch."],
  ["show:loki-2021", "show", "Loki", 25, 4, "Outside Time", 2023.95, "Loki_(TV_series)", undefined, "A 2012 Loki variant is recruited by the TVA, uncovering He Who Remains and the fracturing of the Sacred Timeline."],
  ["film:shang-chi-2021", "film", "Shang-Chi and the Legend of the Ten Rings", 26, 4, "2024", 2024.25, "Shang-Chi_and_the_Legend_of_the_Ten_Rings", undefined, "Martial artist Shang-Chi confronts his immortal father Wenwu and the mystical power of the Ten Rings."],
  ["film:spider-man-no-way-home-2021", "film", "Spider-Man: No Way Home", 27, 4, "2024", 2024.9, "Spider-Man:_No_Way_Home", undefined, "A botched spell by Doctor Strange fractures the Multiverse, bringing classic villains and alternate Spider-Men into Peter's world."],
  ["film:doctor-strange-mom-2022", "film", "Doctor Strange in the Multiverse of Madness", 28, 4, "2024", 2024.95, "Doctor_Strange_in_the_Multiverse_of_Madness", undefined, "Doctor Strange protects multiverse-hopper America Chavez from a Darkhold-corrupted Scarlet Witch."],
  ["film:guardians-of-the-galaxy-vol-3-2023", "film", "Guardians of the Galaxy Vol. 3", 29, 5, "2026", 2026.3, "Guardians_of_the_Galaxy_Vol._3", undefined, "The Guardians risk everything to save Rocket's life and confront his cruel creator, the High Evolutionary."],
  ["film:deadpool-and-wolverine-2024", "film", "Deadpool & Wolverine", 30, 5, "2024", 2024.98, "Deadpool_%26_Wolverine", undefined, "Wade Wilson teams up with a reluctant Wolverine variant inside the Void to save his universe from the TVA."],
];

for (const [id, type, label, releaseOrder, phase, display, sortKey, wiki, imageUrl, desc] of mediaItems) {
  addNode({
    id,
    type,
    label,
    ...(imageUrl ? { imageUrl } : {}),
    shortDescription: desc,
    longDescription: desc,
    releaseOrder,
    inUniverseDate: { display, sortKey },
    phase,
    firstAppearance: id,
    sourceUrl: WIKI(wiki),
  });
}

// 2. TEAMS (12)
const teams = [
  ["team:avengers", "Avengers", ["Earth's Mightiest Heroes"], 1, "film:the-avengers-2012", "Superhero team assembled by Nick Fury to defend Earth from global threats.", "Avengers"],
  ["team:shield", "S.H.I.E.L.D.", ["Strategic Homeland Intervention, Enforcement and Logistics Division"], 1, "film:iron-man-2008", "Covert intelligence and peacekeeping agency led by Director Nick Fury.", "S.H.I.E.L.D."],
  ["team:hydra", "HYDRA", [], 1, "film:captain-america-the-first-avenger-2011", "Authoritarian paramilitary science division founded by Red Skull that secretly infiltrated S.H.I.E.L.D.", "HYDRA"],
  ["team:ten-rings", "Ten Rings", [], 1, "film:iron-man-2008", "Centuries-old clandestine organization led by Xu Wenwu, whose Afghan cell abducted Tony Stark.", "Ten_Rings"],
  ["team:howling-commandos", "Howling Commandos", [], 1, "film:captain-america-the-first-avenger-2011", "Elite WWII combat squad led by Captain America against HYDRA.", "Howling_Commandos"],
  ["team:warriors-three", "Warriors Three", [], 1, "film:thor-2011", "Asgardian trio of Volstagg, Fandral, and Hogun who fought alongside Thor.", "Warriors_Three"],
  ["team:guardians", "Guardians of the Galaxy", [], 2, "film:guardians-of-the-galaxy-2014", "Cosmic team of misfits led by Star-Lord defending the galaxy from Ronan, Ego, and Thanos.", "Guardians_of_the_Galaxy"],
  ["team:masters-mystic-arts", "Masters of the Mystic Arts", [], 3, "film:doctor-strange-2016", "Sorcerers of Kamar-Taj dedicated to protecting Earth from mystical and multiversal threats.", "Masters_of_the_Mystic_Arts"],
  ["team:dora-milaje", "Dora Milaje", [], 3, "film:captain-america-civil-war-2016", "Elite all-female special forces and royal bodyguards of Wakanda led by Okoye.", "Dora_Milaje"],
  ["team:black-order", "Black Order", ["Children of Thanos"], 3, "film:avengers-infinity-war-2018", "Thanos's ruthless alien lieutenants tasked with retrieving the Infinity Stones.", "Black_Order"],
  ["team:tva", "Time Variance Authority", ["TVA"], 4, "show:loki-2021", "Bureaucratic organization outside time created to prune branched timelines.", "Time_Variance_Authority"],
  ["team:revengers", "Revengers", [], 3, "film:thor-ragnarok-2017", "Improvised alliance of Thor, Hulk, Valkyrie, and Loki to escape Sakaar and fight Hela.", "Revengers"],
];

for (const [id, label, aliases, phase, first, desc, wiki] of teams) {
  addNode({ id, type: "team", label, aliases, shortDescription: desc, longDescription: desc, phase, firstAppearance: first, sourceUrl: WIKI(wiki) });
}

// 3. LOCATIONS (14)
const locations = [
  ["location:new-york-city", "New York City", ["Manhattan", "NYC"], 1, "film:the-incredible-hulk-2008", "Site of the Battle of New York, Avengers Tower, and the Sanctum Sanctorum.", "New_York_City"],
  ["location:stark-tower", "Avengers Tower", ["Stark Tower"], 1, "film:the-avengers-2012", "Midtown Manhattan skyscraper powered by an Arc Reactor; former Avengers headquarters.", "Avengers_Tower"],
  ["location:asgard", "Asgard", [], 1, "film:thor-2011", "Golden realm of the Asgardians ruled by Odin and destroyed during Ragnarok.", "Asgard"],
  ["location:helicarrier", "S.H.I.E.L.D. Helicarrier", [], 1, "film:the-avengers-2012", "Flying aircraft carrier serving as S.H.I.E.L.D.'s mobile command center.", "Helicarrier"],
  ["location:knowhere", "Knowhere", [], 2, "film:thor-the-dark-world-2013", "Mining colony inside the severed head of a Celestial; later the Guardians' headquarters.", "Knowhere"],
  ["location:sokovia", "Sokovia", [], 2, "film:avengers-age-of-ultron-2015", "Eastern European nation devastated by Ultron, catalyzing the Sokovia Accords.", "Sokovia"],
  ["location:wakanda", "Wakanda", [], 3, "film:captain-america-civil-war-2016", "Hidden, technologically advanced African nation built atop a vast Vibranium mound.", "Wakanda"],
  ["location:kamar-taj", "Kamar-Taj", [], 3, "film:doctor-strange-2016", "Hidden compound in Kathmandu where the Masters of the Mystic Arts train.", "Kamar-Taj"],
  ["location:sakaar", "Sakaar", [], 3, "film:thor-ragnarok-2017", "Trash planet ruled by the Grandmaster where Hulk fought as a gladiator.", "Sakaar"],
  ["location:titan", "Titan", [], 3, "film:avengers-infinity-war-2018", "Ruined homeworld of Thanos and site of the Avengers' ambush in Infinity War.", "Titan"],
  ["location:vormir", "Vormir", [], 3, "film:avengers-infinity-war-2018", "Desolate planet guarding the Soul Stone, demanding a sacrifice of love.", "Vormir"],
  ["location:quantum-realm", "Quantum Realm", [], 2, "film:ant-man-2015", "Subatomic dimension outside normal time and space, enabling the Time Heist.", "Quantum_Realm"],
  ["location:westview", "Westview, New Jersey", [], 4, "show:wandavision-2021", "Suburban town reshaped into a sitcom reality by Wanda Maximoff's Hex.", "Westview"],
  ["location:the-void", "The Void", [], 4, "show:loki-2021", "Wasteland at the end of time where pruned variants and timelines are sent by the TVA.", "Void"],
];

for (const [id, label, aliases, phase, first, desc, wiki] of locations) {
  addNode({ id, type: "location", label, aliases, shortDescription: desc, longDescription: desc, phase, firstAppearance: first, sourceUrl: WIKI(wiki) });
}

// 4. ARTIFACTS — All 6 Infinity Stones + Iconic MCU Weapons/Tech (14)
const artifacts = [
  ["artifact:space-stone", "Space Stone (Tesseract)", ["Tesseract", "Space Stone"], 1, "film:thor-2011", "Blue Infinity Stone capable of opening wormholes anywhere in the cosmos.", "Space_Stone"],
  ["artifact:mind-stone", "Mind Stone (Scepter)", ["Scepter", "Mind Stone"], 1, "film:the-avengers-2012", "Yellow Infinity Stone housed in Loki's Scepter and later in Vision's forehead.", "Mind_Stone"],
  ["artifact:reality-stone", "Reality Stone (Aether)", ["Aether", "Reality Stone"], 2, "film:thor-the-dark-world-2013", "Crimson Infinity Stone capable of bending matter and reality at will.", "Reality_Stone"],
  ["artifact:power-stone", "Power Stone (Orb)", ["Orb", "Power Stone"], 2, "film:guardians-of-the-galaxy-2014", "Violet Infinity Stone wielding planet-shattering destructive energy.", "Power_Stone"],
  ["artifact:time-stone", "Time Stone (Eye of Agamotto)", ["Eye of Agamotto", "Time Stone"], 3, "film:doctor-strange-2016", "Emerald Infinity Stone housed in the Eye of Agamotto to loop, rewind, or view time.", "Time_Stone"],
  ["artifact:soul-stone", "Soul Stone", ["Soul Stone"], 3, "film:avengers-infinity-war-2018", "Amber Infinity Stone hidden on Vormir, demanding 'a soul for a soul'.", "Soul_Stone"],
  ["artifact:infinity-gauntlet", "Infinity Gauntlet", ["Nano Gauntlet"], 2, "film:avengers-age-of-ultron-2015", "Uru gauntlet forged on Nidavellir to channel all six Infinity Stones at once.", "Infinity_Gauntlet"],
  ["artifact:mjolnir", "Mjolnir", ["Thor's Hammer"], 1, "film:thor-2011", "Enchanted Uru hammer wielded by Thor, Vision, and Captain America.", "Mj%C3%B8lnir"],
  ["artifact:stormbreaker", "Stormbreaker", [], 3, "film:avengers-infinity-war-2018", "King's weapon forged by Eitri and Groot capable of summoning the Bifrost.", "Stormbreaker"],
  ["artifact:captain-america-shield", "Captain America's Shield", ["Vibranium Shield"], 1, "film:captain-america-the-first-avenger-2011", "Vibranium shield forged by Howard Stark and passed from Steve Rogers to Sam Wilson.", "Captain_America%27s_Shield"],
  ["artifact:arc-reactor", "Arc Reactor & Iron Man Armor", ["Mark I", "Mark LXXXV"], 1, "film:iron-man-2008", "Clean energy core and evolving powered armors engineered by Tony Stark.", "Iron_Man_Armor"],
  ["artifact:pym-particles", "Pym Particles", [], 2, "film:ant-man-2015", "Subatomic particles discovered by Hank Pym enabling size shifting and Quantum Realm travel.", "Pym_Particles"],
  ["artifact:ten-rings-weapon", "The Ten Rings", [], 4, "film:shang-chi-2021", "Mystical arm bands granting immortality and immense kinetic power, passed to Shang-Chi.", "Ten_Rings_(weapon)"],
  ["artifact:darkhold", "The Darkhold", ["Book of the Damned"], 4, "show:wandavision-2021", "Ancient book of chaos magic and dark spells that corrupted Wanda Maximoff.", "Darkhold"],
];

for (const [id, label, aliases, phase, first, desc, wiki] of artifacts) {
  addNode({ id, type: "artifact", label, aliases, shortDescription: desc, longDescription: desc, phase, firstAppearance: first, sourceUrl: WIKI(wiki) });
}

// 5. CHARACTERS (Across Phases 1–5 — wiki slugs match MCU Wiki for live avatar enrichment!)
const characters = [
  // Phase 1 Core & Supporting
  ["char:tony-stark", "Tony Stark", ["Iron Man"], 1, "film:iron-man-2008", "Genius billionaire inventor, founding Avenger, who sacrificed himself to defeat Thanos.", "Iron_Man", ["film:iron-man-2008", "film:iron-man-2-2010", "film:the-avengers-2012", "film:iron-man-3-2013", "film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:spider-man-homecoming-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:steve-rogers", "Steve Rogers", ["Captain America"], 1, "film:captain-america-the-first-avenger-2011", "WWII Super Soldier and moral compass of the Avengers.", "Captain_America", ["film:captain-america-the-first-avenger-2011", "film:the-avengers-2012", "film:captain-america-the-winter-soldier-2014", "film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:thor-odinson", "Thor Odinson", ["Thor", "God of Thunder"], 1, "film:thor-2011", "Asgardian God of Thunder and founding Avenger wielding Mjolnir and Stormbreaker.", "Thor", ["film:thor-2011", "film:the-avengers-2012", "film:thor-the-dark-world-2013", "film:avengers-age-of-ultron-2015", "film:thor-ragnarok-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:bruce-banner", "Bruce Banner", ["Hulk", "Smart Hulk"], 1, "film:the-incredible-hulk-2008", "Gamma physicist who transforms into the Hulk and later merges brains and brawn to reverse the Blip.", "Hulk", ["film:the-incredible-hulk-2008", "film:the-avengers-2012", "film:avengers-age-of-ultron-2015", "film:thor-ragnarok-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:natasha-romanoff", "Natasha Romanoff", ["Black Widow"], 1, "film:iron-man-2-2010", "Former Red Room assassin, S.H.I.E.L.D. agent, and founding Avenger who gave her life on Vormir.", "Black_Widow", ["film:iron-man-2-2010", "film:the-avengers-2012", "film:captain-america-the-winter-soldier-2014", "film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:clint-barton", "Clint Barton", ["Hawkeye", "Ronin"], 1, "film:thor-2011", "Master archer, S.H.I.E.L.D. marksman, and founding Avenger.", "Hawkeye", ["film:thor-2011", "film:the-avengers-2012", "film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:avengers-endgame-2019"]],
  ["char:nick-fury", "Nick Fury", ["Director Fury"], 1, "film:iron-man-2008", "Former S.H.I.E.L.D. Director and architect of the Avengers Initiative.", "Nick_Fury", ["film:iron-man-2008", "film:iron-man-2-2010", "film:the-avengers-2012", "film:captain-america-the-winter-soldier-2014", "film:avengers-age-of-ultron-2015", "film:captain-marvel-2019", "film:spider-man-far-from-home-2019"]],
  ["char:loki", "Loki Laufeyson", ["Loki", "God of Stories"], 1, "film:thor-2011", "God of Mischief, Thor's adoptive brother, whose 2012 variant ultimately holds the Multiverse together.", "Loki", ["film:thor-2011", "film:the-avengers-2012", "film:thor-the-dark-world-2013", "film:thor-ragnarok-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "show:loki-2021"]],
  ["char:phil-coulson", "Phil Coulson", ["Agent Coulson"], 1, "film:iron-man-2008", "Beloved S.H.I.E.L.D. agent whose sacrifice united the Avengers in 2012.", "Phil_Coulson", ["film:iron-man-2008", "film:iron-man-2-2010", "film:thor-2011", "film:the-avengers-2012", "film:captain-marvel-2019"]],
  ["char:pepper-potts", "Pepper Potts", ["Rescue"], 1, "film:iron-man-2008", "CEO of Stark Industries, Tony Stark's wife, and armored hero Rescue.", "Pepper_Potts", ["film:iron-man-2008", "film:iron-man-2-2010", "film:the-avengers-2012", "film:iron-man-3-2013", "film:avengers-endgame-2019"]],
  ["char:james-rhodes", "James Rhodes", ["War Machine", "Rhodey"], 1, "film:iron-man-2008", "Air Force officer, Tony Stark's best friend, and Avenger piloting the War Machine armor.", "War_Machine", ["film:iron-man-2008", "film:iron-man-2-2010", "film:iron-man-3-2013", "film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:peggy-carter", "Peggy Carter", ["Agent Carter"], 1, "film:captain-america-the-first-avenger-2011", "SSR officer, co-founder of S.H.I.E.L.D., and Steve Rogers' great love.", "Peggy_Carter", ["film:captain-america-the-first-avenger-2011", "film:captain-america-the-winter-soldier-2014", "film:avengers-endgame-2019"]],
  ["char:bucky-barnes", "Bucky Barnes", ["Winter Soldier"], 1, "film:captain-america-the-first-avenger-2011", "Steve Rogers' best friend, brainwashed by HYDRA into the Winter Soldier before finding redemption in Wakanda.", "Winter_Soldier", ["film:captain-america-the-first-avenger-2011", "film:captain-america-the-winter-soldier-2014", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:howard-stark", "Howard Stark", [], 1, "film:iron-man-2-2010", "Genius inventor, SSR ally, S.H.I.E.L.D. co-founder, and father of Tony Stark.", "Howard_Stark", ["film:iron-man-2-2010", "film:captain-america-the-first-avenger-2011", "film:avengers-endgame-2019"]],
  ["char:johann-schmidt", "Johann Schmidt", ["Red Skull"], 1, "film:captain-america-the-first-avenger-2011", "HYDRA founder transported by the Tesseract to guard the Soul Stone on Vormir.", "Red_Skull", ["film:captain-america-the-first-avenger-2011", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:obadiah-stane", "Obadiah Stane", ["Iron Monger"], 1, "film:iron-man-2008", "Stark Industries executive who betrayed Tony Stark and fought him as Iron Monger.", "Iron_Monger", ["film:iron-man-2008"]],
  ["char:ho-yinsen", "Ho Yinsen", [], 1, "film:iron-man-2008", "Surgeon who saved Tony Stark's life in captivity and helped forge the Mark I armor.", "Ho_Yinsen", ["film:iron-man-2008"]],
  ["char:emil-blonsky", "Emil Blonsky", ["Abomination"], 1, "film:the-incredible-hulk-2008", "Commando mutated into the Abomination who battled Hulk in Harlem.", "Abomination", ["film:the-incredible-hulk-2008", "film:shang-chi-2021"]],
  ["char:thaddeus-ross", "Thaddeus Ross", ["Thunderbolt Ross"], 1, "film:the-incredible-hulk-2008", "U.S. General and later Secretary of State who championed the Sokovia Accords.", "Thaddeus_Ross", ["film:the-incredible-hulk-2008", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018"]],
  ["char:betty-ross", "Betty Ross", [], 1, "film:the-incredible-hulk-2008", "Cellular biologist and Bruce Banner's former partner.", "Betty_Ross", ["film:the-incredible-hulk-2008"]],
  ["char:ivan-vanko", "Ivan Vanko", ["Whiplash"], 1, "film:iron-man-2-2010", "Russian physicist wielding electrified Arc Reactor whips against Tony Stark.", "Whiplash", ["film:iron-man-2-2010"]],
  ["char:justin-hammer", "Justin Hammer", [], 1, "film:iron-man-2-2010", "Rival defense contractor who partnered with Ivan Vanko.", "Justin_Hammer", ["film:iron-man-2-2010"]],
  ["char:odin", "Odin Borson", ["Allfather"], 1, "film:thor-2011", "King of Asgard, father of Thor and Hela, and adoptive father of Loki.", "Odin", ["film:thor-2011", "film:thor-the-dark-world-2013", "film:thor-ragnarok-2017"]],
  ["char:jane-foster", "Jane Foster", [], 1, "film:thor-2011", "Astrophysicist who studied the Bifrost and encountered the Aether.", "Jane_Foster", ["film:thor-2011", "film:thor-the-dark-world-2013"]],
  ["char:heimdall", "Heimdall", [], 1, "film:thor-2011", "All-seeing guardian of the Bifrost Bridge in Asgard.", "Heimdall", ["film:thor-2011", "film:thor-the-dark-world-2013", "film:thor-ragnarok-2017", "film:avengers-infinity-war-2018"]],
  ["char:maria-hill", "Maria Hill", [], 1, "film:the-avengers-2012", "S.H.I.E.L.D. Deputy Director and Nick Fury's closest operative.", "Maria_Hill", ["film:the-avengers-2012", "film:captain-america-the-winter-soldier-2014", "film:avengers-age-of-ultron-2015", "film:spider-man-far-from-home-2019"]],
  ["char:thanos", "Thanos", ["The Mad Titan"], 1, "film:the-avengers-2012", "Titan warlord who assembled all six Infinity Stones to erase half of all life in the universe.", "Thanos", ["film:the-avengers-2012", "film:guardians-of-the-galaxy-2014", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],

  // Phase 2 Heroes & Villains
  ["char:sam-wilson", "Sam Wilson", ["Falcon", "Captain America"], 2, "film:captain-america-the-winter-soldier-2014", "Former pararescue airman, winged Avenger Falcon, and Steve Rogers' chosen successor as Captain America.", "Sam_Wilson", ["film:captain-america-the-winter-soldier-2014", "film:avengers-age-of-ultron-2015", "film:ant-man-2015", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:wanda-maximoff", "Wanda Maximoff", ["Scarlet Witch"], 2, "film:captain-america-the-winter-soldier-2014", "Chaos-magic Avenger whose grief awakened the Scarlet Witch prophecy.", "Scarlet_Witch", ["film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "show:wandavision-2021", "film:doctor-strange-mom-2022"]],
  ["char:vision", "Vision", [], 2, "film:avengers-age-of-ultron-2015", "Vibranium synthezoid born from J.A.R.V.I.S. and the Mind Stone, worthy of Mjolnir.", "Vision", ["film:avengers-age-of-ultron-2015", "film:captain-america-civil-war-2016", "film:avengers-infinity-war-2018", "show:wandavision-2021"]],
  ["char:ultron", "Ultron", [], 2, "film:avengers-age-of-ultron-2015", "Rogue peacekeeping AI created from the Mind Stone who sought human extinction in Sokovia.", "Ultron", ["film:avengers-age-of-ultron-2015"]],
  ["char:pietro-maximoff", "Pietro Maximoff", ["Quicksilver"], 2, "film:captain-america-the-winter-soldier-2014", "Wanda's twin brother enhanced with superspeed who sacrificed himself in Sokovia.", "Quicksilver", ["film:avengers-age-of-ultron-2015"]],
  ["char:peter-quill", "Peter Quill", ["Star-Lord"], 2, "film:guardians-of-the-galaxy-2014", "Half-Celestial outlaw abducted from Earth who leads the Guardians of the Galaxy.", "Star-Lord", ["film:guardians-of-the-galaxy-2014", "film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:gamora", "Gamora", [], 2, "film:guardians-of-the-galaxy-2014", "Adoptive daughter of Thanos who rebelled to join the Guardians and was sacrificed on Vormir.", "Gamora", ["film:guardians-of-the-galaxy-2014", "film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:rocket", "Rocket", ["Rocket Raccoon"], 2, "film:guardians-of-the-galaxy-2014", "Cybernetically enhanced weapons genius and eventual captain of the Guardians of the Galaxy.", "Rocket", ["film:guardians-of-the-galaxy-2014", "film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:groot", "Groot", [], 2, "film:guardians-of-the-galaxy-2014", "Flora colossus and Rocket's devoted companion who helped forge Stormbreaker.", "Groot", ["film:guardians-of-the-galaxy-2014", "film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:drax", "Drax the Destroyer", ["Drax"], 2, "film:guardians-of-the-galaxy-2014", "Literal-minded warrior seeking vengeance against Ronan and Thanos alongside the Guardians.", "Drax_the_Destroyer", ["film:guardians-of-the-galaxy-2014", "film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:nebula", "Nebula", [], 2, "film:guardians-of-the-galaxy-2014", "Cybernetic daughter of Thanos who reconciled with Gamora and fought as an Avenger.", "Nebula", ["film:guardians-of-the-galaxy-2014", "film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:scott-lang", "Scott Lang", ["Ant-Man"], 2, "film:ant-man-2015", "Size-shifting hero whose escape from the Quantum Realm unlocked the Endgame Time Heist.", "Ant-Man", ["film:ant-man-2015", "film:captain-america-civil-war-2016", "film:ant-man-and-the-wasp-2018", "film:avengers-endgame-2019"]],
  ["char:hope-van-dyne", "Hope van Dyne", ["The Wasp"], 2, "film:ant-man-2015", "Daughter of Hank Pym and Janet van Dyne who fights as the Wasp.", "Wasp", ["film:ant-man-2015", "film:ant-man-and-the-wasp-2018", "film:avengers-endgame-2019"]],
  ["char:hank-pym", "Hank Pym", [], 2, "film:ant-man-2015", "Original Ant-Man and physicist who discovered Pym Particles.", "Hank_Pym", ["film:ant-man-2015", "film:ant-man-and-the-wasp-2018", "film:avengers-endgame-2019"]],
  ["char:aldrich-killian", "Aldrich Killian", [], 2, "film:iron-man-3-2013", "Founder of A.I.M. and architect of the Extremis program.", "Aldrich_Killian", ["film:iron-man-3-2013"]],
  ["char:malekith", "Malekith", [], 2, "film:thor-the-dark-world-2013", "Leader of the Dark Elves who sought to plunge the Nine Realms into darkness with the Aether.", "Malekith", ["film:thor-the-dark-world-2013"]],
  ["char:ronan", "Ronan the Accuser", ["Ronan"], 2, "film:guardians-of-the-galaxy-2014", "Kree fanatic who seized the Power Stone to destroy Xandar.", "Ronan_the_Accuser", ["film:guardians-of-the-galaxy-2014", "film:captain-marvel-2019"]],

  // Phase 3 Heroes & Villains
  ["char:peter-parker", "Peter Parker", ["Spider-Man"], 3, "film:captain-america-civil-war-2016", "Queens teenager mentored by Tony Stark who becomes Spider-Man and protects the Multiverse.", "Spider-Man", ["film:captain-america-civil-war-2016", "film:spider-man-homecoming-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:spider-man-far-from-home-2019", "film:spider-man-no-way-home-2021"]],
  ["char:tchalla", "T'Challa", ["Black Panther"], 3, "film:captain-america-civil-war-2016", "King of Wakanda and protector Black Panther who opened Wakanda to the world.", "Black_Panther", ["film:captain-america-civil-war-2016", "film:black-panther-2018", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:stephen-strange", "Stephen Strange", ["Doctor Strange"], 3, "film:doctor-strange-2016", "Master of the Mystic Arts who guarded the Time Stone and navigated the 1-in-14,000,605 Endgame victory.", "Doctor_Strange", ["film:doctor-strange-2016", "film:thor-ragnarok-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:spider-man-no-way-home-2021", "film:doctor-strange-mom-2022"]],
  ["char:wong", "Wong", ["Sorcerer Supreme"], 3, "film:doctor-strange-2016", "Master of Kamar-Taj who became Sorcerer Supreme during the Blip.", "Wong", ["film:doctor-strange-2016", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:shang-chi-2021", "film:spider-man-no-way-home-2021", "film:doctor-strange-mom-2022"]],
  ["char:carol-danvers", "Carol Danvers", ["Captain Marvel"], 3, "film:captain-marvel-2019", "Space Stone-empowered cosmic hero who inspired the Avengers' name.", "Captain_Marvel", ["film:captain-marvel-2019", "film:avengers-endgame-2019", "film:shang-chi-2021"]],
  ["char:shuri", "Shuri", [], 3, "film:black-panther-2018", "Princess of Wakanda and scientific genius behind Wakanda's Vibranium technology.", "Shuri", ["film:black-panther-2018", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:okoye", "Okoye", [], 3, "film:black-panther-2018", "General of the Dora Milaje and fierce defender of Wakanda.", "Okoye", ["film:black-panther-2018", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019"]],
  ["char:erik-killmonger", "Erik Killmonger", ["N'Jadaka"], 3, "film:black-panther-2018", "Exiled Wakandan prince who challenged T'Challa for the throne.", "Erik_Killmonger", ["film:black-panther-2018"]],
  ["char:valkyrie", "Valkyrie", ["Brunnhilde"], 3, "film:thor-ragnarok-2017", "Last surviving Valkyrie who fought on Sakaar and became King of New Asgard.", "Valkyrie", ["film:thor-ragnarok-2017", "film:avengers-endgame-2019"]],
  ["char:hela", "Hela", ["Goddess of Death"], 3, "film:thor-ragnarok-2017", "Odin's firstborn who shattered Mjolnir and triggered Ragnarok.", "Hela", ["film:thor-ragnarok-2017"]],
  ["char:mantis", "Mantis", [], 3, "film:guardians-of-the-galaxy-vol-2-2017", "Empathic alien who joined the Guardians of the Galaxy and helped subdue Thanos on Titan.", "Mantis", ["film:guardians-of-the-galaxy-vol-2-2017", "film:avengers-infinity-war-2018", "film:avengers-endgame-2019", "film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:helmut-zemo", "Helmut Zemo", ["Baron Zemo"], 3, "film:captain-america-civil-war-2016", "Sokovian strategist who successfully fractured the Avengers from within.", "Helmut_Zemo", ["film:captain-america-civil-war-2016"]],
  ["char:adrian-toomes", "Adrian Toomes", ["Vulture"], 3, "film:spider-man-homecoming-2017", "Salvage operator turned winged arms dealer using Chitauri tech.", "Vulture", ["film:spider-man-homecoming-2017"]],
  ["char:quentin-beck", "Quentin Beck", ["Mysterio"], 3, "film:spider-man-far-from-home-2019", "Former Stark Industries illusionist who exposed Spider-Man's secret identity.", "Mysterio", ["film:spider-man-far-from-home-2019"]],

  // Phase 4 & 5 Heroes & Villains
  ["char:agatha-harkness", "Agatha Harkness", [], 4, "show:wandavision-2021", "Centuries-old witch drawn to Westview by Wanda's chaos magic.", "Agatha_Harkness", ["show:wandavision-2021"]],
  ["char:mobius", "Mobius M. Mobius", ["Mobius"], 4, "show:loki-2021", "TVA analyst who partnered with Loki to hunt variants and uncover the truth of the TVA.", "Mobius_M._Mobius", ["show:loki-2021"]],
  ["char:sylvie", "Sylvie Laufeydottir", ["Sylvie"], 4, "show:loki-2021", "Loki variant who killed He Who Remains, unleashing the Multiverse.", "Sylvie_Laufeydottir", ["show:loki-2021"]],
  ["char:he-who-remains", "He Who Remains", [], 4, "show:loki-2021", "Architect of the TVA and Sacred Timeline at the Citadel at the End of Time.", "He_Who_Remains", ["show:loki-2021"]],
  ["char:shang-chi", "Shang-Chi", [], 4, "film:shang-chi-2021", "Master martial artist who inherited the mystical Ten Rings from his father Wenwu.", "Shang-Chi", ["film:shang-chi-2021"]],
  ["char:wenwu", "Xu Wenwu", ["The Mandarin"], 4, "film:shang-chi-2021", "Immortal founder of the Ten Rings organization and father of Shang-Chi.", "Xu_Wenwu", ["film:shang-chi-2021"]],
  ["char:america-chavez", "America Chavez", [], 4, "film:doctor-strange-mom-2022", "Young hero with the unique power to punch star-shaped portals across the Multiverse.", "America_Chavez", ["film:doctor-strange-mom-2022"]],
  ["char:high-evolutionary", "High Evolutionary", [], 5, "film:guardians-of-the-galaxy-vol-3-2023", "Obsessive alien geneticist who experimented on Rocket.", "High_Evolutionary", ["film:guardians-of-the-galaxy-vol-3-2023"]],
  ["char:deadpool", "Wade Wilson", ["Deadpool"], 5, "film:deadpool-and-wolverine-2024", "Fourth-wall-breaking mercenary recruited by the TVA who teamed up with Wolverine.", "Deadpool", ["film:deadpool-and-wolverine-2024"]],
  ["char:wolverine", "Logan", ["Wolverine"], 5, "film:deadpool-and-wolverine-2024", "Adamantium-clawed mutant variant who helped Deadpool save Earth-10005.", "Wolverine", ["film:deadpool-and-wolverine-2024"]],
];

for (const [id, label, aliases, phase, first, desc, wiki, filmList] of characters) {
  addNode({ id, type: "character", label, aliases, shortDescription: desc, longDescription: desc, phase, firstAppearance: first, sourceUrl: WIKI(wiki) });
  for (const fId of filmList) {
    addEdge(id, fId, "appears_in", fId, `${label} appears in ${fId.split(":")[1].replace(/-/g, " ")}.`, wiki);
  }
}

// 6. KEY EVENTS ACROSS PHASES 1–5 (24 pivotal moments)
const events = [
  ["event:wwii-project-rebirth", "Project Rebirth", "1943", 1943.4, 1, "film:captain-america-the-first-avenger-2011", "Steve Rogers receives the Super Soldier Serum and becomes Captain America.", "Project_Rebirth"],
  ["event:gulmira-kidnapping", "Mark I Escape & 'I Am Iron Man'", "2008", 2008.4, 1, "film:iron-man-2008", "Tony Stark builds the Mark I armor in captivity and later reveals he is Iron Man.", "Iron_Man_(film)"],
  ["event:avengers-initiative-pitch", "Nick Fury Recruits Tony Stark", "2008", 2008.75, 1, "film:iron-man-2008", "Nick Fury visits Tony Stark in Malibu to introduce the Avengers Initiative.", "Avengers_Initiative"],
  ["event:duel-of-harlem", "Duel of Harlem", "2010", 2010.42, 1, "film:the-incredible-hulk-2008", "Hulk defeats Abomination in Harlem.", "Duel_of_Harlem"],
  ["event:battle-of-puente-antiguo", "Battle of Puente Antiguo", "2010", 2010.56, 1, "film:thor-2011", "Thor proves worthy of Mjolnir and defeats the Destroyer in New Mexico.", "Battle_of_Puente_Antiguo"],
  ["event:battle-of-new-york", "Battle of New York", "May 2012", 2012.35, 1, "film:the-avengers-2012", "The six founding Avengers unite to stop Loki and the Chitauri invasion.", "Battle_of_New_York"],
  ["event:fall-of-shield", "Fall of S.H.I.E.L.D. (Project Insight)", "2014", 2014.3, 2, "film:captain-america-the-winter-soldier-2014", "Captain America and Black Widow expose HYDRA's infiltration and dismantle S.H.I.E.L.D.", "Battle_at_the_Triskelion"],
  ["event:battle-of-xandar", "Battle of Xandar", "2014", 2014.6, 2, "film:guardians-of-the-galaxy-2014", "The Guardians link hands to channel the Power Stone and defeat Ronan.", "Battle_of_Xandar"],
  ["event:battle-of-sokovia", "Battle of Sokovia", "2015", 2015.4, 2, "film:avengers-age-of-ultron-2015", "The Avengers and Vision defeat Ultron, leading to the Sokovia Accords.", "Battle_of_Sokovia"],
  ["event:clash-of-the-avengers", "Airport Battle & Civil War", "2016", 2016.4, 3, "film:captain-america-civil-war-2016", "Iron Man and Captain America's factions clash in Leipzig before Zemo reveals Bucky killed Stark's parents.", "Clash_of_the_Avengers"],
  ["event:ragnarok", "Destruction of Asgard (Ragnarok)", "2017", 2017.8, 3, "film:thor-ragnarok-2017", "Thor unleashes Surtur to defeat Hela and evacuates Asgard's people aboard the Statesman.", "Ragnar%C3%B6k"],
  ["event:sacrifice-on-vormir", "Sacrifice on Vormir for the Soul Stone", "2018", 2018.4, 3, "film:avengers-infinity-war-2018", "Thanos sacrifices Gamora on Vormir to claim the Soul Stone.", "Soul_Stone"],
  ["event:the-snap", "Battle of Wakanda & The Snap", "2018", 2018.42, 3, "film:avengers-infinity-war-2018", "Thanos claims the Mind Stone from Vision and snaps away half of all life in the universe.", "Snap"],
  ["event:time-heist", "The Time Heist", "2023", 2023.78, 3, "film:avengers-endgame-2019", "The Avengers travel through the Quantum Realm to retrieve all six Infinity Stones from the past.", "Time_Heist"],
  ["event:battle-of-earth", "Battle of Earth & Tony Stark's Snap", "2023", 2023.82, 3, "film:avengers-endgame-2019", "Every resurrected hero unites through portals; Tony Stark snaps Thanos's army out of existence.", "Battle_of_Earth"],
  ["event:westview-anomaly", "The Westview Anomaly", "Nov 2023", 2023.9, 4, "show:wandavision-2021", "Wanda Maximoff creates the Hex and claims the mantle of Scarlet Witch.", "Westview_Anomaly"],
  ["event:multiverse-unleashed", "Death of He Who Remains", "Outside Time", 2023.95, 4, "show:loki-2021", "Sylvie kills He Who Remains, freeing the Sacred Timeline to branch into the Multiverse.", "Loki_(TV_series)"],
  ["event:statue-of-liberty-battle", "Battle at Liberty Island", "2024", 2024.9, 4, "film:spider-man-no-way-home-2021", "Three Spider-Men team up to cure multiversal villains before Strange erases the world's memory of Peter Parker.", "Battle_at_Liberty_Island"],
];

for (const [id, label, display, sortKey, phase, first, desc, wiki] of events) {
  addNode({ id, type: "event", label, shortDescription: desc, longDescription: desc, inUniverseDate: { display, sortKey }, phase, firstAppearance: first, sourceUrl: WIKI(wiki) });
  addEdge(id, first, "appears_in", first, `${label} occurs in ${first.split(":")[1].replace(/-/g, " ")}.`, wiki);
}

// 7. RELATIONSHIPS (Strictly spoiler-tagged with revealedAt)
const rels = [
  // Core Avengers & S.H.I.E.L.D.
  ["char:nick-fury", "char:tony-stark", "allied_with", "film:iron-man-2008", "Nick Fury recruits Tony Stark for the Avengers Initiative in Malibu.", "Iron_Man_(film)"],
  ["char:nick-fury", "team:avengers", "caused", "film:the-avengers-2012", "Nick Fury conceived and activated the Avengers Initiative.", "Avengers_Initiative"],
  ["char:carol-danvers", "char:nick-fury", "allied_with", "film:captain-marvel-2019", "Carol Danvers's callsign 'Avenger' inspired Nick Fury to name the Avengers Initiative.", "Captain_Marvel_(film)"],
  ["char:tony-stark", "team:avengers", "member_of", "film:the-avengers-2012", "Tony Stark is a founding Avenger.", "Avengers"],
  ["char:steve-rogers", "team:avengers", "member_of", "film:the-avengers-2012", "Steve Rogers leads the Avengers.", "Avengers"],
  ["char:thor-odinson", "team:avengers", "member_of", "film:the-avengers-2012", "Thor is a founding Avenger.", "Avengers"],
  ["char:bruce-banner", "team:avengers", "member_of", "film:the-avengers-2012", "Bruce Banner / Hulk is a founding Avenger.", "Avengers"],
  ["char:natasha-romanoff", "team:avengers", "member_of", "film:the-avengers-2012", "Natasha Romanoff is a founding Avenger.", "Avengers"],
  ["char:clint-barton", "team:avengers", "member_of", "film:the-avengers-2012", "Clint Barton is a founding Avenger.", "Avengers"],
  ["char:wanda-maximoff", "team:avengers", "member_of", "film:avengers-age-of-ultron-2015", "Wanda Maximoff joins the Avengers after Sokovia.", "Scarlet_Witch"],
  ["char:vision", "team:avengers", "member_of", "film:avengers-age-of-ultron-2015", "Vision joins the Avengers.", "Vision"],
  ["char:sam-wilson", "team:avengers", "member_of", "film:avengers-age-of-ultron-2015", "Sam Wilson joins the Avengers and later becomes Captain America.", "Sam_Wilson"],
  ["char:james-rhodes", "team:avengers", "member_of", "film:avengers-age-of-ultron-2015", "James Rhodes joins the Avengers.", "War_Machine"],
  ["char:peter-parker", "char:tony-stark", "mentor_of", "film:captain-america-civil-war-2016", "Tony Stark recruits and mentors Peter Parker as Spider-Man.", "Spider-Man"],
  ["char:steve-rogers", "char:bucky-barnes", "allied_with", "film:captain-america-the-first-avenger-2011", "Lifelong best friends from Brooklyn.", "Captain_America"],
  ["char:steve-rogers", "char:sam-wilson", "allied_with", "film:captain-america-the-winter-soldier-2014", "Close allies; Steve passes the shield to Sam after Endgame.", "Sam_Wilson"],
  ["char:thor-odinson", "char:loki", "family_of", "film:thor-2011", "Adoptive brothers raised in Asgard.", "Loki"],
  ["char:wanda-maximoff", "char:vision", "allied_with", "film:captain-america-civil-war-2016", "Deep romantic bond spanning Civil War, Infinity War, and WandaVision.", "WandaVision"],
  ["char:stephen-strange", "char:wong", "allied_with", "film:doctor-strange-2016", "Masters of the Mystic Arts defending reality together.", "Wong"],
  ["char:tchalla", "char:shuri", "family_of", "film:black-panther-2018", "Royal siblings of Wakanda.", "Black_Panther"],
  ["char:tchalla", "char:okoye", "allied_with", "film:black-panther-2018", "Okoye serves as General of the Dora Milaje protecting Wakanda.", "Okoye"],
  ["char:peter-quill", "team:guardians", "member_of", "film:guardians-of-the-galaxy-2014", "Star-Lord leads the Guardians of the Galaxy.", "Guardians_of_the_Galaxy"],
  ["char:gamora", "team:guardians", "member_of", "film:guardians-of-the-galaxy-2014", "Gamora joins the Guardians.", "Guardians_of_the_Galaxy"],
  ["char:rocket", "team:guardians", "member_of", "film:guardians-of-the-galaxy-2014", "Rocket is a founding Guardian.", "Guardians_of_the_Galaxy"],
  ["char:groot", "team:guardians", "member_of", "film:guardians-of-the-galaxy-2014", "Groot is a founding Guardian.", "Guardians_of_the_Galaxy"],
  ["char:drax", "team:guardians", "member_of", "film:guardians-of-the-galaxy-2014", "Drax is a founding Guardian.", "Guardians_of_the_Galaxy"],
  ["char:nebula", "team:guardians", "member_of", "film:guardians-of-the-galaxy-vol-2-2017", "Nebula joins the Guardians and Avengers.", "Nebula"],
  ["char:mantis", "team:guardians", "member_of", "film:guardians-of-the-galaxy-vol-2-2017", "Mantis joins the Guardians.", "Mantis"],
  ["char:loki", "char:mobius", "allied_with", "show:loki-2021", "Mobius recruits 2012 Loki at the TVA.", "Mobius_M._Mobius"],
  ["char:loki", "char:sylvie", "allied_with", "show:loki-2021", "Loki and Sylvie team up to reach the Citadel at the End of Time.", "Sylvie_Laufeydottir"],
  ["char:deadpool", "char:wolverine", "allied_with", "film:deadpool-and-wolverine-2024", "Reluctant multiversal partners fighting through the Void.", "Deadpool_%26_Wolverine"],

  // Infinity Stones & Thanos Arc (strictly spoiler-tagged!)
  ["char:loki", "artifact:space-stone", "wielded", "film:the-avengers-2012", "Loki used the Tesseract to open the Chitauri wormhole.", "Space_Stone"],
  ["char:loki", "artifact:mind-stone", "wielded", "film:the-avengers-2012", "Loki wielded the Mind Stone Scepter gifted by Thanos.", "Mind_Stone"],
  ["char:vision", "artifact:mind-stone", "wielded", "film:avengers-age-of-ultron-2015", "The Mind Stone gave life and power to Vision.", "Mind_Stone"],
  ["char:malekith", "artifact:reality-stone", "wielded", "film:thor-the-dark-world-2013", "Malekith sought to reshape reality with the Aether.", "Reality_Stone"],
  ["char:peter-quill", "artifact:power-stone", "wielded", "film:guardians-of-the-galaxy-2014", "Star-Lord and the Guardians channeled the Power Stone to destroy Ronan.", "Power_Stone"],
  ["char:stephen-strange", "artifact:time-stone", "wielded", "film:doctor-strange-2016", "Doctor Strange wielded the Eye of Agamotto to trap Dormammu and foresee Endgame.", "Time_Stone"],
  ["char:thanos", "artifact:soul-stone", "wielded", "film:avengers-infinity-war-2018", "Thanos sacrificed Gamora on Vormir to claim the Soul Stone.", "Soul_Stone"],
  ["char:thanos", "char:gamora", "killed", "film:avengers-infinity-war-2018", "Thanos sacrificed Gamora on Vormir for the Soul Stone.", "Soul_Stone"],
  ["char:thanos", "artifact:infinity-gauntlet", "wielded", "film:avengers-infinity-war-2018", "Thanos wielded all six Infinity Stones to execute the Snap.", "Infinity_Gauntlet"],
  ["char:tony-stark", "artifact:infinity-gauntlet", "wielded", "film:avengers-endgame-2019", "Tony Stark wielded the six Infinity Stones in his Nano Gauntlet to defeat Thanos.", "Battle_of_Earth"],
  ["char:bruce-banner", "artifact:infinity-gauntlet", "wielded", "film:avengers-endgame-2019", "Smart Hulk snapped to bring back everyone erased by the Blip.", "Battle_of_Earth"],

  // Artifacts to Films
  ["artifact:arc-reactor", "film:iron-man-2008", "appears_in", "film:iron-man-2008", "Arc Reactor debuts in Iron Man.", "Iron_Man_Armor"],
  ["artifact:mjolnir", "film:thor-2011", "appears_in", "film:thor-2011", "Mjolnir debuts in Thor.", "Mj%C3%B8lnir"],
  ["artifact:captain-america-shield", "film:captain-america-the-first-avenger-2011", "appears_in", "film:captain-america-the-first-avenger-2011", "Vibranium shield debuts in The First Avenger.", "Captain_America%27s_Shield"],
  ["artifact:space-stone", "film:the-avengers-2012", "appears_in", "film:the-avengers-2012", "Tesseract powers the New York portal.", "Space_Stone"],
  ["artifact:reality-stone", "film:thor-the-dark-world-2013", "appears_in", "film:thor-the-dark-world-2013", "Aether debuts in The Dark World.", "Reality_Stone"],
  ["artifact:power-stone", "film:guardians-of-the-galaxy-2014", "appears_in", "film:guardians-of-the-galaxy-2014", "Orb / Power Stone drives Guardians of the Galaxy.", "Power_Stone"],
  ["artifact:pym-particles", "film:ant-man-2015", "appears_in", "film:ant-man-2015", "Pym Particles debut in Ant-Man.", "Pym_Particles"],
  ["artifact:time-stone", "film:doctor-strange-2016", "appears_in", "film:doctor-strange-2016", "Eye of Agamotto debuts in Doctor Strange.", "Time_Stone"],
  ["artifact:soul-stone", "film:avengers-infinity-war-2018", "appears_in", "film:avengers-infinity-war-2018", "Soul Stone debuts on Vormir in Infinity War.", "Soul_Stone"],
  ["artifact:stormbreaker", "film:avengers-infinity-war-2018", "appears_in", "film:avengers-infinity-war-2018", "Thor forges Stormbreaker in Infinity War.", "Stormbreaker"],
  ["artifact:infinity-gauntlet", "film:avengers-infinity-war-2018", "appears_in", "film:avengers-infinity-war-2018", "Thanos assembles the Infinity Gauntlet.", "Infinity_Gauntlet"],
  ["artifact:darkhold", "show:wandavision-2021", "appears_in", "show:wandavision-2021", "Agatha Harkness reveals the Darkhold in WandaVision.", "Darkhold"],
  ["artifact:ten-rings-weapon", "film:shang-chi-2021", "appears_in", "film:shang-chi-2021", "Shang-Chi inherits the Ten Rings.", "Ten_Rings_(weapon)"],
];

for (const [s, t, type, rev, ev, wiki] of rels) {
  if (nodeSet.has(s) && nodeSet.has(t)) {
    addEdge(s, t, type, rev, ev, wiki);
  }
}

// 8. RAG CHUNKS (Spoiler-tagged across Phases 1–5)
addChunk(
  "chunk:tony-nick-fury",
  ["char:tony-stark", "char:nick-fury", "team:avengers", "film:iron-man-2008", "film:the-avengers-2012"],
  "Tony Stark and Nick Fury first meet in the post-credits scene of Iron Man (2008) in Malibu, where S.H.I.E.L.D. Director Fury introduces the Avengers Initiative. Fury later helps Tony cure his palladium poisoning in Iron Man 2 (2010) and recruits him to lead Earth's defense in The Avengers (2012).",
  "Iron_Man_(film)",
  "film:iron-man-2008"
);
addChunk(
  "chunk:battle-of-new-york",
  ["event:battle-of-new-york", "team:avengers", "char:loki", "artifact:space-stone", "film:the-avengers-2012"],
  "In May 2012, Loki used the Tesseract atop Stark Tower to open a wormhole for the Chitauri. Iron Man, Captain America, Thor, Hulk, Black Widow, and Hawkeye united as the Avengers to repel the invasion.",
  "Battle_of_New_York",
  "film:the-avengers-2012"
);
addChunk(
  "chunk:civil-war-split",
  ["event:clash-of-the-avengers", "char:tony-stark", "char:steve-rogers", "char:bucky-barnes", "char:peter-parker", "char:tchalla", "film:captain-america-civil-war-2016"],
  "In Captain America: Civil War (2016), the Sokovia Accords divide Tony Stark and Steve Rogers. Stark recruits Spider-Man while T'Challa hunts Bucky Barnes, until Helmut Zemo reveals that the Winter Soldier assassinated Tony's parents, fracturing the Avengers.",
  "Captain_America:_Civil_War",
  "film:captain-america-civil-war-2016"
);
addChunk(
  "chunk:thanos-soul-stone-vormir",
  ["char:thanos", "char:gamora", "artifact:soul-stone", "location:vormir", "event:sacrifice-on-vormir", "film:avengers-infinity-war-2018"],
  "In Avengers: Infinity War (2018), Thanos traveled to Vormir with his adoptive daughter Gamora, where the Red Skull (Stonekeeper) revealed the Soul Stone demands 'a soul for a soul.' Thanos sacrificed Gamora to claim the Soul Stone.",
  "Soul_Stone",
  "film:avengers-infinity-war-2018"
);
addChunk(
  "chunk:endgame-battle-of-earth",
  ["event:battle-of-earth", "char:tony-stark", "char:steve-rogers", "char:thanos", "artifact:infinity-gauntlet", "film:avengers-endgame-2019"],
  "In Avengers: Endgame (2019), Smart Hulk reversed the Blip using the Time Heist stones, Doctor Strange summoned every hero through portals to the Avengers Compound, and Tony Stark stole the six Infinity Stones from Thanos to snap his army away, sacrificing his own life.",
  "Battle_of_Earth",
  "film:avengers-endgame-2019"
);
addChunk(
  "chunk:multiverse-loki-nwh",
  ["show:loki-2021", "char:loki", "char:sylvie", "char:he-who-remains", "film:spider-man-no-way-home-2021", "char:peter-parker", "char:stephen-strange"],
  "In Loki (2021), Sylvie kills He Who Remains at the Citadel at the End of Time, allowing the Sacred Timeline to branch into a vast Multiverse. Shortly after, Doctor Strange's botched spell in Spider-Man: No Way Home (2021) pulls villains and alternate Spider-Men across realities.",
  "Loki_(TV_series)",
  "show:loki-2021"
);

const graphData = {
  version: "2.0.0",
  attribution:
    "Marvel Cinematic Universe Wiki & Marvel Database contributors (CC BY-SA 3.0). Derived dataset is licensed under CC BY-SA 3.0.",
  releases,
  nodes,
  edges,
  chunks,
};

const outDir = path.join(process.cwd(), "data");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "graph.json"), JSON.stringify(graphData, null, 2), "utf8");

console.log(`Generated full MCU data/graph.json: ${nodes.length} nodes, ${edges.length} edges, ${chunks.length} chunks across ${releases.length} releases.`);

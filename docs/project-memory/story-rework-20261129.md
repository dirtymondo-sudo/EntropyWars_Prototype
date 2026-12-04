---
name: story-rework-20261129
description: 11-29 story rework (outside critique + mondo's Cosmic Game notes); canon from 3 rounds of his answers (no Blue Beam, Illuminati bunkers, election, Interface), what is still open, how to reach the live board
metadata:
  type: project
  modified: 2026-11-29T16:57:11.041Z
---
(thread in the owner project). Doc (changes + open items only): https://claude.ai/artifact/PRqBLF7T56oZunRssHg5Yh. Backups: /mnt/project-files/story-web-backups/story-web_2026-11-29T1625Z.json (before anything), ...T1655Z.json (before round 3). All below is LIVE in planner + Relationship Web + timeline.

HIS canon (lore lo_game / lo_legion / lo_angels / lo_galactic):
- The Cosmic Game: cosmic souls play in physical reality; commandments = rule book. Forgetting is natural + consensual; the trap makes it forced (no chance to remember and choose to play again).
- The Legion: barred from the game, back doors + brief avatars, gifts / cheat codes, farm loosh. The DEMIURGE is one of them, basically Satan; Dorian is his antichrist.
- Angels protect the game, never interfere. Draconians + Nordics = players who still know they are cosmic souls; NOT the fallen angels (old stories mistook them). Earth Nordics hide their loosh farming from the Galactic Federation.
- BARBARELLA = Federation agent chasing the Black Goo; Santa intercepts her call, you break her out at the North Pole, she calls the fleet -> Sky War. "Princess from the future" REMOVED.
- Dorian: the burning of his daughter's living reality comes FIRST and is why he joins the Backdoor Network.
- Janus orders Locke to terminate you; FIGHT LOCKE BEFORE JANUS. The sentence = "Nothing good comes without suffering for it."
- NO BLUE BEAM (removed everywhere 16:53Z). Instead the ILLUMINATI GO INTO HIDING UNDERGROUND IN THEIR BUNKERS (quest q_d24_bluebeam renamed "The Illuminati go underground", id kept; steps + boss my draft).
- THE ELECTION side arc (q_c4_election, fact f_election): help the male or the female Politician. Female Politician = his rival, maybe secretly a Reptilian; both serve the Illuminati and genuinely dislike each other. The Quarterback's revenge leads up to it: "he snipes one of them with a perfect pass".
- THE INTERFACE (node c1129iface, in Ghosts in the Machine): "either in the DUMB being experimented on or in Katana Bay, maybe the Mad Scientist's daughter that he is sacrificing for the creation of AI". Her role (the AI speaks through her) = my suggestion.
- Chapters renamed Beneath the Veil / Ghosts in the Machine; Ch 2 merged 8 -> 6 quests; no entropy index.

From the critique, in: black cubes worldwide = Saturn's repairs (lo_cubes); lo_veil, lo_wars, lo_daughter (c1129dtr); Ch 12 parents' truth before the Dorian fight.

17:10Z: one bunker = an old one he remembers under a mansion at the ESTATE, connecting to the Cavern (not in today's build). NEW main quest q_c8_vatican: DOOR detects a door at the Vatican, the Pope traps you in the Catacombs, fight down to Hell, meet the Demon Princess; Hell Opens boss = the Overlord "I guess" or the Demon Princess. QB hits the candidate you do or don't endorse, "depending on what happens".

STILL OPEN (he said "idk" or not answered yet): why the Pope traps you, Overlord vs Demon Princess; what each winner changes; Janus's reason; ending labels; Bug Colony / Ice Queen / Arthur's hunt endings.

FEEDBACK: once he answers a question, take it OUT of the doc's question list (he was annoyed they stayed).

**Reaching the live board:** GET https://entropywars-prototype.onrender.com/api/story-web with header x-web-key (he gave the password in chat 11-29; never store it, ask him), POST /api/story-web/doc {path, data} whole doc. No password: Cloudflare D1 tool, db `entropy-wars`, table `story_web_docs`, guarded json_set. ALWAYS set the doc's `t` to now (ms) or his open page overwrites it. Never touch `boards/story_flow`. Related [[story-source-of-truth]] [[outside-ai-plan-20261125]] [[story-mystery-restraint]].

// Every generated image: its prompt and where each cell goes. Jokers 01-16 of a family share a sheet.
const COLOURS = { SHO: 'cyan', PLA: 'green', BRI: 'orange', FIG: 'red', RAC: 'yellow', PUZ: 'purple', DUN: 'gold', PIN: 'silver' };

const STYLE = 'Style: painted 1980s arcade cabinet side art, bold airbrushed shapes, strong rim light, deep navy and purple shadows, slightly spooky and funny.';
const ORIGINAL = "All characters are completely original and don't resemble any existing game, film or cartoon character. No text, letters, numbers, logos, card borders or labels.";

const NO_HEROES = ' Nobody wears a headband or a karate or judo jacket, and nobody may resemble a hero of any fighting game.';

const PORTRAITS = {
  PLA: ['platformers', [
    'a small scruffy kid in enormous glowing sneakers, skidding to a heroic stop',
    'a lanky courier in huge boots sprinting up floating neon steps',
    'a short squat miner with a headlamp crawling under a very low stone beam',
    'a long-legged mountaineer balancing on a narrow high ledge, arms spread',
    'an acrobat frog-girl doing a second somersault in mid air with a puff beneath her feet',
    'a cheerful one-eyed flag-pole creature waving its own pennant',
    'a sleepy old mechanic riding a humming floating platform with a lever',
    'a round bouncy character sitting on a giant coiled spring, launching upward',
    'a heron-like fisherman hopping across lily pads over black water',
    'a showman holding open a secret glowing door full of treasure light',
    'a frantic architect with blueprints and pencils stuck in wild hair, stacking tiny blocks',
    'a stretched-out athlete in a huge leap across a chasm, legs very long',
    'a tired elevator operator in a buttoned uniform pulling a brass lever inside a cage lift',
    'a sheepish late-running rabbit-eared messenger making a desperate jump, clock swinging',
    'a sly moustached mole popping head-first out of a swirling pipe-like portal',
    'a jittery runner in rocket shoes leaving afterimages',
  ]],
  BRI: ['brick breakers', [
    'a wobbly living brick with worried eyes working itself loose from a wall',
    'a magpie-like scavenger clutching glittering stone chips in a sack',
    'a ball-headed bruiser ricocheting off a glowing paddle',
    'a many-legged climbing creature clinging sideways to a brick wall',
    'a cracked ceramic golem holding its own face together',
    'a tidy goblin janitor sweeping rubble with an oversized broom',
    'a stern clipboard-holding foreman stamping a permit, hard hat askew',
    'a burly bricklayer stirring glowing mortar in a small mixer',
    'a skinny daredevil squeezing sideways through a narrow gap between two walls',
    'a clown-like juggler guarding one last shiny steel ball',
    'a grinning demolisher swinging a small wrecking ball on a chain',
    'a lumbering heap of rubble with glowing eyes, growing as stones pile on',
    'a trick-shot sharpshooter watching a ball bounce three times around their head',
    'a glowing capsule-shaped creature cracking open with light spilling out',
    'a fragile stained-glass figure with long fractures, smiling nervously',
    'a triumphant miner raising a lantern amid a completely cleared wall',
  ]],
  FIG: ['fighters', [
    'a lanky freckled boxer with a curly mop of ginger hair and round goggles, snapping a jab with one comically huge glove',
    'a stout grey-haired grandmother brawler in a flowered apron, throwing a blurred flurry of punches with rolling-pin arm guards',
    'a heavy bearded king-like bruiser winding up a huge hooked punch',
    'a tall elderly-queen wrestler with a long silver braid, a small iron tiara and a heavy maroon velvet coronation robe buttoned to the chin, cracking her knuckles, no emblem and no bracelets',
    'a tiny bald dancer-fighter in striped stockings and big boots, delivering a sweeping low kick',
    'two masked wrestling partners slapping hands through ring ropes',
    'a manic ring announcer hammering a brass bell to open the match',
    'an exhausted battered fighter rising as a huge bell tolls behind them',
    'a beloved portly underdog showered in confetti, arms raised',
    'a gruff old corner coach with a towel and stopwatch shouting advice',
    'a smirking dark mirror-image challenger in a hooded robe, pointing',
    'a swaggering champion hoisting an enormous ornate belt',
    'a sweating trainee skipping rope while balancing water buckets',
    'a gigantic judo master flipping a sandbag dummy over one shoulder',
    'a towering woman blacksmith with a shaved head and leather apron, smashing two straw dummies at once with iron gauntlets',
    'a bandaged ghostly boxer glowing as they stand back up',
  ]],
  RAC: ['racers', [
    'a cocky young driver in an oversized helmet holding a number-less pole flag',
    'a meticulous driver polishing goggles beside a spotless gleaming car',
    'a living fuel-gauge robot with a needle face, looking nervously low',
    'a frantic pit mechanic holding four wrenches and two tyres at once',
    'a mud-splattered farm woman driving a rickety truck down a dirt lane',
    'a photographer-racer snapping a huge flash camera as noses cross a line',
    'a daring driver leaning hard through a tight curve, scarf whipping',
    'a sneaky lizard racer tucked into the slipstream, grinning',
    'a starter waving a huge plain green flag, jumping in the air',
    'a grumpy toll-booth keeper troll holding a coin box',
    'a muscular engine-headed driver with flames from exhaust pipes on the shoulders',
    'a mad chemist cradling a fizzing glowing gas canister about to burst',
    'an owlish navigator with maps and a compass shouting directions',
    'a driver spinning their wheels inside a great cloud of tyre smoke',
    'a calm night driver lit only by dashboard glow and headlights',
    'a surfer-like racer riding the wake of air behind a huge truck',
  ]],
  PUZ: ['puzzlers', [
    'a chubby carpenter-like sprite fitting two pairs of glowing blocks together',
    'a house-shaped creature holding a missing corner tile',
    'a sharp-eyed cat-person matching identical glowing tiles',
    'a lonely mismatched sock-like creature standing apart and waving',
    'a tiny professor-gnome counting on an abacus with a thought cloud of shapes',
    'a bespectacled clerk surrounded by floating blank crossword squares',
    'a slippery slug-like trickster sliding one square tile in a frame',
    'a girl reflected endlessly in mirrored maze walls',
    'a neat butler carefully straightening a perfect tower of cards',
    'a floating open book with eyes and a ribbon tongue, whispering a secret',
    'a four-armed puzzle artisan holding four interlocking pieces',
    'a half-light half-dark two-faced jester split down the middle',
    'a dizzy acrobat spinning a giant curved puzzle piece upside down',
    'a smug craftsman sliding the final gem perfectly into its socket',
    'a wild shape-shifting block creature with every colour swirling across it',
    'twin architects sharing one large rolled plan',
  ]],
  DUN: ['dungeon crawlers', [
    'a stout dwarf-like adventurer holding up a flaming torch in a stone corridor',
    'a smiling translucent slime with coins floating inside it',
    'a sly cat merchant in a turban offering a fan of wares',
    'a gleeful imp dragging a bulging loot sack',
    'a toothy treasure chest wrapped in chains and a big padlock',
    'a nervous alchemist apprentice sipping a bubbling vial, ears steaming',
    'a mole cartographer scribbling on a huge parchment with a quill',
    'a dented skeleton knight brandishing a badly rusted sword',
    'a hunched pale bookkeeper dragging an enormous chained ledger',
    'a grinning goblin showing off one giant golden tooth',
    'a fat miser lizard lying on a mountain of coins',
    'a witch brewing many potions in a cauldron, bottles orbiting',
    'a small carved stone idol with glowing sinister eyes',
    'a knight holding a shield made of long curling paper receipts',
    'a lanky jailer jingling an enormous ring of ornate keys',
    'a shady pawnbroker examining a relic through a jeweller loupe',
  ]],
  PIN: ['pinball', [
    'a jittery alarm-faced figure tilting sharply with warning lights',
    'a cheerful woman in a dome-shaped bumper dress bouncing sparks off her hips',
    'a lucky gambler with a flipper for an arm, winking, clover pin',
    'an archer with a silver ball nocked in a slingshot, one eye closed',
    'a plumber-like gatekeeper creature blocking a drain hole with a net',
    'a liquid chrome humanoid rolling into the shape of a ball',
    'a squat vending creature with a slot mouth swallowing a coin',
    'a carnival barker holding up a glowing paper ticket stub',
    'a cheeky second-chance ghost holding an extra silver ball',
    'a robot bellhop striking hanging chimes with little mallets',
    'a mischievous engineer soldering an oversized flipper with dice on it',
    'an octopus juggling many silver balls at once',
    'a wild-haired electrician crackling with arcs of electricity',
    'a top-hatted counter with rolling blank number drums for a belly',
    'a hopeful old woman scratching a shiny card with a huge coin',
    'a magnet-headed tinkerer pulling tools and metal towards them',
  ]],
};

const LAST_ROWS = {
  9: ['SHO', 'PLA', 'BRI', 'FIG'],
  10: ['RAC', 'PUZ', 'DUN', 'PIN'],
};
const LAST = {
  SHO: ['a dashing ace pilot in a gleaming flight suit with a winged helmet', 'a colossal matronly alien mothership creature with windows and docked little ships', 'a grim bomb-disposal officer cradling a huge glowing bomb', 'Commander Vesper, a stern silver-haired starfleet commander with an eyepatch and high collar, surrounded by gold light'],
  PLA: ['an explorer unrolling a vast glowing map with tiny islands', 'a queen whose towering crown is a floating castle in clouds', 'a layered figure whose overlapping copies slide in depth like stacked stage scenery, green glow', 'Pip, a tiny determined climber with a rope and pick, scaling upward forever, surrounded by gold light'],
  BRI: ['a proud little living brick standing completely alone on an empty cleared wall, holding a tiny sword', 'a massive blank stone wall-giant with one glowing eye', 'a helmeted wrecker with a hammer smashing through a barrier', 'Krill, a burly shrimp-like vault breaker in heavy armour cracking a vault door, surrounded by gold light'],
  FIG: ['a serene flawless fighter in a spotless white robe, one hand raised', 'a wind-up tin boxing automaton with a big key in its back, arms spinning in an endless circle of punches', 'a huge muscular boxer with a sparkling glass chin', 'Grandmaster Oru, an ancient long-bearded martial arts master floating cross-legged, surrounded by gold light'],
  RAC: ['a single-minded racer with one giant lap stopwatch, pedal to the floor', 'a driver whose face glows red with a redlining engine behind', 'a translucent phantom racer overtaking their own echo', 'Zola Redshift, a fearless woman racer with streaming red hair and a starry helmet, surrounded by gold light'],
  PUZ: ['a triumphant scholar raising a fully solved glowing cube', 'a faceless figure with a puzzle-piece-shaped hole in their chest holding the piece', 'a tall locksmith holding an ornate skeleton key', 'Professor Quill, an elderly porcupine professor with a feather pen rewriting a floating card, surrounded by gold light'],
  DUN: ['a proud little dragon curled on its hoard', 'a treasure chest creature mid-transformation imitating a knight', 'a cloaked market smuggler opening a coat full of glowing contraband', 'Umbra, a shadowy queen with a dark crown before a giant vault, surrounded by gold light'],
  PIN: ['a showman wizard in a star robe with silver balls orbiting a staff', 'a gambler flipping a huge coin with two faces, half grinning half horrified', 'a dark astronomer holding a swirling silver gravity sphere', 'Fortuna, the Silver Queen, a radiant woman of chrome with a spinning wheel halo, surrounded by gold light'],
};

const BOSSES = [
  ['frozenFist', 'a frost-covered cabinet with a huge ice fist bursting from the screen'],
  ['blackout', 'a cabinet swallowed in darkness with only two eyes and a snuffed club-shaped lamp'],
  ['heartbreaker', 'a sultry cabinet snapping a glowing pink heart in two'],
  ['graveDigger', 'a mossy tombstone-shaped cabinet with a shovel arm'],
  ['jewelThief', 'a masked cabinet with sneaky gloved hands stealing gems'],
  ['coinEater', 'a cabinet with a huge toothy coin-slot mouth devouring coins'],
  ['clawMachine', 'a haunted crane game with a sinister metal claw'],
  ['fiveLanes', 'a racing cabinet with five glowing lanes pouring from its screen like tongues'],
  ['bigWall', 'an enormous brick-armoured cabinet towering like a fortress'],
  ['fogMachine', 'a cabinet wheezing thick eerie fog from vents'],
  ['dryTank', 'a parched cracked cabinet with an empty fuel pump nozzle'],
  ['halfPower', 'a cabinet split in two, half lit and half dead, with a frayed battery'],
  ['noRepeats', 'a stern cabinet crossing its cable arms, one finger wagging'],
  ['oneTrack', 'a cabinet with a single staring eye and a single rail track into its screen'],
  ['maskOff', 'a cabinet holding torn porcelain masks, its own face blank'],
  ['downgrade', 'a melting rusting cabinet drooping downward'],
  ['cutCable', 'a cabinet with giant scissors snipping sparking cables'],
  ['suddenDeath', 'a skull-faced cabinet holding one last hourglass'],
  ['landlord', 'a gigantic greedy landlord figure fused with a cabinet, huge key ring and cigar smoke'],
  ['staticQueen', 'a crowned queen made of television static rising from a screen'],
  ['shuffler', 'a many-handed cabinet shuffling blank cards in a whirlwind'],
  ['deadPixel', 'a dead black cabinet with one blinding stuck pixel as an eye'],
  ['ironClaw', 'a heavy armoured cabinet with a colossal iron claw'],
  ['lastMachine', 'a towering ancient mother-cabinet assembled from all the others'],
];

const CHEATS = [
  ['replay', 'a looping arrow made of glowing cassette tape'], ['luckyStart', 'a horseshoe with a glowing four-leaf clover'],
  ['libraryCard', 'a stack of glowing old manuals with a ribbon'], ['powerUp', 'a crackling lightning battery'],
  ['cheatSheet', 'a fan of crumpled secret notes with glowing scribble shapes'], ['bodyArmour', 'a chunky riveted chest plate'],
  ['shapeshift', 'a rainbow mask morphing its shape'], ['ironWill', 'a clenched steel gauntlet'],
  ['crystalMode', 'a luminous fragile crystal'], ['doubleUp', 'two towers of glowing coins mirroring each other'],
  ['spinWheel', 'a spinning neon fortune wheel'], ['rankUp', 'a golden staircase with an upward burst of light'],
  ['deleteCards', 'a hungry trash vortex swallowing blank cards'], ['clone', 'two identical ghostly figures splitting from one'],
  ['cashOut', 'an overflowing cash register drawer of tokens'], ['midas', 'a golden hand turning a blank card to gold'],
  ['junkyard', 'a heap of scrap metal and springs'], ['allDiamonds', 'a burst of blue diamond-shaped gems'],
  ['allClubs', 'a green three-leaf club-shaped topiary glowing'], ['allHearts', 'a cluster of glowing red heart balloons'],
  ['allSpades', 'a black spade-shaped blade wreathed in violet light'], ['newChallenger', 'a mysterious silhouette stepping through a glowing doorway'],
];
const PACKS = [
  ['card', 'a sealed foil booster pouch bursting with blank playing cards'],
  ['code', 'a sealed green foil pouch with a glowing joystick and buttons'],
  ['manual', 'a sealed blue foil pouch wrapping thick books'],
  ['joker', 'a sealed gold and purple foil pouch with a laughing jester mask breaking out'],
  ['glitch', 'a torn magenta pouch leaking corrupted pixels'],
];

const sheet = (lines, cells, subject) => `A sprite sheet of ${lines.length} different ${subject} in an even grid of ${cells}. Every cell is exactly the same size and its illustration fills the cell edge to edge.

${STYLE} Use the attached image as the style reference: match its painting style, lighting and finish, but draw entirely different subjects.`;
const list = (lines) => `The subjects, left to right and top to bottom:\n${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
const id = (fam, n) => `jokers/${fam}-${String(n).padStart(2, '0')}`;
const card = [256, 384];

export const SHEETS = [];
Object.entries(PORTRAITS).forEach(([fam, [name, lines]], i) => {
  SHEETS.push({
    name: `sheet-${String(i + 2).padStart(2, '0')}-${name.replaceAll(' ', '-')}`, cols: 4, rows: 4, size: card, pixels: '1024x1536',
    outputs: lines.map((_, n) => id(fam, n + 1)),
    prompt: `${sheet(lines, '4 columns and 4 rows', 'character portraits')} Each character is centred, seen from the waist up, with a clear silhouette. Main accent colour: ${COLOURS[fam]}.${fam === 'FIG' ? NO_HEROES : ''}\n\n${ORIGINAL}\n\n${list(lines)}`,
  });
});
for (const [number, fams] of Object.entries(LAST_ROWS)) {
  const lines = fams.flatMap((f) => LAST[f]);
  SHEETS.push({
    name: `sheet-${String(number).padStart(2, '0')}-rares-${number}`, cols: 4, rows: 4, size: card, pixels: '1024x1536',
    // Joker numbers in cell order. Puzzlers were drawn as Grand Solution (19) first, Master Key (17) third.
    outputs: fams.flatMap((f) => (f === 'PUZ' ? [19, 18, 17, 20] : [17, 18, 19, 20]).map((n) => id(f, n))),
    prompt: `${sheet(lines, '4 columns and 4 rows', 'character portraits')} Each character is centred, seen from the waist up, with a clear silhouette. Accent colour by row: ${fams.map((f, i) => `row ${i + 1} ${COLOURS[f]}`).join(', ')}. The fourth character of each row also has gold light.${NO_HEROES}\n\n${ORIGINAL}\n\n${list(lines)}`,
  });
}
[BOSSES.slice(0, 12), BOSSES.slice(12)].forEach((group, i) => {
  const lines = group.map((b) => b[1]);
  SHEETS.push({
    name: `sheet-${11 + i}-bosses`, cols: 4, rows: 3, size: [320, 288], pixels: '1536x1024',
    outputs: group.map((b) => `bosses/${b[0]}`),
    prompt: `${sheet(lines, '4 columns and 3 rows', 'possessed haunted arcade cabinets')} Each cabinet is centred, menacing and funny, with a clear silhouette. Accent colours: red and amber.\n\n${ORIGINAL}\n\n${list(lines)}`,
  });
});
const items = [...CHEATS.map((c) => [`items/${c[0]}`, c[1]]), ...PACKS.map((p) => [`packs/${p[0]}`, p[1]])];
[items.slice(0, 16), items.slice(16)].forEach((group, i) => {
  // The second sheet is padded to 16 cells; the spare ones are not used.
  const spare = ['a cracked glowing circuit board', 'a floating glitched skull of pixels', 'an overheating arcade fuse', 'a warped neon key', 'a flickering broken joystick'];
  const lines = [...group.map((g) => g[1]), ...spare.slice(0, 16 - group.length)];
  SHEETS.push({
    name: `sheet-${13 + i}-items`, cols: 4, rows: 4, size: card, pixels: '1024x1536',
    outputs: group.map((g) => g[0]),
    prompt: `${sheet(lines, '4 columns and 4 rows', 'object illustrations')} Each cell shows one object, large and centred, with a clear silhouette. Accent colours: teal and amber.\n\n${ORIGINAL}\n\n${list(lines)}`,
  });
});
const background = (name, scene) => ({
  name: `bg-${name}`, cols: 1, rows: 1, size: [1536, 1024], pixels: '1536x1024', quality: 0.72,
  outputs: [`backgrounds/${name}`],
  prompt: `One wide background painting for a game screen. ${scene}\n\n${STYLE} Use the attached image only as a style reference. No characters in the foreground. No text, letters, numbers, logos or labels.`,
});
SHEETS.push(
  background('title', 'A haunted 1980s arcade after closing time: two rows of glowing cabinets receding into the dark, neon light on a patterned carpet, one cabinet screen glowing ominously at the far end. The centre stays calm and dark so a title can sit on it.'),
  background('play', 'A very dark, low-contrast view of an arcade interior at night, out of focus, deep navy and purple with faint warm amber screen glow only at the edges. It must stay quiet so bright playing cards and white text are easy to read on top.'),
  background('shop', 'A dim arcade prize counter at night with shelves of mysterious prizes and warm amber lamps, soft focus, dark and low-contrast so cards and white text are easy to read on top.'),
);

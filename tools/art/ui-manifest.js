// Interface art. `trim` pieces are cut out of a transparent sheet and cropped to their own outline.
// `max` is the longest side of the saved piece.
const STYLE = 'Style: painted 1980s arcade cabinet hardware and side art, dark navy lacquer, brass and neon trim, bold airbrushed shapes, strong rim light, slightly spooky.';
const NOTEXT = 'No text, letters, numbers, logos or labels anywhere. Everything is original.';
const REF = 'Use the attached image only as a style reference; draw entirely different subjects.';

const prompt = (cols, rows, lines, rules) => `A sprite sheet of game interface pieces in an exact even grid of ${cols} columns and ${rows} rows. ${rules}

${STYLE} ${REF}
${NOTEXT}

The pieces, left to right and top to bottom:
${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;

const CLEAR = 'The background is genuinely transparent (alpha channel), including between pieces. Each piece sits alone, centred in its cell, with a clear transparent margin all round so no piece touches another.';

function sheet(name, cols, rows, pixels, entries, rules, extra = {}) {
  return {
    name, cols, rows, pixels, size: [256, 384], trim: true, max: 256, ...extra,
    outputs: entries.map((e) => e[0]),
    prompt: prompt(cols, rows, entries.map((e) => e[1]), rules),
  };
}

const plate = (what) => `${what}; a perfectly straight rectangle seen exactly from the front, with a thin ornate border of even thickness, small corner details only, and a completely plain flat empty centre`;

export const UI_SHEETS = [
  sheet('ui-icons', 4, 4, '1024x1024', [
    ['suits/S', 'a glossy playing-card spade symbol, very dark navy, simple bold shape'],
    ['suits/H', 'a glossy playing-card heart symbol, crimson red, simple bold shape'],
    ['suits/D', 'a glossy playing-card diamond symbol, bright royal blue, simple bold shape'],
    ['suits/C', 'a glossy playing-card club symbol, emerald green, simple bold shape'],
    ['suits/D2', 'a glossy playing-card diamond symbol, crimson red, simple bold shape'],
    ['suits/C2', 'a glossy playing-card club symbol, very dark navy, simple bold shape'],
    ['icons/token', 'a golden arcade token coin with a star stamped on it'],
    ['icons/hand', 'a small gloved hand holding three blank cards'],
    ['icons/discard', 'a small swirl carrying a blank card into a chute'],
    ['icons/stage', 'a small neon arcade cabinet'],
    ['stickers/star', 'a round sticker badge with a bright star'],
    ['stickers/coin', 'a round sticker badge with a gold coin'],
    ['stickers/manual', 'a round sticker badge with a small blue book'],
    ['stickers/code', 'a round sticker badge with a small green joystick'],
    ['ui/knob', 'a round brass slider knob with a red centre, like a joystick ball'],
    ['ui/link', 'a small pair of glowing interlocked rings'],
  ], `${CLEAR} Every piece is a bold simple icon readable at very small size.`, { max: 160 }),
  sheet('ui-panels', 4, 4, '1024x1024', [
    ['ui/side', plate('a tall dark navy side console panel')],
    ['ui/panel', plate('a dark indigo information panel with purple trim')],
    ['ui/tray', plate('a very dark recessed tray with a subtle brass rim')],
    ['ui/dialog', plate('a dark navy dialog window with amber neon trim')],
    ['ui/tooltip', plate('a near-black small note panel with amber trim')],
    ['ui/toast', plate('a dark crimson warning panel with red neon trim')],
    ['ui/round', plate('a dark indigo cabinet marquee panel with dull purple trim')],
    ['ui/roundOn', plate('a dark indigo cabinet marquee panel with glowing amber neon trim')],
    ['ui/roundBoss', plate('a dark maroon panel with glowing red neon trim and tiny skull corners')],
    ['ui/score', plate('a dark score display panel with chrome trim')],
    ['ui/blue', plate('a deep blue glowing number display with chrome trim')],
    ['ui/red', plate('a deep red glowing number display with chrome trim')],
    ['ui/stat', plate('a small dark counter window with brass trim')],
    ['ui/label', plate('a near-black narrow name plate with very thin trim')],
    ['ui/shelf', plate('a dark wooden prize-shop shelf panel with amber lamps at the corners')],
    ['ui/sold', plate('a dark empty slot panel with a faded dashed purple trim')],
  ], `${CLEAR} Every piece is a square panel filling most of its cell.`, { max: 200 }),
  sheet('ui-buttons', 2, 4, '1024x1024', [
    ['ui/btnPrimary', plate('a wide amber-orange arcade push button plate with brass rim')],
    ['ui/btn', plate('a wide purple arcade push button plate with chrome rim')],
    ['ui/btnDanger', plate('a wide crimson arcade push button plate with chrome rim')],
    ['ui/btnOn', plate('a wide bright golden-yellow lit arcade push button plate')],
    ['ui/input', plate('a wide near-black text entry slot with a purple rim')],
    ['ui/track', 'a long thin horizontal brass slider groove, straight, with rounded ends'],
    ['ui/checkOff', 'a small square toggle switch plate, dark and unlit, brass rim'],
    ['ui/checkOn', 'the same small square toggle switch plate, lit bright green with a glowing tick shape'],
  ], `${CLEAR} The first five pieces are wide rectangles about three times wider than tall.`, { max: 360 }),
  sheet('ui-frames', 4, 4, '1024x1536', [
    ['frames/SHO', 'a card frame border in glowing cyan'], ['frames/PLA', 'a card frame border in glowing green'],
    ['frames/BRI', 'a card frame border in glowing orange'], ['frames/FIG', 'a card frame border in glowing red'],
    ['frames/RAC', 'a card frame border in glowing yellow'], ['frames/PUZ', 'a card frame border in glowing purple'],
    ['frames/DUN', 'a card frame border in rich gold'], ['frames/PIN', 'a card frame border in polished silver'],
    ['frames/item', 'a card frame border in teal enamel'], ['frames/manual', 'a card frame border in sky-blue enamel'],
    ['frames/pack', 'a card frame border in amber enamel'], ['frames/neon', 'a card frame border made of hot pink neon tubing'],
    ['frames/holo', 'a card frame border of shimmering rainbow holographic foil'], ['frames/chrome', 'a card frame border of mirror chrome with star glints'],
    ['frames/selected', 'a card frame border of thick blazing golden light'], ['frames/disabled', 'a large rough red painted X cross'],
  ], `${CLEAR} Pieces 1 to 15 are thin rectangular card frames, taller than wide (2:3), with a completely transparent empty centre; the frame is narrow, about one twelfth of the card width, and straight-sided.`, { max: 300 }),
  sheet('ui-faces', 4, 4, '1024x1536', [
    ['faces/plain', 'a clean bright ivory paper card face, almost blank, with a faint thin inner line'],
    ['faces/plated', 'a pale blue brushed metal plate card face with rivets in the corners, light and plain centre'],
    ['faces/charged', 'a pale pink card face with small lightning sparks only at the edges, light and plain centre'],
    ['faces/wild', 'a pale rainbow swirl card face, very light'],
    ['faces/glass', 'a pale icy glass card face with diagonal reflections, very light'],
    ['faces/steel', 'a light silver brushed steel card face, light and plain centre'],
    ['faces/scrap', 'a rusty junk metal card face with screws and patches'],
    ['faces/gold', 'a pale gold leaf card face, light and plain centre'],
    ['faces/lucky', 'a pale mint green card face with tiny clovers only at the edges'],
    ['faces/back', 'an ornate dark purple card back with a symmetrical arcade joystick emblem and amber trim'],
    ['faces/unused1', 'a dark purple card back'], ['faces/unused2', 'a dark purple card back'], ['faces/unused3', 'a dark purple card back'],
    ['faces/unused4', 'a dark purple card back'], ['faces/unused5', 'a dark purple card back'], ['faces/unused6', 'a dark purple card back'],
  ], 'Every cell is completely filled edge to edge by one playing-card surface seen exactly from the front, with no margin. Card faces are light, clean and calm so dark symbols read clearly on them.', { trim: false, size: [256, 384] }),
  sheet('ui-courts', 4, 4, '1024x1536', ['spade dark-navy', 'heart crimson', 'club emerald', 'diamond royal-blue'].flatMap((suit, i) => {
    const s = ['S', 'H', 'C', 'D'][i];
    return [
      [`courts/${s}11`, `a young jester-squire character bust in ${suit} costume`],
      [`courts/${s}12`, `a haughty arcade queen character bust in ${suit} costume with a crown`],
      [`courts/${s}13`, `a bearded arcade king character bust in ${suit} costume with a crown`],
      [`courts/${s}14`, `one large ornate ${suit} ${s === 'S' ? 'spade' : s === 'H' ? 'heart' : s === 'C' ? 'club' : 'diamond'} emblem with neon filigree`],
    ];
  }), `${CLEAR} Each row is one suit. Characters are original, seen from the chest up, bold and readable on a light card.`),
  sheet('ui-manuals', 4, 4, '1024x1536', [
    ['manuals/high', 'an old instruction booklet with one single raised blank card on its cover'],
    ['manuals/pair', 'an instruction booklet with two identical twin gems on its cover'],
    ['manuals/twoPair', 'an instruction booklet with two couples of twin gems on its cover'],
    ['manuals/three', 'an instruction booklet with three identical orbs on its cover'],
    ['manuals/straight', 'an instruction booklet with a rising staircase of blocks on its cover'],
    ['manuals/flush', 'an instruction booklet with a single-colour wave on its cover'],
    ['manuals/fullHouse', 'an instruction booklet with a tiny packed house on its cover'],
    ['manuals/four', 'an instruction booklet with four identical stars on its cover'],
    ['manuals/straightFlush', 'an instruction booklet with a glowing rising staircase of one colour on its cover'],
    ['manuals/five', 'an instruction booklet with five identical flames on its cover'],
    ['manuals/flushHouse', 'an instruction booklet with a tiny house drowned in one colour of light on its cover'],
    ['manuals/flushFive', 'a legendary booklet with five blazing identical crystals on its cover'],
    ['manuals/unused1', 'a closed booklet'], ['manuals/unused2', 'a closed booklet'], ['manuals/unused3', 'a closed booklet'], ['manuals/unused4', 'a closed booklet'],
  ], 'Each cell is a full vertical card illustration filling the cell edge to edge. Every booklet is a different colour and shape of binding.', { trim: false }),
  sheet('ui-cables', 2, 4, '1024x1024', ['cyan', 'green', 'orange', 'red', 'yellow', 'purple', 'gold', 'silver'].map((c, i) => [
    `cables/${['SHO', 'PLA', 'BRI', 'FIG', 'RAC', 'PUZ', 'DUN', 'PIN'][i]}`,
    `one short straight horizontal glowing ${c} power cable with a metal plug at each end`,
  ]), `${CLEAR} Every cable runs perfectly horizontally across most of its cell.`, { floor: 215, max: 360 }),
  {
    name: 'ui-bezel', cols: 1, rows: 1, pixels: '1536x1024', size: [1366, 768], trim: false, quality: 0.8,
    outputs: ['ui/bezel'],
    prompt: `A thin frame for the edge of an old curved CRT arcade screen, seen exactly from the front: a narrow dark rounded-rectangle bezel only along the outer edges, with soft inner shadow, no wider than 3 percent of the image. The whole inside is genuinely transparent (alpha channel). ${STYLE} ${NOTEXT}`,
  },
  {
    name: 'ui-fire', cols: 1, rows: 1, pixels: '1536x1024', size: [480, 320], trim: true, max: 480,
    outputs: ['ui/fire'],
    prompt: `A wide row of stylised orange and yellow flames rising from a flat bottom edge, filling the width, on a genuinely transparent background (alpha channel). ${STYLE} ${REF} ${NOTEXT}`,
  },
];

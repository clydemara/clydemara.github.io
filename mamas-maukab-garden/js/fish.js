'use strict';
// The river: its six parts, and everything that lives there. The hint in the fish book is made from the same facts
// that decide where and when something bites (part and when), so a hint is always true.
const RIVER = { width: 760, from: 8, top: 128, foot: 240, bites: 8, rest: 140 }; // bites: how many fish wait at most. rest: seconds of play until one more comes back
const PARTS = {
  rocks: { to: 128, name: 'the rocks', where: 'by the rocks and the waterfall', cast: 'The water is fast by the rocks.' },
  sand: { to: 252, name: 'the sandy side', where: 'in the clear water by the sand', cast: 'You can see the bottom here.' },
  deep: { to: 386, name: 'the deep water', where: 'in the dark, deep water', cast: 'It is very deep here.' },
  lily: { to: 508, name: 'the lily pads', where: 'around the lily pads', cast: 'It is quiet and shady here.' },
  reeds: { to: 630, name: 'the reeds', where: 'between the tall reeds', cast: 'Something moves between the reeds.' },
  roots: { to: 760, name: 'the mangrove roots', where: 'around the mangrove roots', cast: 'Many small things hide in the roots.' },
};
const partAt = (x) => Object.keys(PARTS).find((k) => x < PARTS[k].to) || 'roots';
// when something comes out. Without one of these it can bite at any time.
const WHEN = {
  rain: { words: 'when it rains', pic: 'ui_w_light', now: () => G.sky.k === 'light' || G.sky.k === 'heavy' },
  sun: { words: 'when the sun is out', pic: 'ui_w_clear', now: () => !G.night && (G.sky.k === 'clear' || G.sky.k === 'hot') },
  hot: { words: 'on a very hot day', pic: 'ui_w_hot', now: () => !G.night && G.sky.k === 'hot' },
  cloud: { words: 'when it is cloudy', pic: 'ui_w_cloudy', now: () => G.sky.k === 'cloudy' },
  wind: { words: 'when the wind blows', pic: 'ui_w_wind', now: () => G.sky.k === 'wind' },
  eve: { words: 'in the evening. Tap the moon', pic: 'ui_moon', now: () => G.night },
};
// chance: how often it bites next to the others in the same part. hard: 1 easy to 5 very hard. cm: its usual full size.
const FISH = {
  pleco: { name: 'sucker catfish', part: 'rocks', chance: 10, pay: 2, hard: 1, way: 'dip', cm: 40, fact: 'It eats the green slime off stones all day.' },
  rivercrab: { name: 'river crab', part: 'rocks', chance: 10, pay: 3, hard: 2, way: 'net', cm: 8, fact: 'Unlike most crabs, it lives in fresh water all its life.' },
  clownloach: { name: 'clown loach', part: 'rocks', when: 'rain', chance: 6, pay: 5, hard: 2, way: 'match', cm: 25, fact: 'It can make little clicking sounds.' },
  crayfish: { name: 'crayfish', part: 'rocks', when: 'cloud', chance: 6, pay: 5, hard: 2, way: 'net', cm: 15, fact: 'It swims backwards when it gets a fright.' },
  riverprawn: { name: 'giant river prawn', part: 'rocks', when: 'eve', chance: 4, pay: 9, hard: 3, way: 'net', cm: 30, fact: 'Udang galah. Its blue arms grow longer than its body.' },
  goby: { name: 'marble goby', part: 'rocks', when: 'eve', chance: 3, pay: 12, hard: 3, way: 'bar', cm: 45, fact: 'Ketutu. It hardly moves, and it is one of the dearest fish to eat.' },
  fireeel: { name: 'fire eel', part: 'rocks', when: 'rain', chance: 3, pay: 11, hard: 4, way: 'order', cm: 80, fact: 'The red marks on its side look like little flames.' },
  mahseer: { name: 'mahseer', part: 'rocks', chance: 1.6, pay: 22, hard: 5, way: 'reel', cm: 70, fact: 'Kelah, or pelian in Sabah. It loves clean, fast water.' },
  guppy: { name: 'guppy', part: 'sand', chance: 10, pay: 1, hard: 1, way: 'match', cm: 4, fact: 'Mother guppies give birth to tiny live babies.' },
  spiresnail: { name: 'trumpet snail', part: 'sand', chance: 10, pay: 1, hard: 1, way: 'pairs', cm: 4, fact: 'It digs through the sand all day long.' },
  tilapia: { name: 'tilapia', part: 'sand', chance: 10, pay: 3, hard: 1, way: 'dip', cm: 35, fact: 'The mother keeps her babies safe inside her mouth.' },
  mussel: { name: 'river mussel', part: 'sand', chance: 7, pay: 2, hard: 2, way: 'pairs', cm: 12, fact: 'It cleans the water while it eats.' },
  silverbarb: { name: 'silver barb', part: 'sand', chance: 8, pay: 3, hard: 2, way: 'ring', cm: 32, fact: 'Lampam. It mostly eats leaves and water plants.' },
  kuhli: { name: 'kuhli loach', part: 'sand', when: 'eve', chance: 6, pay: 4, hard: 2, way: 'match', cm: 10, fact: 'It looks like a tiny striped snake, and hides in the sand by day.' },
  needlefish: { name: 'needlefish', part: 'sand', when: 'wind', chance: 5, pay: 7, hard: 3, way: 'ring', cm: 35, fact: 'Its long jaws are full of very small teeth.' },
  stingray: { name: 'river stingray', part: 'sand', when: 'hot', chance: 3, pay: 18, hard: 4, way: 'reel', cm: 90, fact: 'It hides flat under the sand with only its eyes showing.' },
  terrapin: { name: 'river terrapin', part: 'sand', when: 'eve', chance: 1.4, pay: 24, hard: 4, way: 'bubbles', cm: 55, fact: 'Tuntung. It climbs onto sandy banks to lay its eggs.' },
  carp: { name: 'carp', part: 'deep', chance: 9, pay: 5, hard: 2, way: 'ring', cm: 65, fact: 'It can taste with the whiskers beside its mouth.' },
  patin: { name: 'patin', part: 'deep', chance: 9, pay: 5, hard: 2, way: 'reel', cm: 90, fact: 'A favourite for patin tempoyak.' },
  glasscat: { name: 'glass catfish', part: 'deep', when: 'cloud', chance: 6, pay: 4, hard: 2, way: 'match', cm: 12, fact: 'You can see its bones right through its skin.' },
  featherback: { name: 'featherback', part: 'deep', when: 'cloud', chance: 4, pay: 10, hard: 3, way: 'bar', cm: 70, fact: 'Belida. Its long fin moves like a ribbon.' },
  koi: { name: 'koi', part: 'deep', when: 'sun', chance: 3, pay: 14, hard: 3, way: 'ring', cm: 60, fact: 'A koi can learn to eat from your hand.' },
  softshell: { name: 'softshell turtle', part: 'deep', when: 'sun', chance: 3, pay: 13, hard: 3, way: 'bubbles', cm: 45, fact: 'Labi-labi. It uses its long nose like a snorkel.' },
  marbledeel: { name: 'marbled eel', part: 'deep', when: 'eve', chance: 2, pay: 18, hard: 4, way: 'order', cm: 110, fact: 'It swims all the way to the deep sea to lay its eggs.' },
  toman: { name: 'giant snakehead', part: 'deep', when: 'hot', chance: 2, pay: 20, hard: 5, way: 'reel', cm: 100, fact: 'Toman. Both parents guard their bright red babies.' },
  tapah: { name: 'tapah', part: 'deep', when: 'rain', chance: 1, pay: 32, hard: 5, way: 'reel', cm: 150, fact: 'One of the biggest fish in our rivers. It can be as long as a person.' },
  harlequin: { name: 'harlequin rasbora', part: 'lily', chance: 10, pay: 1, hard: 1, way: 'match', cm: 5, fact: 'It always swims in a group, in shady water.' },
  shrimp: { name: 'glass shrimp', part: 'lily', chance: 10, pay: 1, hard: 1, way: 'net', cm: 4, fact: 'It is so clear that you can see what it ate.' },
  betta: { name: 'fighting fish', part: 'lily', chance: 7, pay: 4, hard: 2, way: 'match', cm: 6, fact: 'Ikan laga. The father guards the eggs in a nest of bubbles.' },
  kissing: { name: 'kissing gourami', part: 'lily', chance: 8, pay: 4, hard: 2, way: 'dip', cm: 25, fact: 'They press their lips together to argue, not to kiss.' },
  slider: { name: 'pond slider', part: 'lily', when: 'sun', chance: 5, pay: 7, hard: 2, way: 'bubbles', cm: 26, fact: 'It loves to lie in the sun on a log.' },
  goldfish: { name: 'goldfish', part: 'lily', when: 'sun', chance: 3, pay: 9, hard: 3, way: 'ring', cm: 18, fact: 'A goldfish can live for more than ten years.' },
  boxturtle: { name: 'box turtle', part: 'lily', when: 'rain', chance: 3, pay: 12, hard: 3, way: 'bubbles', cm: 20, fact: 'It can shut its shell like a box.' },
  giantgourami: { name: 'giant gourami', part: 'lily', when: 'wind', chance: 3, pay: 14, hard: 4, way: 'reel', cm: 60, fact: 'Kaloi. It builds a round nest out of water plants.' },
  arowana: { name: 'arowana', part: 'lily', when: 'eve', chance: 1, pay: 30, hard: 5, way: 'bar', cm: 80, fact: 'It leaps out of the water to catch insects.' },
  gouramy: { name: 'snakeskin gourami', part: 'reeds', chance: 10, pay: 3, hard: 1, way: 'dip', cm: 18, fact: 'Sepat. It comes up to the top to breathe air.' },
  applesnail: { name: 'apple snail', part: 'reeds', chance: 10, pay: 1, hard: 1, way: 'pairs', cm: 6, fact: 'It leaves bright pink eggs on the reeds above the water.' },
  tigerbarb: { name: 'tiger barb', part: 'reeds', chance: 9, pay: 2, hard: 2, way: 'match', cm: 7, fact: 'It likes to nip the tails of slow fish.' },
  snakehead: { name: 'snakehead', part: 'reeds', chance: 6, pay: 7, hard: 3, way: 'bar', cm: 60, fact: 'Haruan. Many people cook it as a soup after an operation.' },
  perch: { name: 'climbing perch', part: 'reeds', when: 'rain', chance: 6, pay: 5, hard: 2, way: 'dip', cm: 20, fact: 'Puyu. It can walk over wet land to find a new pond.' },
  catfish: { name: 'walking catfish', part: 'reeds', when: 'eve', chance: 6, pay: 6, hard: 3, way: 'ring', cm: 40, fact: 'Keli. It feels its way in the dark with eight whiskers.' },
  swampeel: { name: 'swamp eel', part: 'reeds', when: 'eve', chance: 4, pay: 9, hard: 3, way: 'order', cm: 60, fact: 'Belut. It starts life as a female and can turn into a male.' },
  bumblebee: { name: 'bumblebee goby', part: 'roots', chance: 10, pay: 1, hard: 1, way: 'match', cm: 4, fact: 'It has stripes like a bee, and is smaller than your thumb.' },
  mudskipper: { name: 'mudskipper', part: 'roots', chance: 9, pay: 3, hard: 2, way: 'bar', cm: 20, fact: 'A fish that walks on mud and breathes through its wet skin.' },
  puffer: { name: 'puffer fish', part: 'roots', chance: 6, pay: 5, hard: 2, way: 'match', cm: 12, fact: 'It blows itself up like a ball when it is scared. Never eat one.' },
  fiddler: { name: 'fiddler crab', part: 'roots', when: 'sun', chance: 8, pay: 3, hard: 2, way: 'net', cm: 4, fact: 'The male waves one big claw to say hello.' },
  archer: { name: 'archer fish', part: 'roots', when: 'sun', chance: 5, pay: 7, hard: 3, way: 'ring', cm: 25, fact: 'Sumpit. It shoots water to knock insects off the leaves.' },
  mudcrab: { name: 'mud crab', part: 'roots', when: 'rain', chance: 4, pay: 12, hard: 4, way: 'net', cm: 22, fact: 'Ketam bakau. Its claws are strong enough to crack shells.' },
  scat: { name: 'spotted scat', part: 'roots', when: 'cloud', chance: 5, pay: 7, hard: 3, way: 'dip', cm: 28, fact: 'Kitang. The spines on its back can sting.' },
  barramundi: { name: 'barramundi', part: 'roots', when: 'wind', chance: 3, pay: 16, hard: 4, way: 'reel', cm: 90, fact: 'Siakap. Most are born male and become female later.' },
};
const biteNow = (k) => !FISH[k].when || WHEN[FISH[k].when].now();
const hintOf = (k) => `${FISH[k].when ? 'Comes out ' + WHEN[FISH[k].when].words : 'Bites at any time'}.`; // the part it lives in stands above the list
const RARE = (k) => (FISH[k].chance <= 2 ? 'Very rare' : FISH[k].chance <= 4 ? 'Rare' : '');
const EASY = ['', 'Easy to catch', 'Easy to catch', 'A little tricky', 'Hard to catch', 'Very hard to catch'];
// what else can hang on the hook
const TRASH = { twig: 'a twig', boot: 'an old boot', can: 'an empty can', bottle: 'an old bottle', sandal: 'one sandal. Only one', weed: 'a lump of wet weed' };
const TRASH_SAID = ['You pulled up {x}. The river says thank you.', 'It is {x}. Not for dinner.', 'So heavy! It is {x}.', 'You caught {x}. David does not want it.', 'Look at that, {x}.'];
const EMPTY_SAID = ['Nothing. The fish are having a nap.', 'The worm is gone, and so is the fish.', 'Only a nibble, then nothing.', 'Nothing this time.', 'A fish looked at it and swam away.', 'All quiet. Try again, or try another spot.'];
const QUIET_SAID = ['The fish are resting now. Come back a little later.', 'The river has gone quiet. Your garden would like a visit.'];
const BOOK_GIFTS = { 10: 40, 20: 80, 30: 150, 40: 250, 50: 600 }; // coins for a fuller fish book
const KEEP = 5; // how many can live in her pond

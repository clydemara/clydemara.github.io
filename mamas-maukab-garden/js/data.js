'use strict';
// Everything there is to grow, buy and decorate. To add a plant, a thing or a garden later,
// add a line here and its drawing in art/export.py. The rest of the game reads from these lists.

// What can be wrong with a young plant, and the one button that helps. Grown plants never ask for anything.
const NEEDS = {
  water: { care: 'water', bubble: 'drop', say: 'Its leaves hang down and the soil is dry.', short: 'is thirsty' },
  bugs: { care: 'spray', bubble: 'bug', say: 'Small bugs are eating its leaves.', short: 'has bugs' },
  feed: { care: 'feed', bubble: 'hungry', say: 'Its leaves are pale. It is hungry.', short: 'is hungry' },
  shade: { care: 'cover', bubble: 'hot', say: 'The sun is too strong for it.', short: 'is too hot' },
  soak: { care: 'cover', bubble: 'soak', say: 'The heavy rain is too much for it.', short: 'is too wet', weather: true },
  bend: { care: 'tie', bubble: 'windy', say: 'The wind is bending it over.', short: 'is bending in the wind', weather: true },
};
const CARE = {
  water: { icon: 'can', button: 'Water', sound: 'water', no: 'The soil is wet enough.' },
  cover: { icon: 'shade', button: 'Cover', sound: 'shade', no: 'It needs no cover now.' },
  tie: { icon: 'tie', button: 'Tie up', sound: 'shade', no: 'It stands well by itself.' },
  spray: { icon: 'spray', button: 'Spray', sound: 'spray', no: 'There are no bugs on it.' },
  feed: { icon: 'feed', button: 'Feed', sound: 'feed', no: 'It is not hungry.' },
};

// The weather. To add a kind: a line here and a picture ui_w_<name>. secs: how long it stays. often: how likely.
// hard: young plants need help against it. asks: what they ask for. guard: the care that protects them before it comes.
const WEATHER = {
  clear: { name: 'Sunny', secs: [80, 130], often: 5 },
  cloudy: { name: 'Cloudy', secs: [70, 110], often: 3, clouds: 'm', say: 'Soft clouds today. No plant gets too hot.' },
  light: { name: 'Light rain', secs: [55, 75], often: 4, clouds: 'm', drops: 1, wet: true, say: 'Light rain. It waters your plants for you.' },
  hot: { name: 'Hot sun', secs: [65, 80], often: 2, hard: true, asks: 'shade', guard: 'cover', dry: 1.9, soon: 'Hot sun is coming.', todo: 'Tap your young plants to cover them.', say: 'Very hot sun!' },
  heavy: { name: 'Heavy rain', secs: [65, 80], often: 2, hard: true, clouds: 'g', drops: 3, wet: true, asks: 'soak', guard: 'cover', soon: 'Heavy rain is coming.', todo: 'Tap your young plants to cover them.', say: 'Heavy rain!' },
  wind: { name: 'Strong wind', secs: [65, 80], often: 2, hard: true, clouds: 'm', blow: true, asks: 'bend', guard: 'tie', soon: 'Strong wind is coming.', todo: 'Tap your young plants to tie them up.', say: 'Strong wind!' },
};
const WEATHER_SOON = 35; // seconds of warning before hard weather
const WEATHER_FIRST = ['clear', 'light', 'clear', 'hot', 'cloudy', 'wind', 'clear', 'heavy', 'clear']; // one new kind at a time

// Animals that visit. They come seldom and never harm a plant. catch: which small game catches it (see catch.js).
// pay: what David gives. often: how likely. rare: waits much longer before it comes again. likes: a thing that draws it.
const ANIMALS = {
  butterfly: { name: 'butterfly', catch: 'land', level: 1, pay: 6, often: 9, colours: { yellow: 'Yellow', blue: 'Blue', pink: 'Pink' }, fact: 'It rests with its wings closed.' },
  frog: { name: 'frog', catch: 'hop', level: 2, pay: 8, often: 7, likes: 'pond', colours: { green: 'Green' }, fact: 'It loves rain and ponds.' },
  bird: { name: 'bird', catch: 'song', level: 2, pay: 9, often: 7, likes: 'bath', colours: { blue: 'Blue', red: 'Red' }, fact: 'It sings most in the morning.' },
  gecko: { name: 'gecko', catch: 'feed', level: 3, pay: 9, often: 6, colours: { green: 'Green', orange: 'Orange' }, fact: 'Its feet can hold on to glass.' },
  rabbit: { name: 'rabbit', catch: 'carrot', level: 3, pay: 12, often: 5, colours: { brown: 'Brown', white: 'White' }, fact: 'It jumps in the air when it is happy.' },
  squirrel: { name: 'squirrel', catch: 'pots', level: 4, pay: 13, often: 5, colours: { brown: 'Brown' }, fact: 'It forgets where it hides some nuts.' },
  turtle: { name: 'turtle', catch: 'lead', level: 5, pay: 16, often: 4, likes: 'pond', colours: { green: 'Green' }, fact: 'Its shell is part of its body.' },
  snake: { name: 'garden snake', catch: 'dance', level: 6, pay: 28, often: 2, rare: true, colours: { green: 'Green' }, fact: 'This kind is gentle and eats slugs.' },
  fox: { name: 'fox', catch: 'tiptoe', level: 7, pay: 36, often: 2, rare: true, colours: { red: 'Red' }, fact: 'It can hear a mouse under the snow.' },
};
const VISIT = { first: 200, gap: [420, 660], rare: 2700, stay: 100 }; // in seconds of play, and kept in the save

// seed: price of a seed. whole: fair price for the grown plant. cut: fair price for one cutting.
// cares: right cares needed for each step of growing. gap: seconds of rest between two wishes.
// back: seconds until a grown plant has new cuttings. colours: [garden level it opens at, name]
const PLANTS = {
  keladi: { name: 'keladi', kind: 'bed', pot: true, size: 'Small', seed: 8, whole: 18, cut: 5, cares: 2, gap: 33, back: 2400, needs: ['water', 'shade'],
    fact: 'Loves wet soil and shade. Grown for its painted leaves.', colours: { pink: [1, 'Pink'], red: [2, 'Red'], white: [5, 'White'], lilac: [9, 'Lilac'] } },
  sunflower: { name: 'sunflower', kind: 'bed', size: 'Tall', seed: 12, whole: 27, cut: 7, cares: 2, gap: 44, back: 2700, needs: ['water', 'bugs'],
    fact: 'Young sunflowers turn to follow the sun.', colours: { yellow: [1, 'Yellow'], orange: [4, 'Orange'], red: [8, 'Red'] } },
  hibiscus: { name: 'hibiscus', kind: 'bed', size: 'Large bush', seed: 18, whole: 42, cut: 10, cares: 2, gap: 66, back: 3000, needs: ['water', 'bugs', 'feed'],
    fact: 'Each flower opens for only one or two days.', colours: { red: [2, 'Red'], yellow: [4, 'Yellow'], pink: [6, 'Pink'], white: [10, 'White'] } },
  rose: { name: 'rose', kind: 'bed', pot: true, size: 'Medium bush', seed: 26, whole: 60, cut: 13, cares: 3, gap: 73, back: 3600, needs: ['water', 'bugs', 'feed'],
    fact: 'Water the soil, not the leaves, and it stays healthy.', colours: { pink: [3, 'Pink'], red: [4, 'Red'], white: [6, 'White'], yellow: [8, 'Yellow'], lilac: [11, 'Lilac'] } },
  pitcher: { name: 'pitcher plant', kind: 'bed', pot: true, size: 'Small', seed: 40, whole: 88, cut: 17, cares: 3, gap: 93, back: 4200, needs: ['water', 'shade'],
    fact: 'It catches insects in its cups, so it needs no plant food.', colours: { green: [4, 'Green'], red: [9, 'Red'] } },
  bougain: { name: 'bougainvillea', kind: 'arch', size: 'Climber', seed: 48, whole: 106, cut: 20, cares: 3, gap: 83, back: 4500, needs: ['water', 'feed'],
    fact: 'The colour comes from thin leaves around tiny white flowers.', colours: { magenta: [5, 'Pink'], orange: [7, 'Orange'], white: [10, 'White'] } },
  waterlily: { name: 'water lily', kind: 'pond', size: 'Floats', seed: 60, whole: 130, cut: 24, cares: 3, gap: 88, back: 4800, needs: ['feed', 'bugs'],
    fact: 'Its leaves float and its roots sit in the mud below.', colours: { pink: [6, 'Pink'], yellow: [8, 'Yellow'], lilac: [12, 'Lilac'] } },
  frangipani: { name: 'frangipani tree', kind: 'tree', size: 'Big tree', seed: 120, whole: 250, cut: 40, cares: 4, gap: 132, back: 6000, needs: ['water', 'feed'],
    fact: 'Its flowers smell strongest at night.', colours: { white: [7, 'White'], pink: [10, 'Pink'] } },
  rambutan: { name: 'rambutan tree', kind: 'tree', size: 'Biggest tree', seed: 200, whole: 420, cut: 64, cares: 5, gap: 138, back: 7200, needs: ['water', 'bugs', 'feed'],
    fact: 'The name comes from rambut, the Malay word for hair.', colours: { red: [9, 'Red'], yellow: [13, 'Yellow'] } },
};

// Places for plants on a thing: kind, then where the plant stands (from the front middle of the thing).
// w and d: how much ground it takes. flat: it lies on the grass and other things may stand on it.
const THINGS = {
  bed: { name: 'flower bed', price: 45, more: 12, level: 1, w: 24, d: 30, slots: [['bed', 0, -11]], colours: { wood: 'Wood', white: 'White', brick: 'Brick', teal: 'Green', rose: 'Pink' }, paint: 25,
    extras: { edge: ['Small flowers', 40], sign: ['Name sign', 30] }, about: 'Room for one plant' },
  pot0: { name: 'clay pot', price: 30, more: 6, level: 1, w: 11, d: 9, slots: [['pot', 0, -20]], sh: [10, 3], colours: { clay: 'Clay', blue: 'Blue', yellow: 'Yellow', lilac: 'Lilac' }, paint: 15, extras: { dots: ['White dots', 15] }, about: 'For small plants' },
  steps: { name: 'stepping stones', price: 15, level: 2, w: 14, d: 42, flat: true, colours: { stone: 'Grey', brick: 'Red', clay: 'Orange' }, paint: 10, extras: {}, about: 'For a garden path' },
  fence: { name: 'little fence', price: 25, level: 2, w: 27, d: 5, colours: { white: 'White', blue: 'Blue', rose: 'Pink', green: 'Green', wood: 'Wood' }, paint: 15, extras: { boxes: ['Flower boxes', 45] }, about: 'Put them in a row' },
  pot1: { name: 'tall vase', price: 40, more: 6, level: 3, w: 10, d: 9, slots: [['pot', 0, -21]], sh: [9, 3], colours: { blue: 'Blue', teal: 'Green', rose: 'Pink', white: 'White' }, paint: 15, extras: { bow: ['Pink bow', 20] }, about: 'For small plants' },
  lantern: { name: 'garden lamp', price: 60, level: 3, w: 7, d: 7, sh: [7, 2], light: [[0, -49, 62]], colours: { navy: 'Blue', green: 'Green', rose: 'Pink', white: 'White' }, paint: 20, extras: { baskets: ['Flower baskets', 70] }, about: 'Glows in the evening' },
  pot2: { name: 'round pot', price: 45, more: 6, level: 4, w: 12, d: 9, slots: [['pot', 0, -16]], sh: [11, 3], colours: { teal: 'Green', clay: 'Clay', yellow: 'Yellow', navy: 'Blue' }, paint: 15, extras: { bow: ['Pink bow', 20] }, about: 'For small plants' },
  bench: { name: 'bench', price: 120, level: 4, w: 27, d: 11, sh: [25, 4], colours: { teal: 'Green', rose: 'Pink', white: 'White', wood: 'Wood', blue: 'Blue' }, paint: 40, extras: { cushions: ['Cushions', 60], garland: ['Flowers', 80], cat: ['Sleeping cat', 150] }, about: 'A place to rest' },
  topiary: { name: 'round tree in a pot', price: 90, level: 5, w: 12, d: 10, sh: [11, 3], light: [], colours: { clay: 'Clay', blue: 'Blue', teal: 'Green', white: 'White' }, paint: 20, extras: { bow: ['Red bow', 30], lights: ['Lights', 60] }, about: 'Always green' },
  arch: { name: 'garden arch', price: 180, level: 5, w: 28, d: 7, slots: [['arch', 0, 0]], colours: { white: 'White', green: 'Green', navy: 'Blue', rose: 'Pink' }, paint: 50, extras: { lights: ['Lights', 90] }, about: 'For climbing plants' },
  bath: { name: 'bird bath', price: 150, level: 6, w: 16, d: 10, sh: [13, 4], colours: { stone: 'Grey', rose: 'Pink', blue: 'Blue' }, paint: 40, extras: { birds: ['Two birds', 90] }, about: 'Brings more birds' },
  pond: { name: 'pond', price: 800, level: 6, w: 76, d: 62, flat: 'water', slots: [['pond', -40, -40], ['pond', 40, -42], ['pond', 26, -14]], colours: {}, paint: 0,
    extras: { fish: ['Three fish', 120], ducks: ['Two ducks', 180], reeds: ['Reeds', 110], fountain: ['Fountain', 420] }, about: 'For lilies. Frogs like it' },
  table: { name: 'tea table', price: 220, level: 7, w: 28, d: 14, sh: [26, 5], colours: { rose: 'Pink', blue: 'Blue', green: 'Green', yellow: 'Yellow' }, paint: 60, extras: { cake: ['Cake and tea', 80], parasol: ['Big umbrella', 160] }, about: 'Tea for two' },
  gazebo: { name: 'gazebo', price: 2000, level: 8, w: 52, d: 40, sh: [52, 8], light: [[0, -66, 84]], colours: { rose: 'Pink', blue: 'Blue', green: 'Green', yellow: 'Yellow', lilac: 'Lilac', teal: 'Sea green' }, paint: 180,
    extras: { baskets: ['Flower baskets', 200], bunting: ['Flags', 180], curtains: ['Curtains', 260], lights: ['Lights', 320], vines: ['Climbing flowers', 450] }, about: 'The heart of the garden' },
  tree: { name: 'tree', price: 0, level: 99, w: 26, d: 20, slots: [['tree', 0, -11]], colours: {}, paint: 0, extras: {}, about: 'A big tree' },
};
// where some extras sit, front to back, so a duck swims behind a lily that is nearer to us
const EXTRA_DEPTH = { fish: -71, ducks: -18, fountain: -32, reeds: -44, cat: 0.3, cushions: 0.2, garland: 0.3, edge: 0.5, sign: 0.4, parasol: -6, cake: 0.5 };

// Gardens are separate from what is in them, so a second one can be added and things can move between them.
const GARDENS = {
  home: { name: 'Home garden', ground: 'ground', hills: 'hills', horizon: 120, height: 290,
    land: [{ to: 440 }, { to: 690, price: 400 }, { to: 940, price: 1600 }, { to: 1210, price: 4500 }, { to: 1460, price: 8000 }, { to: 1710, price: 14000 }, { to: 1960, price: 24000 }, { to: 2200, price: 40000 }],
    start: [['bed', 120, 214], ['bed', 186, 214], ['bed', 252, 214]] },
};

// The first wishes teach the game one step at a time. After them the game makes new ones for ever.
const WISHES = [
  { id: 'plant', text: 'Plant a seed', hint: 'Tap Plant and choose a seed.', count: 'planted', n: 1, coins: 5 },
  { id: 'care', text: 'Give a plant what it asks for', hint: 'Tap the plant with the bubble.', count: 'cared', n: 1, coins: 5 },
  { id: 'grow', text: 'Grow a plant until it blooms', hint: 'Look after it. Grown plants never die.', count: 'grown', n: 1, coins: 10 },
  { id: 'cut', text: 'Take a cutting', hint: 'Tap a grown plant with scissors above it.', count: 'cut', n: 1, coins: 5 },
  { id: 'sell', text: 'Sell something to Jinit', hint: 'Tap Shop. She always buys.', count: 'sold', n: 1, coins: 10 },
  { id: 'fish', text: 'Catch something in the river', hint: 'Tap River, then tap the water.', count: 'fished', n: 1, coins: 10 },
  { id: 'ask', text: 'Ask Jinit for more money', hint: 'Tap Ask for more when you sell.', count: 'asked', n: 1, coins: 10 },
  { id: 'seed', text: 'Buy a new seed', hint: 'Jinit sells seeds in her shop.', count: 'seeds', n: 1, coins: 10 },
  { id: 'bed', text: 'Buy a flower bed or a pot', hint: 'More beds, more flowers. Look under Things.', count: 'things', n: 1, coins: 15 },
  { id: 'pretty', text: 'Make one thing prettier', hint: 'Tap Decorate, then tap a bed or a pot.', count: 'pretty', n: 1, coins: 20 },
  { id: 'three', text: 'Have 4 grown plants', hint: 'Keep a few and sell their cuttings.', now: 'grownNow', n: 4, coins: 30 },
];

const JINIT = {
  hello: ['Oh, it is you. Show me what you have.', 'Mind the pots, dear. They cost money.', 'I have five minutes. Maybe six.', 'Back again? Good. I was getting bored.'],
  look: ['Hmm. I have seen better. I have also seen worse.', 'The left leaf is a bit sad, no?', 'My sister grows these bigger. But she brags.', 'Not bad. Do not tell anyone I said so.', 'It smells nice. That is free, yes?', 'I will need my good glasses for this one.', 'Is it always this small?', 'You grew this? By yourself? Hmm.'],
  more: ['All right, all right. My poor purse.', 'Fine. But I am not happy about it.', 'You are worse than my brother. Here.', 'Because I like your shoes. Only that.'],
  stop: ['No, no. That is my last price.', 'Now I want to pay less. See what you did?', 'My purse is closed. Last price.'],
  sold: ['Done. I will find it a sunny window.', 'Pleasure. Do not count it in front of me.', 'Good. Bring me another one soon.', 'Sold. I knew I would like it.'],
  want: ['This is the one I wanted today! I will pay well.'],
  seed: ['Plant it before you lose it.', 'Good choice. Water it. Often.', 'That one is fussy, like me.', 'Do not let it dry out, dear.'],
  poor: ['Come back with more coins, dear.', 'I do not give credit. Not even to my sister.'],
  gift: ['No seeds and no coins? Take this keladi. Tell no one.'],
};

const DAVID = {
  hello: ['Hello, hello! Did somebody visit your garden?', 'Ah, it is you! Jinit is counting coins again.', 'Come in, come in. Mind the turtle.'],
  none: ['No visitors yet? They come when it is quiet. Look for the net.'],
  sold: ['Oh, lovely! I have just the place on my little farm.', 'Look at that face. We will be good friends.', 'Thank you! There is a pond and plenty of grass.', 'I will look after it well. Do not tell Jinit the price.'],
};

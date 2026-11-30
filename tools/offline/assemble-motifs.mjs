// One-off: writes src/data/motifs.js from the reviewed drafts plus the hand-drawn motifs.
// After this, src/data/motifs.js is edited by hand (it is the source of truth).
// Usage: node tools/offline/assemble-motifs.mjs <draft.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { handDrawn } from './hand-drawn.mjs';

const drafts = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const hand = handDrawn();
const cand = Object.fromEntries(JSON.parse(readFileSync('tools/offline/candidates.json', 'utf8')).map(([s, cp]) => [s, cp]));

// slug, English name, Norwegian name, categories, tip
const LIST = [
  ['cat', 'Cat', 'Katt', 'animals', 'Place the black outline first, then fill the face; the whiskers are cream beads.'],
  ['dog', 'Dog', 'Hund', 'animals', 'The floppy ears are a darker brown than the face, so sort the two browns before you start.'],
  ['bunny', 'Bunny', 'Kanin', 'animals,easter', 'The long ears are only three beads wide; iron them carefully so they do not curl.'],
  ['bear', 'Teddy bear', 'Bamse', 'animals', 'A round, forgiving shape and a good first pattern on a full 29 × 29 board.'],
  ['panda', 'Panda', 'Panda', 'animals', 'Only four colours. Use pure white for the face so the black eye patches stand out.'],
  ['fox', 'Fox', 'Rev', 'animals', 'Orange and white make the face; the dark ear tips give the fox its shape.'],
  ['koala', 'Koala', 'Koala', 'animals', 'Grey on grey: lay out light and dark grey in two bowls so they are not mixed up.'],
  ['tiger', 'Tiger', 'Tiger', 'animals', 'Do the black stripes first and fill the yellow around them.'],
  ['lion', 'Lion', 'Løve', 'animals', 'The brown mane frames the face, so start with the mane ring and work inwards.'],
  ['pig', 'Pig', 'Gris', 'animals', 'Two pinks: the light one for the face and a bright one for the snout.'],
  ['cow', 'Cow', 'Ku', 'animals', 'The muzzle is a big pink area that fills quickly; the patches are what make it a cow.'],
  ['frog', 'Frog', 'Frosk', 'animals', 'Two greens: the darker for the head, the lighter for the throat.'],
  ['monkey', 'Monkey', 'Ape', 'animals', 'The face is a light peach shape inside the brown head; place its edge first.'],
  ['mouse', 'Mouse', 'Mus', 'animals', 'The big round ears use pink inside, which reads well even on small boards.'],
  ['hamster', 'Hamster', 'Hamster', 'animals', 'A cheerful face with pink ears; the cheeks are cream.'],
  ['unicorn', 'Unicorn', 'Enhjørning', 'animals', 'The horn and mane are the details; keep the grey head simple.'],
  ['owl', 'Owl', 'Ugle', 'animals', 'Fits a narrow space at 19 beads wide. The yellow eye rings are the key detail.'],
  ['penguin', 'Penguin', 'Pingvin', 'animals,christmas', 'A black body with a white front: count the white rows carefully, the shape depends on them.'],
  ['chick', 'Chick', 'Kylling', 'animals,easter', 'Almost all yellow, so it is quick to make and a good Easter pattern for beginners.'],
  ['duck', 'Duck', 'And', 'animals', 'The green head is a mallard drake; swap it for brown for a female duck.'],
  ['flamingo', 'Flamingo', 'Flamingo', 'animals', 'The thin legs are single beads; join them to the body with the black outline so the piece holds together.'],
  ['parrot', 'Parrot', 'Papegøye', 'animals', 'Green body with a red and blue wing. Iron the tail well, it is the narrowest part.'],
  ['turtle', 'Turtle', 'Skilpadde', 'animals', 'Only 15 rows tall, so it fits on a small square board turned sideways.'],
  ['t-rex', 'T-Rex', 'T-rex', 'animals', 'The tiny arms are one bead each; place the outline around them before ironing.'],
  ['dinosaur', 'Long-neck dinosaur', 'Langhalsdinosaur', 'animals', 'A sauropod with a long neck. The neck is narrow, so iron it under baking paper with even pressure.'],
  ['fish', 'Fish', 'Fisk', 'animals', 'Light blue with a darker fin, an easy pattern for younger children.'],
  ['tropical-fish', 'Tropical fish', 'Tropisk fisk', 'animals', 'Yellow with orange stripes; the fins make it a good test of a full board.'],
  ['octopus', 'Octopus', 'Blekksprut', 'animals', 'Purple with eight curling arms. Do the arm tips last.'],
  ['whale', 'Whale', 'Hval', 'animals', 'A blue whale with its water spout. Use two blues for the belly line.'],
  ['crab', 'Crab', 'Krabbe', 'animals', 'Red with thin legs. Keep the legs connected to the outline so they do not break off.'],
  ['butterfly', 'Butterfly', 'Sommerfugl', 'animals,nature', 'Symmetric wings: make one side, then mirror it bead for bead.'],
  ['bee', 'Bee', 'Bie', 'animals,nature', 'Black and yellow stripes with light wings. Count the stripes before you start.'],
  ['ladybug', 'Ladybug', 'Marihøne', 'animals,nature', 'Red shell, black spots. Place the spots first, then fill the red.'],
  ['snail', 'Snail', 'Snegle', 'animals,nature', 'The spiral shell uses three oranges and yellows; follow the chart closely.'],
  ['horse', 'Horse', 'Hest', 'animals', 'A horse head in profile with a dark mane.'],
  ['dragon', 'Dragon', 'Drage', 'animals', 'A green dragon head. The pointed spikes on the neck need the outline to hold.'],
  ['bat', 'Bat', 'Flaggermus', 'halloween,animals', 'Grey wings spread wide: a quick Halloween decoration.'],
  ['spider', 'Spider', 'Edderkopp', 'halloween,animals', 'All black with eight legs. Use a white or orange background bead row if you want it to stand out.'],
  ['jellyfish', 'Jellyfish', 'Manet', 'animals', 'Light and dark blue. The long tentacles are the fiddly part.'],
  ['black-cat', 'Black cat', 'Svart katt', 'halloween,animals', 'A black cat with yellow eyes and a curled tail, the classic Halloween cat.'],
  ['rabbit', 'Easter bunny', 'Påskehare', 'easter,animals', 'A sitting rabbit in profile, a classic Easter motif.'],
  ['hatching-chick', 'Hatching chick', 'Kylling i egg', 'easter,animals', 'A yellow chick in a cracked white shell.'],
  ['turkey', 'Turkey', 'Kalkun', 'autumn,animals', 'A Thanksgiving turkey with a red wattle.'],
  ['deer', 'Reindeer', 'Reinsdyr', 'christmas,animals', 'Antlers and a pink nose make it a reindeer for Christmas.'],
  ['strawberry', 'Strawberry', 'Jordbær', 'food', 'Red with tiny seeds and green leaves. One of the most popular first patterns.'],
  ['watermelon', 'Watermelon', 'Vannmelon', 'food', 'A slice with a green rind and black seeds.'],
  ['cherries', 'Cherries', 'Kirsebær', 'food', 'Two cherries on one stalk; the thin stalks must connect to the leaf.'],
  ['banana', 'Banana', 'Banan', 'food', 'A half-peeled banana in yellow and cream.'],
  ['apple', 'Apple', 'Eple', 'food', 'A red apple with a brown stalk. Good for teachers: A is for apple.'],
  ['avocado', 'Avocado', 'Avokado', 'food', 'Three greens and a brown stone.'],
  ['lemon', 'Lemon', 'Sitron', 'food', 'Yellow with a green leaf, quick to make.'],
  ['peach', 'Peach', 'Fersken', 'food', 'Soft pink and peach with a red line down the middle.'],
  ['pizza', 'Pizza slice', 'Pizzastykke', 'food', 'A triangle of cheese with pepperoni dots.'],
  ['donut', 'Doughnut', 'Smultring', 'food', 'Chocolate icing with sprinkles; change the icing colour for a strawberry doughnut.'],
  ['ice-cream', 'Ice cream cone', 'Softis', 'food', 'Soft-serve swirl on a cone. Only 16 beads wide.'],
  ['ice-cream-bowl', 'Ice cream sundae', 'Iskrem i skål', 'food', 'Three scoops in a blue bowl.'],
  ['cupcake', 'Cupcake', 'Cupcake', 'food', 'Cream frosting with sprinkles and a striped paper case.'],
  ['cookie', 'Cookie', 'Kjeks', 'food', 'A round chocolate-chip cookie in tan and brown, nearly impossible to get wrong.'],
  ['burger', 'Burger', 'Hamburger', 'food', 'Bun, lettuce, cheese and patty in clear layers.'],
  ['fries', 'French fries', 'Pommes frites', 'food', 'Yellow fries in a red box.'],
  ['sushi', 'Sushi', 'Sushi', 'food', 'A piece of nigiri and a maki roll on one board.'],
  ['lollipop', 'Lollipop', 'Kjærlighet på pinne', 'food', 'A spiral in red, orange and yellow on a stick.'],
  ['candy', 'Wrapped candy', 'Godteri', 'food,halloween', 'A wrapped sweet with a white swirl.'],
  ['carrot', 'Carrot', 'Gulrot', 'food,easter', 'Orange with a green top, nice for Easter too.'],
  ['mushroom', 'Mushroom', 'Fluesopp', 'food,nature', 'Red cap with spots on a grey-white stalk.'],
  ['bubble-tea', 'Bubble tea', 'Bubble tea', 'food', 'A cup with a straw and dark tapioca pearls.'],
  ['christmas-tree', 'Christmas tree', 'Juletre', 'christmas', 'Decorated tree with baubles and a star. Hang it up with a ribbon through a top bead.'],
  ['snowman', 'Snowman', 'Snømann', 'christmas', 'Hat, scarf and stick arms around a white body.'],
  ['santa', 'Santa', 'Julenisse', 'christmas', 'A round face with a white beard and red hat.'],
  ['gift', 'Christmas present', 'Julegave', 'christmas', 'Yellow box with a red ribbon. Swap the colours for a birthday present.'],
  ['star', 'Star', 'Stjerne', 'christmas', 'A five-pointed star. Works as a tree topper or a coaster.'],
  ['snowflake', 'Snowflake', 'Snøfnugg', 'christmas', 'Two blues. Lovely as a window decoration with clear pegboard tape.'],
  ['bell', 'Christmas bell', 'Julebjelle', 'christmas', 'A golden bell in orange beads.'],
  ['candy-cane', 'Candy cane', 'Polkagris', 'christmas', 'Red and white diagonal stripes. Drawn bead by bead for this site.'],
  ['gingerbread', 'Gingerbread man', 'Pepperkakemann', 'christmas', 'Light brown with white icing and red buttons. Drawn bead by bead for this site.'],
  ['stocking', 'Christmas stocking', 'Julestrømpe', 'christmas', 'A red stocking with a white cuff. Drawn bead by bead for this site.'],
  ['evergreen', 'Pine tree', 'Grantre', 'christmas,nature', 'A plain winter pine tree in two greens.'],
  ['pumpkin', 'Jack-o-lantern', 'Gresskarlykt', 'halloween,autumn', 'A carved pumpkin face. The dark red mouth gives it the glow.'],
  ['ghost', 'Ghost', 'Spøkelse', 'halloween', 'White with a dark face. Try glow-in-the-dark beads for the body.'],
  ['skull', 'Skull', 'Hodeskalle', 'halloween', 'A simple white skull with dark eye sockets.'],
  ['witch-hat', 'Witch hat', 'Heksehatt', 'halloween', 'Purple hat with an orange band. Drawn bead by bead for this site.'],
  ['candy-corn', 'Candy corn', 'Candy corn', 'halloween,autumn', 'White, orange and yellow bands. Drawn bead by bead for this site.'],
  ['easter-egg', 'Easter egg', 'Påskeegg', 'easter', 'Pastel egg with zigzag bands. Drawn bead by bead for this site.'],
  ['heart', 'Heart', 'Hjerte', 'valentines', 'A plain red heart, the classic Valentine pattern and a good coaster.'],
  ['two-hearts', 'Two hearts', 'To hjerter', 'valentines', 'A big and a small heart together.'],
  ['love-letter', 'Love letter', 'Kjærlighetsbrev', 'valentines', 'A white envelope with a red heart seal.'],
  ['rose', 'Rose', 'Rose', 'valentines,nature', 'A red rose with a green stem, only 16 beads wide.'],
  ['clover', 'Four-leaf clover', 'Firkløver', 'nature', 'For St Patrick’s Day or as a lucky charm.'],
  ['maple-leaf', 'Maple leaf', 'Lønneblad', 'autumn,nature', 'A red autumn leaf; try orange or yellow for more autumn colours.'],
  ['sunflower', 'Sunflower', 'Solsikke', 'nature', 'Yellow petals around a brown centre.'],
  ['tulip', 'Tulip', 'Tulipan', 'nature,easter', 'A pink tulip with green leaves.'],
  ['cactus', 'Cactus', 'Kaktus', 'nature', 'A green cactus with arms. Good for a plant-lover’s keyring.'],
  ['blossom', 'Daisy', 'Prestekrage', 'nature', 'White petals with a yellow centre.'],
  ['hibiscus', 'Hibiscus', 'Hibiskus', 'nature', 'A pink tropical flower with green leaves.'],
  ['rainbow', 'Rainbow', 'Regnbue', 'everyday', 'Six colour bands: a good pattern to learn bead counting by rows.'],
  ['sun', 'Sun', 'Sol', 'everyday', 'A yellow-orange sun with rays.'],
  ['moon', 'Crescent moon', 'Halvmåne', 'everyday', 'A yellow crescent, nice for a bedroom wall.'],
  ['balloon', 'Balloon', 'Ballong', 'everyday', 'A red balloon on a string, for birthday decorations.'],
  ['crown', 'Crown', 'Krone', 'everyday', 'A golden crown with jewels.'],
];

const KEEP_SRC = { 'two-hearts': 'four-hearts' };
const out = LIST.map(([slug, name, no, cats, tip]) => {
  const key = KEEP_SRC[slug] || slug;
  let rows = hand[slug] || drafts[key];
  if (!rows) throw new Error('missing ' + slug);
  if (!hand[slug]) rows = rows.map((r) => r.replace(/M/g, 'K'));
  const src = hand[slug] ? 'original' : 'twemoji:' + cand[key];
  return { slug, name, no, cats: cats.split(','), src, tip, rows };
});
const body = out.map((m) => `  {
    slug: ${JSON.stringify(m.slug)}, name: ${JSON.stringify(m.name)}, no: ${JSON.stringify(m.no)}, cats: ${JSON.stringify(m.cats)}, src: ${JSON.stringify(m.src)},
    tip: ${JSON.stringify(m.tip)},
    rows: [
${m.rows.map((r) => `      '${r}',`).join('\n')}
    ],
  },`).join('\n');
writeFileSync('src/data/motifs.js', `// Bead motifs. Each row is one row of pegs; each letter is a bead colour from palette.js, '.' is empty.
// src: 'twemoji:<codepoint>' = first draft converted from Twemoji (CC BY 4.0, modified) and corrected by hand;
//      'original' = drawn bead by bead for this site.
// Every motif has been checked on a contact sheet (tools/offline/sheet.mjs) before it was added.
export const MOTIFS = [
${body}
];
`);
console.log('motifs', out.length);

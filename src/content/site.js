// Site structure and editorial text (English and the small Norwegian /no/ part).
export const SITE = { name: 'PatternGrids', tagline: 'Free printable bead and cross-stitch patterns, true to scale' };

// Bead pattern categories. no = Norwegian slug/name.
export const BEAD_CATS = [
  { id: 'animals', name: 'Animals', no: 'dyr', noName: 'Dyr',
    intro: 'Cats, dogs, farm animals, sea life and a few dinosaurs. Each animal fits on one large square pegboard and prints at the exact size of your board.',
    noIntro: 'Katter, hunder, gårdsdyr, sjødyr og noen dinosaurer. Hvert dyr får plass på ett stort firkantet perlebrett og skrives ut i nøyaktig samme størrelse som brettet.',
    more: {
      en: '<h2>Animals with few colours</h2><ul><li><a href="/bead-patterns/panda/">Panda Perler bead pattern</a>: {{panda}}</li><li><a href="/bead-patterns/penguin/">Penguin Perler bead pattern</a>: {{penguin}}</li><li><a href="/bead-patterns/koala/">Koala Perler bead pattern</a>: {{koala}}</li><li><a href="/bead-patterns/fox/">Fox Perler bead pattern</a>: {{fox}}</li><li><a href="/bead-patterns/turtle/">Turtle Perler bead pattern</a>: {{turtle}}</li></ul>',
      no: '<h2>Dyr med få farger</h2><ul><li><a href="/no/perlemonstre/panda/">Panda perlemønster</a>: {{panda}}</li><li><a href="/no/perlemonstre/pingvin/">Pingvin perlemønster</a>: {{penguin}}</li><li><a href="/no/perlemonstre/koala/">Koala perlemønster</a>: {{koala}}</li><li><a href="/no/perlemonstre/rev/">Rev perlemønster</a>: {{fox}}</li><li><a href="/no/perlemonstre/skilpadde/">Skilpadde perlemønster</a>: {{turtle}}</li></ul>',
    } },
  { id: 'food', name: 'Food', no: 'mat', noName: 'Mat',
    intro: 'Fruit, sweets and fast food: bright colours, simple shapes and good coaster or magnet sizes.',
    noIntro: 'Frukt, godteri og gatekjøkken: klare farger, enkle former og fine størrelser for brikker og magneter.' },
  { id: 'christmas', name: 'Christmas', no: 'jul', noName: 'Jul',
    titleCount: { en: 13 }, // the English title is kept as indexed (13); the Norwegian title shows the live count
    intro: 'Christmas trees, stockings, gingerbread houses, woven hearts, baubles and Santa. Make them as tree ornaments, gift tags or window decorations.',
    noIntro: 'Juletre, julestrømpe, pepperkakehus, julekurv, julekuler og nisse. Lag dem som juletrepynt, til- og fra-lapper eller vinduspynt.',
    more: {
      en: '<h2>More for Christmas</h2><p>Write <a href="/name-maker/?t=MERRY%20XMAS">a Christmas greeting in beads</a> with the name maker, or make name tags for the presents with the <a href="/alphabet/">bead alphabets</a>. Every pattern prints at 1:1, so a whole class can bead from the same sheets. See also <a href="/bead-patterns/nature/">winter and nature patterns</a>.</p>',
      no: '<h2>Mer til jul</h2><p>Skriv <a href="/no/navn/?t=GOD%20JUL">God jul i perler</a> med navnemakeren, eller lag navnelapper til julegavene med <a href="/no/bokstaver/">perlebokstavene</a>. Alle mønstrene skrives ut i 1:1, så hele klassen kan perle fra de samme arkene. Se også <a href="/no/perlemonstre/natur/">natur og vinter</a>.</p>',
    } },
  { id: 'halloween', name: 'Halloween', no: 'halloween', noName: 'Halloween',
    intro: 'Pumpkins, ghosts, black cats and bats for October decorations and classroom projects.',
    noIntro: 'Gresskar, spøkelser, svarte katter og flaggermus til pynt i oktober og prosjekter i klasserommet.' },
  { id: 'easter', name: 'Easter', no: 'pask', noName: 'Påske',
    intro: 'Easter eggs, bunnies and chicks in spring colours.',
    noIntro: 'Påskeegg, harer og kyllinger i vårfarger.' },
  { id: 'valentines', name: 'Valentine’s Day', no: 'valentin', noName: 'Valentinsdag og hjerter',
    intro: 'Hearts in many sizes, a teddy bear, a rose, a love letter and an “I ♥ you” sign. Make them as Valentine’s cards, magnets, gift tags or a small heart for everyone in class.',
    noIntro: 'Hjerter i flere størrelser, bamse, rose, kjærlighetsbrev og «I ♥ you»-skilt. Lag dem som valentinskort, magneter, gavelapper eller et lite hjerte til hver i klassen.',
    desc: {
      en: (n) => `${n} free Valentine’s Day bead patterns: hearts, a teddy bear, a rose and an “I ♥ you” sign. Print at the true size of your pegboard, with bead lists for Hama, Perler and Artkal.`,
      no: (n) => `${n} gratis perlemønstre til valentinsdagen: hjerter, bamse, rose og «I ♥ you»-skilt. Skriv ut i riktig størrelse for perlebrettet, med perleliste for Hama, Perler og Artkal.`,
    },
    more: {
      en: '<h2>Ideas for Valentine’s Day</h2><ul><li><b>For a whole class:</b> the <a href="/bead-patterns/small-hearts/">nine small hearts</a> fit on one board, so three sheets give 27 pupils a heart each.</li><li><b>For a card:</b> choose 2.6 mm mini beads before you print. The <a href="/bead-patterns/candy-heart/">candy heart</a> is then 7 cm wide and fits on the front of a folded A6 card.</li><li><b>With a name:</b> write <a href="/name-maker/?t=I%20%E2%99%A5%20YOU">I ♥ YOU</a> or two names with a heart between them in the <a href="/name-maker/">name maker</a>.</li><li><b>First pattern:</b> the plain <a href="/bead-patterns/heart/">red heart</a> has only two colours.</li></ul><p>Prefer a needle? See the <a href="/cross-stitch/flowers/">flower cross stitch charts</a>.</p>',
      no: '<h2>Tips til valentinsdagen</h2><ul><li><b>Til hele klassen:</b> <a href="/no/perlemonstre/ni-sma-hjerter/">Ni små hjerter</a> får plass på ett brett, så tre ark gir 27 elever hvert sitt hjerte.</li><li><b>Til kort:</b> Velg miniperler (2,6 mm) før du skriver ut. Da blir <a href="/no/perlemonstre/sukkerhjerte-med-love/">sukkerhjertet</a> 7 cm bredt og passer på forsiden av et brettet A6-kort.</li><li><b>Med navn:</b> Skriv <a href="/no/navn/?t=I%20%E2%99%A5%20YOU">I ♥ YOU</a> eller to navn med et hjerte mellom i <a href="/no/navn/">navnemakeren</a>.</li><li><b>Første mønster:</b> Det enkle <a href="/no/perlemonstre/hjerte/">røde hjertet</a> har bare to farger.</li></ul>',
    } },
  { id: 'autumn', name: 'Autumn & Thanksgiving', no: 'host', noName: 'Høst',
    intro: 'Maple leaves, pumpkins, candy corn and a Thanksgiving turkey.',
    noIntro: 'Lønneblader, gresskar og en kalkun til Thanksgiving.' },
  { id: 'nature', name: 'Flowers & nature', no: 'natur', noName: 'Blomster og natur',
    intro: 'Flowers, leaves, insects and plants. Good for spring and summer projects.',
    noIntro: 'Blomster, blader, insekter og planter. Fine til vår- og sommerprosjekter.' },
  { id: 'everyday', name: 'Sun, moon & more', no: 'mer', noName: 'Sol, måne og mer',
    intro: 'Rainbows, the sun and moon, balloons and crowns: simple shapes for every day.',
    noIntro: 'Regnbuer, sol og måne, ballonger og kroner: enkle former til hverdags.' },
];

// Motifs shown first under “Similar patterns”; the rest is filled from the same category.
export const BEAD_RELATED = {
  panda: ['bear', 'koala', 'penguin', 'cow', 'black-cat', 'tiger'],
  koala: ['panda', 'bear'], penguin: ['panda', 'koala'], cow: ['panda', 'pig'], tiger: ['lion', 'panda'], 'black-cat': ['cat', 'panda'],
};

// Plain Norwegian colour words for the summary at the top; the bead list keeps the makers’ names.
export const COLOUR_NO = {
  Yellow: 'Gul', Black: 'Svart', 'Teddybear Brown': 'Bamsebrun', Cream: 'Krem', Grey: 'Grå', Cerise: 'Kirsebærrosa', Beige: 'Beige', 'Reddish Brown': 'Rødbrun', 'Light Peach': 'Lys fersken', Burgundy: 'Burgunder', Claret: 'Vinrød', 'Light Grey': 'Lysegrå', 'Pastel Rose': 'Pastellrosé', White: 'Hvit', Orange: 'Oransje', 'Light Yellow': 'Lysegul', 'Cherry Red': 'Kirsebærrød', 'Bright Green': 'Klargrønn', Eucalyptus: 'Eukalyptus', 'Matt Rose': 'Matt rosa', 'Dark Red': 'Mørkerød', Purple: 'Lilla', Apricot: 'Aprikos', 'Dark Grey': 'Mørkegrå', 'Forest Green': 'Skoggrønn', Lavender: 'Lavendel', 'Pastel Blue': 'Pastellblå', 'Light Blue': 'Lyseblå', 'Pastel Purple': 'Pastellilla', 'Pastel Pink': 'Pastellrosa', 'Petrol Blue': 'Petrolblå', 'Dark Blush': 'Mørk rosé', 'Pastel Green': 'Pastellgrønn', Nougat: 'Nougat', 'Light Brown': 'Lysebrun', 'Cloudy White': 'Skyhvit', Tan: 'Gyllenbrun', Red: 'Rød', Green: 'Grønn', Pink: 'Rosa', 'Pastel Yellow': 'Pastellgul', 'Dark Green': 'Mørkegrønn', 'Light Green': 'Lysegrønn', Brown: 'Brun', Blue: 'Blå', Turquoise: 'Turkis', Plum: 'Plomme', 'Midnight Blue': 'Midnattsblå',
};

export const STITCH_COLLECTIONS = [
  { id: 'van-gogh', name: 'Van Gogh', title: 'Van Gogh cross stitch patterns', match: (p) => /van Gogh/.test(p.artist),
    intro: 'Paintings by Vincent van Gogh (1853–1890) from the National Gallery of Art, the Metropolitan Museum of Art and the Rijksmuseum, all in the public domain. His strong brushwork turns into bold blocks of colour; the charts keep the main shapes and leave out single stray stitches.' },
  { id: 'monet', name: 'Monet', title: 'Monet cross stitch patterns', match: (p) => /Monet/.test(p.artist),
    intro: 'Claude Monet (1840–1926) painted light rather than lines, which is hard to chart. We kept only the paintings that still read clearly as stitches.' },
  { id: 'japanese-woodblock-prints', name: 'Japanese woodblock prints', title: 'Japanese woodblock print cross stitch patterns', match: (p) => p.theme === 'japanese-prints',
    intro: 'Prints by Hokusai and Hiroshige. Woodblock prints were made with a few flat colours, so they convert to cross stitch better than almost anything else.' },
  { id: 'birds', name: 'Birds', title: 'Bird cross stitch patterns', match: (p) => p.theme === 'birds-animals',
    intro: 'Birds from John James Audubon’s The Birds of America (1827–1838), printed by Robert Havell. The paper background is left unstitched, so the birds stand on the fabric.' },
  { id: 'flowers', name: 'Flowers', title: 'Flower cross stitch patterns', match: (p) => ['botanical', 'still-life'].includes(p.theme) || /Flower|Iris|Roses|Peonies|Oleander|Tulip/i.test(p.title),
    intro: 'Bouquets, botanical watercolours and flower paintings by Redouté, Merian, Monet and Van Gogh.' },
  { id: 'people', name: 'Portraits & people', title: 'Portrait cross stitch patterns', match: (p) => p.theme === 'portrait-figure',
    intro: 'Portraits and scenes with people by Van Gogh, Cassatt and Monet.' },
];

export const FONT_INFO = {
  block: { name: 'Block letters', no: 'Blokkbokstaver', desc: 'Bold capitals 7 beads high (Press Start 2P). The most readable choice for names on a keyring or door sign.' },
  small: { name: 'Small capitals', no: 'Små versaler', desc: 'Only 5 beads high (Silkscreen). Use it when a long name has to fit on one board.' },
  rounded: { name: 'Rounded letters', no: 'Runde bokstaver', desc: 'Softer, rounded capitals 10 beads high (Jersey 10), with lower-case letters.' },
  tall: { name: 'Tall letters', no: 'Høye bokstaver', desc: 'Large capitals 15 beads high (Jersey 15). One letter fills most of a small board; good for initials and wall letters.' },
  mini: { name: 'Mini letters', no: 'Minibokstaver', desc: 'Tiny capitals 5 beads high, 3 wide, with lower case (Micro 5). Good for labels and bookmarks.' },
};
export const FONT_ORDER = ['block', 'small', 'rounded', 'tall', 'mini'];

// Interface strings for the browser (English and Norwegian Bokmål).
const S = {
  en: {
    symbol: 'Sym.', code: 'Code', colour: 'Colour', count: 'Beads',
    ruler50: '← this bar is 50 mm', ruler2in: '← this bar is 2 inches',
    printCheck: 'Before you start: check the scale',
    printCheckText: 'Measure the 50 mm bar. If it is not exactly 50 mm, print again with the scale set to 100 % / “Actual size” (not “Fit to page”). Each peg is {pitch} mm.',
    boardsNeeded: 'This pattern is split over {n} boards of up to {w} × {h} pegs. Join the boards edge to edge before you start.',
    boardOf: 'board {i} of {n} (row {r}, column {c})', wholePattern: 'whole pattern',
    scaleLine: 'Actual size: {pitch} mm per peg · {w} × {h} pegs',
    pagesMap: 'The chart is split over {n} pages ({cols} across × {rows} down). Thick lines every 10 stitches.',
    pageOf: 'page {i} of {n}', chartPos: 'Stitches {x1}–{x2} across, rows {y1}–{y2}',
    stitches: 'stitches', done: 'done', reset: 'Reset progress', confirmReset: 'Clear all ticked stitches for this pattern?',
    copied: 'Link copied', beads: 'beads', boards: 'boards', empty: 'Type a name or a word to see it in beads.',
    tooLong: 'Long text is split over several boards when you print.',
    classSheets: 'One set of pages per name', namesHint: 'One name per line (max 40).',
  },
  no: {
    symbol: 'Symb.', code: 'Kode', colour: 'Farge', count: 'Perler',
    ruler50: '← denne streken er 50 mm', ruler2in: '← denne streken er 2 tommer',
    printCheck: 'Før du starter: sjekk målestokken',
    printCheckText: 'Mål streken på 50 mm. Er den ikke nøyaktig 50 mm, skriv ut på nytt med skalering 100 % / «Faktisk størrelse» (ikke «Tilpass til side»). Hver pinne er {pitch} mm.',
    boardsNeeded: 'Mønsteret er delt på {n} brett på opptil {w} × {h} pinner. Sett brettene sammen kant i kant før du starter.',
    boardOf: 'brett {i} av {n} (rad {r}, kolonne {c})', wholePattern: 'hele mønsteret',
    scaleLine: 'Faktisk størrelse: {pitch} mm per pinne · {w} × {h} pinner',
    pagesMap: 'Diagrammet er delt på {n} sider ({cols} bortover × {rows} nedover). Tykk strek for hvert 10. sting.',
    pageOf: 'side {i} av {n}', chartPos: 'Sting {x1}–{x2} bortover, rad {y1}–{y2}',
    stitches: 'sting', done: 'ferdig', reset: 'Nullstill', confirmReset: 'Fjerne alle avkrysninger for dette mønsteret?',
    copied: 'Lenken er kopiert', beads: 'perler', boards: 'brett', empty: 'Skriv et navn eller et ord for å se det i perler.',
    tooLong: 'Lang tekst deles på flere brett når du skriver ut.',
    classSheets: 'Ett sett sider per navn', namesHint: 'Ett navn per linje (maks 40).',
  },
};
const lang = () => (document.documentElement.lang === 'nb' ? 'no' : 'en');
export function t(key, vars = {}) { return (S[lang()][key] || S.en[key] || key).replace(/\{(\w+)\}/g, (_, k) => vars[k]); }

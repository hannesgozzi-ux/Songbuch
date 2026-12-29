// Baut src/engine/html.ts aus engine/songbuch.html (Kopie der Artifact-Version) plus Brücke.
// Aufruf: npm run engine
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
let html = read('engine/songbuch.html');

/** Ersetzt genau eine Stelle; bricht ab, wenn sich die Vorlage geändert hat. */
function patch(from, to) {
  const n = html.split(from).length - 1;
  if (n !== 1) throw new Error(`Stelle ${n}x gefunden, erwartet 1x: ${from.slice(0, 80)}`);
  html = html.split(from).join(to);
}

// Schriften einbetten statt von Google laden
const fonts = [
  ['Anton', 400, 'anton'], ['Barlow', 400, 'barlow'], ['Barlow', 600, 'barlow'], ['Barlow', 700, 'barlow'],
  ['Barlow Condensed', 600, 'barlow-condensed'], ['Barlow Condensed', 700, 'barlow-condensed'],
  ['Caveat Brush', 400, 'caveat-brush'], ['JetBrains Mono', 400, 'jetbrains-mono'],
].map(([name, w, pkg]) => {
  const b64 = readFileSync(join(root, `node_modules/@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`)).toString('base64');
  return `@font-face{font-family:"${name}";font-weight:${w};src:url(data:font/woff2;base64,${b64}) format("woff2")}`;
}).join('\n');
html = html.replace(/<link [^>]*(fonts\.googleapis|fonts\.gstatic)[^>]*>\n?/g, '');
patch('content="width=device-width,initial-scale=1"', 'content="width=device-width,initial-scale=1,viewport-fit=cover"');
patch("@font-face{font-family:Bravura;src:url(at/font/Bravura.woff2) format('woff2'),url(at/font/Bravura.woff) format('woff');font-display:block}", '');
patch('</style></head>', `${read('engine/host.css')}</style><style>${fonts}</style></head>`);

// Notensatz (alphaTab) und Musikschrift aus der App laden
html = html.replace(/function loadAT\(\)\{.*\n/, "function loadAT(){return atP||(atP=window.__host.loadAlphaTab().catch(e=>{atP=null;throw e}))}\n");
patch("let AT;try{AT=await loadAT()}", "let AT,bravura;try{AT=await loadAT();bravura=await window.__host.bravura()}");
patch("const base=new URL('at/',location.href).href", "const base='at/'");
patch("core:{fontDirectory:base+'font/',scriptFile:base+'alphaTab.min.js',", "core:{scriptFile:window.__host.alphaTabUrl,smuflFontSources:new Map([[AT.FontFileFormat.Woff2,bravura]]),");

// Setlist ist nativ: „zurück zur Bibliothek“ schließt die Songansicht der App
patch('function libView(){', "function libView(){if(!ready)return;if(location.hash==='#new'){if(!$('.ovl')){app.innerHTML='';editor(null)}return}window.__host.post({t:'home'});return;");
patch("if(location.hash==='#gear'){", "if(location.hash==='#tuner'){document.body.classList.add('tuner');app.innerHTML='';tuner(null);return}if(location.hash==='#gear'){");
patch('ov.onclick=e=>{if(e.target===ov)close()};\n  ov.querySelector(\'#tSel\')', "ov.onclick=e=>{if(e.target===ov&&location.hash!=='#tuner')close()};\n  ov.querySelector('#tSel')");
// Notenblatt-Scans liegen nur im privaten Songbuch
patch("imgs=(Array.isArray(song.images)?song.images:[])", 'imgs=[]');
// SoundCloud braucht Internet und Platz: nur auf Wunsch („Aufnahme…“) öffnen, Mitspielen geht immer
patch("$('#recB').onclick=()=>recOpen(song);if(recSrc(song))recOpen(song);", "$('#recB').onclick=()=>recOpen(song);if(rec.local[song.id]||song.media)recOpen(song);");
// Aktiven Reiter sichtbar halten, Werkzeugleiste nicht zurückspringen lassen
patch('drawTabs(body);tabRO.disconnect();', "{const a=$('nav.tabs [aria-selected=true]'),n=$('nav.tabs'),w=$('.tools');n.scrollLeft=a.offsetLeft-(n.clientWidth-a.offsetWidth)/2;w.scrollLeft=st.toolX||0;w.onscroll=()=>{st.toolX=w.scrollLeft}}drawTabs(body);tabRO.disconnect();");
// Mikrofon braucht auf dem iPhone eine andere Audio-Sitzung
patch('async function micStart(){if(mic.on){micStop();return}', "async function micStart(){if(mic.on){micStop();return}window.__host.audio('play-and-record');");
patch('function micStop(){mic.on=false;', "function micStop(){mic.on=false;window.__host.audio('playback');");
html = html.replaceAll('Nunito', 'Barlow');
patch('Erlaub ihn im Browser für diese Seite und tipp nochmal auf „Mikrofon starten“.', 'Erlaub ihn in den Einstellungen des Handys für diese App und tipp nochmal auf „Mikrofon starten“.');
patch('Claude lässt Seiten im Browser nicht aufs Mikrofon zugreifen. Als App installiert (über die Claude-Desktop-App) sollte es gehen. Bis dahin helfen die Referenztöne unten.', 'Das Mikrofon ist hier nicht verfügbar. Die Referenztöne unten funktionieren trotzdem.');
patch('Leertaste = Start/Stopp.', '');

const i = html.indexOf('<script>');
html = `${html.slice(0, i)}<script>window.__BOOT=/*BOOT*/null;</script>\n<script>${read('engine/host.js')}</script>\n${html.slice(i)}`;
const end = html.lastIndexOf('}\n</script>');
html = `${html.slice(0, end)}${read('engine/tail.js')}${html.slice(end)}`;

writeFileSync(join(root, 'src/engine/html.ts'), `// Automatisch erzeugt von scripts/build-engine.mjs, nicht von Hand ändern.\nexport default ${JSON.stringify(html)};\n`);

const snd = readdirSync(join(root, 'assets/engine/snd')).filter((f) => f.endsWith('.mp3')).sort();
writeFileSync(join(root, 'src/engine/asset-map.ts'), `// Automatisch erzeugt von scripts/build-engine.mjs, nicht von Hand ändern.
export const ENGINE_ASSETS: Record<string, { module: number; kind: 'b64' | 'text' }> = {
  'at/alphaTab.min.js': { module: require('../../assets/engine/alphaTab.min.js.txt'), kind: 'text' },
  'at/soundfont/sonivox.sf2.b64.txt': { module: require('../../assets/engine/sonivox.sf2.b64.txt'), kind: 'text' },
  'at/font/Bravura.woff2': { module: require('../../assets/engine/Bravura.woff2'), kind: 'b64' },
${snd.map((f) => `  'snd/${f}': { module: require('../../assets/engine/snd/${f}'), kind: 'b64' },`).join('\n')}
};
`);
console.log(`ok: Engine ${(html.length / 1024).toFixed(0)} KB, ${snd.length} Klänge`);

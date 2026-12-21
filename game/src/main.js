// The Tide-Clock Room — a complete point-and-click escape room in one frame.
// You are the relief keeper, locked in by the storm shutter's triple lock:
//   1. the desk drawer's three-dial lock (the stopped clock knows the code),
//   2. the sea chest's brass padlock (its key sleeps in the drawer),
//   3. the door keypad (its code is glow-painted above the door, visible
//      only with the lamp out — a clue hidden in plain sight),
// and the iron chain, whose key hides behind the bookshelf until the
// clock is wound with the chest's crank. Escape before the tide tops the
// harbour wall: the water outside is already climbing the rocks.
import { W, H, drawRoom, drawCrank, drawKey, rr, grad, text, wrapText, poly } from './art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = W;
canvas.height = H;

const DIAL_CODE = [7, 2, 4];      // the clock stopped at 7:24
const KEYPAD_CODE = '3918';       // glow-painted above the door
const ITEMS = {
  brassKey: { name: 'Brass key', desc: 'Small, warm, stamped with a wave. It wants a padlock.' },
  note: { name: 'Folded note', desc: '“If the numbers hide, kill the light and look up. — M.”' },
  crank: { name: 'Clock crank', desc: 'Heavy iron crank with a wooden grip. The clock has a square hole.' },
  ironKey: { name: 'Iron key', desc: 'Cold and long. It wants the chain on the door.' },
};

function freshState() {
  return {
    screen: 'title', // title | play | escaped
    lampOn: true,
    drawerOpen: false,
    chestOpen: false,
    panelOpen: false,
    crankFitted: false,
    boltOpen: false,
    chainOpen: false,
    escaped: false,
    inv: [],
    selected: null,
    dial: [0, 0, 0],
    keypadEntry: '',
    modal: null, // { kind: 'examine'|'dial'|'keypad'|'note', title, body }
    message: 'The storm shutter slammed. Three locks between you and the dawn.',
    objective: 'Explore the room. Click anything that catches your eye.',
    hintsUsed: 0,
    moves: 0,
    catPurrs: 0,
    sawClock: false,
    sawGlow: false,
    startedAt: 0,
    elapsed: 0,
    shake: 0,
    flash: 0,
  };
}
let S = freshState();
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
let shotT = 0;
let mouse = { x: -99, y: -99 };
let buttons = []; // rebuilt every frame: { x, y, w, h, label, action }
let focusIdx = -1; // keyboard focus over hotspots
let lastTickSecond = -1;

function say(msg, objective) {
  S.message = msg;
  if (objective) S.objective = objective;
  statusEl.textContent = msg;
}
function give(item) {
  if (!S.inv.includes(item)) S.inv.push(item);
  sfx.pickup();
}
function locksDone() {
  return (S.drawerOpen ? 1 : 0) + (S.chestOpen ? 1 : 0) + (S.boltOpen ? 1 : 0);
}
function grade() {
  const mins = S.elapsed / 60;
  let score = 100 - S.hintsUsed * 9 - Math.max(0, mins - 4) * 3 - Math.max(0, S.moves - 26) * 0.6;
  score = Math.max(18, Math.round(score));
  const letter = score >= 92 ? 'S' : score >= 80 ? 'A' : score >= 66 ? 'B' : score >= 50 ? 'C' : 'D';
  return { score, letter };
}
function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---- puzzle actions -------------------------------------------------------
function examine(title, body) {
  S.modal = { kind: 'examine', title, body };
  sfx.paper();
}
function tryDial() {
  if (S.dial.join('') === DIAL_CODE.join('')) {
    S.drawerOpen = true;
    S.modal = null;
    sfx.unlock(); sfx.creak();
    give('brassKey');
    give('note');
    S.flash = 1;
    say('7-2-4. The drawer sighs open: a brass key and a folded note!',
      'Read the note, then find what the brass key opens.');
  } else {
    sfx.denied(); S.shake = 8;
    say('The dials click… and hold fast. Wrong time, perhaps.');
  }
}
function tryKeypad() {
  if (S.keypadEntry === KEYPAD_CODE) {
    S.boltOpen = true;
    S.modal = null;
    sfx.bolt(); sfx.unlock();
    S.flash = 1;
    say('3-9-1-8. Deep in the door, the bolt slides home. Lock three: open!',
      S.chainOpen ? 'The chain is open too. Click the door and go!' : 'Only the iron chain remains. Its key must be somewhere.');
  } else {
    sfx.denied(); S.shake = 8;
    S.keypadEntry = '';
    say('A flat buzz. The keypad blinks red and forgets your numbers.');
  }
}
function useSelectedOn(target) {
  const item = S.selected;
  if (!item) return false;
  if (item === 'brassKey' && target === 'chest' && !S.chestOpen) {
    S.chestOpen = true;
    S.selected = null;
    sfx.unlock(); sfx.creak();
    give('crank');
    S.flash = 1;
    say('The brass key turns like it was oiled yesterday. Inside the chest, on folded sailcloth: a clock crank!',
      'The pendulum clock has an empty winding square. Fit the crank.');
    return true;
  }
  if (item === 'crank' && target === 'clock' && !S.crankFitted) {
    S.crankFitted = true;
    S.selected = null;
    S.inv = S.inv.filter((i) => i !== 'crank');
    sfx.chime();
    setTimeout(() => {
      S.panelOpen = true;
      sfx.creak();
      say('The clock chimes the tide-hour — and behind the bookshelf, a panel clicks open!',
        'Look behind the books on the third shelf.');
    }, 900);
    say('The crank fits. You wind… the pendulum steadies, and the clock begins to chime.');
    return true;
  }
  if (item === 'ironKey' && target === 'door' && !S.chainOpen) {
    S.chainOpen = true;
    S.selected = null;
    sfx.unlock(); sfx.bolt();
    S.flash = 1;
    say('The iron key turns; the chain slithers to the floor.',
      S.boltOpen ? 'Every lock is open. Click the door — dawn is waiting!' : 'The chain is open, but the keypad bolt still holds. Find its code.');
    return true;
  }
  if (item === 'note') {
    S.modal = { kind: 'note', title: 'Folded note', body: ITEMS.note.desc };
    sfx.paper();
    return true;
  }
  say(`The ${ITEMS[item].name.toLowerCase()} does nothing here.`);
  sfx.click();
  return true;
}
function hint() {
  S.hintsUsed++;
  sfx.click();
  if (!S.drawerOpen) {
    say(S.sawClock
      ? 'Hint: the painting says time stopped when the light died. The clock face holds three numbers for the drawer dials.'
      : 'Hint: read the painting’s caption, then look closely at the stopped clock.');
  } else if (!S.chestOpen) {
    say('Hint: select the brass key in your inventory, then click the sea chest’s padlock.');
  } else if (!S.crankFitted) {
    say('Hint: select the crank, then click the pendulum clock to wind it.');
  } else if (!S.panelOpen) {
    say('Hint: listen… something behind the books is about to move.');
  } else if (!S.inv.includes('ironKey') && !S.chainOpen) {
    say('Hint: click the open panel behind the third bookshelf shelf.');
  } else if (!S.boltOpen) {
    say(S.sawGlow
      ? 'Hint: type the glowing numbers into the keypad beside the door.'
      : 'Hint: the note says numbers hide from light. Click the desk lamp to put it out, then look above the door.');
  } else if (!S.chainOpen) {
    say('Hint: select the iron key, then click the chained door.');
  } else {
    say('Hint: everything is open. Click the door and walk into the dawn.');
  }
}
function escapeRoom() {
  S.escaped = true;
  S.screen = 'escaped';
  S.modal = null;
  sfx.escape(); sfx.creak();
  say('Salt air, gulls, and the whole harbour turning gold. You made it out before the tide.');
}

// ---- hotspots -------------------------------------------------------------
function hotspots() {
  if (S.screen !== 'play' || S.modal) return [];
  return [
    { id: 'window', x: 238, y: 94, w: 196, h: 252, label: 'Rain window — the tide is climbing' },
    { id: 'painting', x: 443, y: 91, w: 196, h: 196, label: 'Painting: “When the light died…”' },
    { id: 'clock', x: 660, y: 88, w: 90, h: 260, label: S.crankFitted ? 'Pendulum clock, chiming' : 'Pendulum clock — stopped at 7:24' },
    { id: 'shelf', x: 30, y: 96, w: 176, h: 448, label: S.panelOpen ? 'Bookshelf — a panel stands open!' : 'Bookshelf of tide tables' },
    { id: 'desk', x: 292, y: 392, w: 340, h: 170, label: S.drawerOpen ? 'Desk — drawer open' : 'Desk with a dial-locked drawer' },
    { id: 'lamp', x: 566, y: 306, w: 52, h: 104, label: S.lampOn ? 'Oil lamp — click to put it out' : 'Oil lamp — click to light it' },
    { id: 'chest', x: 644, y: 430, w: 204, h: 158, label: S.chestOpen ? 'Sea chest — open' : 'Sea chest — brass padlock' },
    { id: 'keypad', x: 844, y: 288, w: 56, h: 116, label: S.boltOpen ? 'Keypad — bolt open' : 'Door keypad — four digits' },
    { id: 'door', x: 900, y: 122, w: 158, h: 392, label: S.chainOpen && S.boltOpen ? 'The door — open it!' : 'The triple-locked door' },
    { id: 'cat', x: 700, y: 566, w: 142, h: 66, label: 'Biscuit the cat, asleep' },
    { id: 'telescope', x: 196, y: 380, w: 140, h: 168, label: 'Brass telescope' },
    { id: 'plant', x: 1092, y: 420, w: 124, h: 224, label: 'A very unbothered plant' },
  ];
}
function activate(id) {
  ensureAudio();
  S.moves++;
  if (useSelectedOn(id)) return;
  switch (id) {
    case 'window':
      examine('The rain window',
        'Rain needles the glass. Below, the tide is already over the harbour steps and climbing the rocks — by full dark it will be at the door. The far lighthouse sweeps its beam, patient as a metronome. You would rather not swim home.');
      break;
    case 'painting':
      examine('“When the light died, time stopped.”',
        'The keeper painted her own lighthouse, gulls, and a little red boat. The brass caption plate reads: “When the light died, time stopped.” Someone wanted that remembered. The clock across the room has not ticked the hour since — its hands are frozen.');
      break;
    case 'clock':
      S.sawClock = true;
      if (S.crankFitted) {
        examine('The pendulum clock', 'Wound and chiming softly, the clock keeps tide-time again. Its hands still read 7:24 — some moments refuse to move on.');
      } else {
        examine('The pendulum clock — 7:24',
          'The pendulum swings, but the hands are frozen at 7:24, the moment the light died. Below the glass trunk is an empty square winding hole, shaped for a crank. Three numbers, frozen in plain sight…');
        if (!S.drawerOpen) S.objective = 'Three frozen numbers… the desk drawer has three dials.';
      }
      break;
    case 'shelf':
      if (S.panelOpen && !S.inv.includes('ironKey') && !S.chainOpen) {
        give('ironKey');
        S.flash = 1;
        say('Behind the tide tables: a niche, and in it a long iron key!',
          'Select the iron key and click the chained door.');
      } else if (S.panelOpen) {
        examine('The secret panel', 'An empty niche behind the tide tables, smelling of cedar and secrets. The iron key already rides in your pocket.');
      } else {
        examine('Bookshelf of tide tables',
          'Forty years of tide tables, almanacs, and one suspiciously well-thumbed book of sea shanties. The third shelf’s books sit a finger’s width proud of the others, as if something behind them is waiting for a signal.');
      }
      break;
    case 'desk':
      if (S.drawerOpen) {
        examine('The desk drawer', 'Open and empty but for a smell of ink and peppermints. The brass key and note are already yours.');
      } else {
        S.modal = { kind: 'dial', title: 'Drawer dial lock', body: '' };
        sfx.click();
      }
      break;
    case 'lamp':
      S.lampOn = !S.lampOn;
      sfx.lamp();
      if (!S.lampOn) {
        S.sawGlow = true;
        say('You pinch the lamp out. In the blue dark, above the door, four numbers glow like deep-sea fish: 3 · 9 · 1 · 8.',
          'The keypad beside the door wants four digits.');
      } else {
        say('The lamp flares back to life. The glow-paint above the door vanishes into the wallpaper, hidden in plain sight.');
      }
      break;
    case 'chest':
      if (S.chestOpen) {
        examine('The sea chest', 'Folded sailcloth, a coil of twine, and the ghost of a crank. The chest has given what it had.');
      } else {
        examine('Sea chest — brass padlock',
          'A stout sea chest with iron bands and a brass padlock stamped with a wave. Whatever is inside, the keeper wanted it kept dry and kept safe. A small brass key would sing here.');
        if (S.inv.includes('brassKey')) S.objective = 'Select the brass key below, then click the chest.';
      }
      break;
    case 'keypad':
      if (S.boltOpen) {
        examine('Door keypad', 'The little screen glows green: OPEN. Somewhere inside the door, the bolt rests easy.');
      } else {
        S.keypadEntry = '';
        S.modal = { kind: 'keypad', title: 'Door keypad', body: '' };
        sfx.click();
      }
      break;
    case 'door':
      if (S.boltOpen && S.chainOpen) { escapeRoom(); break; }
      examine('The triple-locked door',
        `Heavy oak, iron straps, a porthole full of rain. ${S.boltOpen ? 'The keypad bolt is open.' : 'The keypad bolt holds fast.'} ${S.chainOpen ? 'The chain lies on the floor.' : 'An iron chain and padlock bar the middle.'} Beyond the porthole, the harbour light turns. Dawn — and dry land — are one good idea away.`);
      break;
    case 'cat':
      S.catPurrs++;
      sfx.purr();
      say(S.catPurrs === 1
        ? 'Biscuit opens one eye, judges you, and purrs anyway. Morale restored.'
        : `Biscuit purrs louder. (${S.catPurrs} pets. The cat is winning.)`);
      break;
    case 'telescope':
      examine('Brass telescope',
        'Through the eyepiece: the far lighthouse, a fishing boat riding the swell, and — chalked on the harbour wall, half-washed by rain — the keeper’s tide marks. The highest mark is tonight’s. Best hurry, politely.');
      break;
    case 'plant':
      examine('A very unbothered plant',
        'It has survived three keepers, two storms, and one incident with the cat. It is not locked in. It is simply home. You envy it briefly, then get back to escaping.');
      break;
    default:
      sfx.click();
  }
}

// ---- interface ------------------------------------------------------------
function addButton(x, y, w, h, label, action, opts = {}) {
  buttons.push({ x, y, w, h, label, action, ...opts });
  const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
  ctx.fillStyle = opts.primary
    ? grad(ctx, x, y, x, y + h, [[0, hover ? '#e8bc62' : '#d9a94e'], [1, hover ? '#c9963c' : '#b07f2e']])
    : grad(ctx, x, y, x, y + h, [[0, hover ? '#46536e' : '#39415a'], [1, hover ? '#39415a' : '#2c3350']]);
  rr(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = opts.primary ? '#7a5a1c' : '#5a6a86'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 9); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 15, opts.primary ? '#33230a' : '#f2ead6', 'center', '700', 'Verdana, sans-serif');
  return hover;
}
function drawHud(t) {
  ctx.fillStyle = grad(ctx, 0, 0, 0, 54, [[0, '#141b2e'], [1, '#1d2742']]);
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = '#c9a44e'; ctx.fillRect(0, 53, W, 2);
  text(ctx, '⚓ THE TIDE-CLOCK ROOM', 18, 27, 19, '#f2e3b6', 'left', '800', 'Georgia, serif');
  // Three lock pips.
  const states = [
    ['1 DIAL', S.drawerOpen], ['2 PADLOCK', S.chestOpen], ['3 KEYPAD', S.boltOpen],
    ['CHAIN', S.chainOpen],
  ];
  states.forEach(([label, done], i) => {
    const x = 372 + i * 118;
    ctx.fillStyle = done ? '#2e6b4a' : '#3a2e3e';
    rr(ctx, x, 13, 106, 28, 14); ctx.fill();
    ctx.strokeStyle = done ? '#57b87e' : '#6a5a72'; ctx.lineWidth = 1.4;
    rr(ctx, x, 13, 106, 28, 14); ctx.stroke();
    text(ctx, `${done ? '✓' : '✕'} ${label}`, x + 53, 28, 12.5, done ? '#d8f5e2' : '#cbb8d8', 'center', '800', 'Verdana, sans-serif');
  });
  text(ctx, `⏱ ${fmtTime(S.elapsed)}`, 900, 27, 16, '#dbe7ff', 'center', '700', 'Verdana, sans-serif');
  text(ctx, `moves ${S.moves}`, 982, 27, 13, '#9fb2d8', 'center', '600', 'Verdana, sans-serif');
  if (S.screen === 'play') {
    addButton(1046, 10, 76, 34, '💡 Hint', () => hint(), { size: 14 });
    addButton(1132, 10, 62, 34, isMuted() ? '🔇' : '🔊', () => { ensureAudio(); toggleMute(); }, { size: 15 });
    addButton(1202, 10, 62, 34, '↺', () => restart(), { size: 17 });
  }
}
function drawInventory() {
  ctx.fillStyle = grad(ctx, 0, 644, 0, H, [[0, '#1d2742'], [1, '#121830']]);
  ctx.fillRect(0, 644, W, H - 644);
  ctx.fillStyle = '#c9a44e'; ctx.fillRect(0, 644, W, 2);
  text(ctx, 'INVENTORY', 18, 664, 12, '#9fb2d8', 'left', '800', 'Verdana, sans-serif');
  const slots = ['brassKey', 'note', 'crank', 'ironKey'];
  slots.forEach((item, i) => {
    const x = 18 + i * 104, y = 678, w = 94, h = 34;
    const owned = S.inv.includes(item) || (item === 'crank' && S.crankFitted);
    const selected = S.selected === item;
    ctx.fillStyle = selected ? '#5a4718' : owned ? '#2c3350' : '#1a2138';
    rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd977' : owned ? '#5a6a86' : '#2e3852';
    ctx.lineWidth = selected ? 2.6 : 1.4;
    rr(ctx, x, y, w, h, 8); ctx.stroke();
    if (owned) {
      if (item === 'brassKey') drawKey(ctx, x + 20, y + 17, 0.5, false);
      if (item === 'ironKey') drawKey(ctx, x + 20, y + 17, 0.5, true);
      if (item === 'crank') { ctx.save(); ctx.translate(x + 8, y + 6); ctx.scale(0.62, 0.62); ctx.translate(-x - 8, -y - 6); drawCrank(ctx, x + 14, y + 10, 0); ctx.restore(); }
      if (item === 'note') {
        ctx.fillStyle = '#efe3c2'; rr(ctx, x + 12, y + 7, 26, 20, 2); ctx.fill();
        ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x + 16, y + 13); ctx.lineTo(x + 34, y + 13); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 16, y + 19); ctx.lineTo(x + 30, y + 19); ctx.stroke();
      }
      text(ctx, item === 'note' ? 'Note' : ITEMS[item].name, x + 62, y + 18, 10.5, '#f2ead6', 'center', '700', 'Verdana, sans-serif');
      buttons.push({
        x, y, w, h, label: ITEMS[item].name,
        action: () => {
          ensureAudio(); sfx.click();
          if (item === 'note') { S.modal = { kind: 'note', title: 'Folded note', body: ITEMS.note.desc }; return; }
          S.selected = S.selected === item ? null : item;
          if (S.selected) say(`${ITEMS[item].name} in hand. ${ITEMS[item].desc} Now click where it belongs.`);
        },
      });
    } else {
      text(ctx, '· · ·', x + w / 2, y + 18, 14, '#46536e', 'center', '700', 'Verdana, sans-serif');
    }
  });
  // Objective + latest message, the keeper's running narration.
  text(ctx, 'OBJECTIVE', 452, 662, 11, '#9fb2d8', 'left', '800', 'Verdana, sans-serif');
  wrapText(ctx, S.objective, 452, 680, 790, 17, 14.5, '#f2e3b6');
  ctx.fillStyle = 'rgba(10,14,28,0.55)';
  rr(ctx, 452, 694, 810, 20, 6); ctx.fill();
  const msg = S.message.length > 108 ? `${S.message.slice(0, 107)}…` : S.message;
  text(ctx, msg, 462, 705, 13, '#dbe7ff', 'left', '500', 'Georgia, serif');
}

function panel(x, y, w, h) {
  ctx.fillStyle = 'rgba(6,10,22,0.62)';
  ctx.fillRect(0, 54, W, 590);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, x + 8, y + 12, w, h, 18); ctx.fill();
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [[0, '#2c3350'], [1, '#1d2742']]);
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a44e'; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 18); ctx.stroke();
}
function drawModal(t) {
  if (!S.modal) return;
  const shakeX = S.shake > 0 ? Math.sin(t * 70) * S.shake * 0.7 : 0;
  ctx.save(); ctx.translate(shakeX, 0);
  if (S.modal.kind === 'examine' || S.modal.kind === 'note') {
    const x = 340, y = 196, w = 600, h = 300;
    panel(x, y, w, h);
    text(ctx, S.modal.title, x + w / 2, y + 46, 27, '#f2e3b6', 'center', '800');
    ctx.fillStyle = '#c9a44e'; ctx.fillRect(x + w / 2 - 70, y + 72, 140, 2.4);
    if (S.modal.kind === 'note') {
      ctx.fillStyle = '#efe3c2'; rr(ctx, x + 110, y + 96, w - 220, 118, 6); ctx.fill();
      ctx.strokeStyle = '#b8a678'; ctx.lineWidth = 1.6; rr(ctx, x + 110, y + 96, w - 220, 118, 6); ctx.stroke();
      wrapText(ctx, S.modal.body, x + w / 2, y + 132, w - 280, 27, 20, '#4a3a20', 'center');
    } else {
      wrapText(ctx, S.modal.body, x + 52, y + 116, w - 104, 27, 18.5, '#e6ecfa');
    }
    addButton(x + w / 2 - 80, y + h - 58, 160, 42, 'Close  (Esc)', () => { S.modal = null; sfx.click(); }, { primary: true });
  }
  if (S.modal.kind === 'dial') {
    const x = 365, y = 168, w = 550, h = 368;
    panel(x, y, w, h);
    text(ctx, 'Desk drawer — dial lock', x + w / 2, y + 44, 27, '#f2e3b6', 'center', '800');
    text(ctx, 'Three brass wheels. Somewhere in this room, a time is frozen.', x + w / 2, y + 78, 15.5, '#b9c8e8', 'center', '500');
    // Drawer face close-up.
    ctx.fillStyle = grad(ctx, x + 55, y + 104, x + 55, y + 244, [[0, '#8a6238'], [1, '#64452a']]);
    rr(ctx, x + 55, y + 104, w - 110, 140, 12); ctx.fill();
    ctx.strokeStyle = '#3a2818'; ctx.lineWidth = 3; rr(ctx, x + 55, y + 104, w - 110, 140, 12); ctx.stroke();
    S.dial.forEach((digit, i) => {
      const cx = x + 150 + i * 125, cy = y + 174;
      ctx.fillStyle = '#22242e'; ctx.beginPath(); ctx.arc(cx, cy, 47, 0, Math.PI * 2); ctx.fill();
      const wheel = ctx.createRadialGradient(cx - 16, cy - 18, 8, cx, cy, 44);
      wheel.addColorStop(0, '#f6dd96'); wheel.addColorStop(1, '#a87f34');
      ctx.fillStyle = wheel; ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.fill();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        ctx.fillStyle = 'rgba(74,52,16,0.65)';
        ctx.beginPath(); ctx.arc(cx + Math.sin(a) * 34, cy - Math.cos(a) * 34, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, String(digit), cx, cy + 2, 46, '#33230a', 'center', '800', 'Verdana, sans-serif');
      addButton(cx - 30, cy - 86, 60, 34, '▲', () => { S.dial[i] = (S.dial[i] + 1) % 10; sfx.dialTurn(); }, { size: 15 });
      addButton(cx - 30, cy + 54, 60, 34, '▼', () => { S.dial[i] = (S.dial[i] + 9) % 10; sfx.dialTurn(); }, { size: 15 });
    });
    text(ctx, 'Click ▲▼ or press 1–3 to turn a wheel · Enter to try the drawer', x + w / 2, y + 286, 13.5, '#9fb2d8', 'center', '500', 'Verdana, sans-serif');
    addButton(x + 96, y + h - 60, 170, 44, 'Try the drawer', () => tryDial(), { primary: true });
    addButton(x + w - 266, y + h - 60, 170, 44, 'Step back', () => { S.modal = null; sfx.click(); });
  }
  if (S.modal.kind === 'keypad') {
    const x = 440, y = 118, w = 400, h = 492;
    panel(x, y, w, h);
    text(ctx, 'Door keypad', x + w / 2, y + 42, 27, '#f2e3b6', 'center', '800');
    text(ctx, 'Four digits. The room itself remembers them — in the dark.', x + w / 2, y + 72, 14.5, '#b9c8e8', 'center', '500');
    ctx.fillStyle = '#0c1420'; rr(ctx, x + 70, y + 94, w - 140, 58, 10); ctx.fill();
    ctx.strokeStyle = '#37506b'; ctx.lineWidth = 2; rr(ctx, x + 70, y + 94, w - 140, 58, 10); ctx.stroke();
    const shown = (S.keypadEntry + '····').slice(0, 4).split('').join('  ');
    ctx.save(); ctx.shadowColor = '#54c8ff'; ctx.shadowBlur = 12;
    text(ctx, shown, x + w / 2, y + 124, 34, '#aee6ff', 'center', '800', 'Verdana, sans-serif');
    ctx.restore();
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'];
    keys.forEach((key, i) => {
      const kx = x + 82 + (i % 3) * 84, ky = y + 172 + Math.floor(i / 3) * 62;
      addButton(kx, ky, 72, 52, key, () => {
        if (key === 'C') { S.keypadEntry = ''; sfx.click(); }
        else if (key === '⌫') { S.keypadEntry = S.keypadEntry.slice(0, -1); sfx.click(); }
        else if (S.keypadEntry.length < 4) { S.keypadEntry += key; sfx.keypadBeep(Number(key)); }
      }, { size: 21 });
    });
    addButton(x + 62, y + h - 62, 150, 44, 'Enter ⏎', () => tryKeypad(), { primary: true });
    addButton(x + w - 212, y + h - 62, 150, 44, 'Step back', () => { S.modal = null; sfx.click(); });
  }
  ctx.restore();
}
function drawHover(t) {
  if (S.screen !== 'play' || S.modal) return;
  const spots = hotspots();
  let spot = spots.find((s) => mouse.x >= s.x && mouse.x <= s.x + s.w && mouse.y >= s.y && mouse.y <= s.y + s.h);
  if (!spot && focusIdx >= 0 && spots[focusIdx]) spot = spots[focusIdx];
  canvas.style.cursor = spot ? 'pointer' : 'default';
  if (!spot) return;
  ctx.strokeStyle = `rgba(255,217,119,${0.65 + Math.sin(t * 5) * 0.25})`;
  ctx.lineWidth = 2.6;
  ctx.setLineDash([9, 6]);
  rr(ctx, spot.x, spot.y, spot.w, spot.h, 12); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '700 14px Verdana, sans-serif';
  const tw = ctx.measureText(spot.label).width + 26;
  const lx = Math.max(10, Math.min(W - tw - 10, spot.x + spot.w / 2 - tw / 2));
  const ly = Math.max(62, spot.y - 40);
  ctx.fillStyle = 'rgba(10,14,28,0.88)'; rr(ctx, lx, ly, tw, 30, 8); ctx.fill();
  ctx.strokeStyle = '#c9a44e'; ctx.lineWidth = 1.4; rr(ctx, lx, ly, tw, 30, 8); ctx.stroke();
  text(ctx, spot.label, lx + tw / 2, ly + 16, 14, '#f2e3b6', 'center', '700', 'Verdana, sans-serif');
}
function drawTitle(t) {
  ctx.fillStyle = 'rgba(6,10,22,0.58)';
  ctx.fillRect(0, 54, W, 590);
  const x = 290, y = 118, w = 700, h = 452;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; rr(ctx, x + 8, y + 12, w, h, 22); ctx.fill();
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [[0, 'rgba(38,48,78,0.97)'], [1, 'rgba(22,30,54,0.97)']]);
  rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#c9a44e'; ctx.lineWidth = 2.6; rr(ctx, x, y, w, h, 22); ctx.stroke();
  text(ctx, '⚓', x + w / 2, y + 58, 40, '#e3bc5e', 'center');
  text(ctx, 'THE TIDE-CLOCK ROOM', x + w / 2, y + 112, 44, '#f2e3b6', 'center', '800');
  text(ctx, 'an escape room in one room, three locks, and a rising tide', x + w / 2, y + 150, 17, '#b9c8e8', 'center', '500');
  wrapText(ctx,
    'The storm shutter slammed behind you, relief keeper. The door wears three locks — a dial, a padlock, a keypad — and an iron chain for pride. Everything you need is in this room, some of it hidden in plain sight. The tide is climbing the harbour steps. Biscuit the cat is asleep on the rug and entirely unbothered.',
    x + 64, y + 196, w - 128, 26, 17.5, '#e6ecfa');
  const rows = [
    ['🖱  Click', 'explore, examine, turn dials, press the keypad'],
    ['🎒  Inventory', 'click an item to hold it, then click where it belongs'],
    ['⌨  Keyboard', 'Tab + Enter to explore · digits on the keypad · H hint · L lamp · Esc close'],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, x + 92, y + 306 + i * 32, 15.5, '#ffd977', 'left', '800', 'Verdana, sans-serif');
    text(ctx, b, x + 232, y + 306 + i * 32, 15, '#dbe7ff', 'left', '500', 'Verdana, sans-serif');
  });
  addButton(x + w / 2 - 150, y + h - 72, 300, 54, 'Begin the escape  →', () => startGame(), { primary: true, size: 19 });
}
function drawEscaped(t) {
  const { score, letter } = grade();
  const x = 168, y = 150, w = 600, h = 396;
  ctx.fillStyle = 'rgba(20,16,8,0.42)';
  ctx.fillRect(0, 54, W, 590);
  panel(x, y, w, h);
  text(ctx, '🌅  YOU ESCAPED!', x + w / 2, y + 56, 40, '#ffe9a8', 'center', '800');
  wrapText(ctx,
    'Salt air, gulls, and the harbour turning gold. Behind you the tide sighs against the steps it never quite topped. Biscuit follows you out, stretches, and claims the sunny bollard as if she planned the whole thing.',
    x + 56, y + 108, w - 112, 26, 17.5, '#e6ecfa');
  const stats = [
    ['Time', fmtTime(S.elapsed)],
    ['Moves', String(S.moves)],
    ['Hints used', String(S.hintsUsed)],
    ['Cat pets', String(S.catPurrs)],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 70 + i * 122;
    ctx.fillStyle = 'rgba(255,233,168,0.10)'; rr(ctx, sx - 52, y + 208, 104, 66, 12); ctx.fill();
    text(ctx, value, sx, y + 232, 26, '#ffe9a8', 'center', '800', 'Verdana, sans-serif');
    text(ctx, label, sx, y + 258, 12, '#b9c8e8', 'center', '700', 'Verdana, sans-serif');
  });
  text(ctx, `Keeper grade  ${letter}   ·   ${score} / 100`, x + w / 2, y + 312, 24, '#f2e3b6', 'center', '800');
  addButton(x + w / 2 - 140, y + h - 64, 280, 48, 'Play again  ↺', () => restart(), { primary: true, size: 17 });
}
function restart() {
  S = freshState();
  S.screen = 'play';
  S.startedAt = performance.now();
  focusIdx = -1;
  say('The storm shutter slammed. Three locks between you and the dawn.',
    'Explore the room. Click anything that catches your eye.');
  sfx.click();
}
function startGame() {
  ensureAudio();
  S.screen = 'play';
  S.startedAt = performance.now();
  sfx.unlock();
  say('The storm shutter slammed. Three locks between you and the dawn.',
    'Explore the room. Click anything that catches your eye.');
}

// ---- input ----------------------------------------------------------------
function toGame(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}
function clickAt(x, y) {
  ensureAudio();
  const button = [...buttons].reverse().find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (button) { button.action(); return button.label; }
  if (S.screen === 'play' && !S.modal) {
    const spot = hotspots().find((s) => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
    if (spot) { activate(spot.id); return spot.id; }
  }
  return null;
}
canvas.addEventListener('pointermove', (ev) => { mouse = toGame(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  mouse = toGame(ev);
  clickAt(mouse.x, mouse.y);
});
window.addEventListener('keydown', (ev) => {
  const key = ev.key;
  if (S.screen === 'title' && (key === 'Enter' || key === ' ')) { startGame(); ev.preventDefault(); return; }
  if (S.screen === 'escaped' && key === 'Enter') { restart(); return; }
  if (key === 'Escape' && S.modal) { S.modal = null; sfx.click(); return; }
  if (S.modal?.kind === 'keypad') {
    if (/^[0-9]$/.test(key) && S.keypadEntry.length < 4) { S.keypadEntry += key; sfx.keypadBeep(Number(key)); }
    else if (key === 'Backspace') S.keypadEntry = S.keypadEntry.slice(0, -1);
    else if (key === 'Enter') tryKeypad();
    return;
  }
  if (S.modal?.kind === 'dial') {
    if (['1', '2', '3'].includes(key)) {
      const i = Number(key) - 1;
      S.dial[i] = (S.dial[i] + (ev.shiftKey ? 9 : 1)) % 10;
      sfx.dialTurn();
    } else if (key === 'Enter') tryDial();
    return;
  }
  if (S.screen !== 'play' || S.modal) return;
  if (key === 'Tab') {
    ev.preventDefault();
    const spots = hotspots();
    focusIdx = (focusIdx + (ev.shiftKey ? spots.length - 1 : 1)) % spots.length;
    const spot = spots[focusIdx];
    mouse = { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
    sfx.hover();
  } else if (key === 'Enter' && focusIdx >= 0) {
    const spot = hotspots()[focusIdx];
    if (spot) activate(spot.id);
  } else if (key.toLowerCase() === 'h') hint();
  else if (key.toLowerCase() === 'l') activate('lamp');
  else if (key.toLowerCase() === 'm') { ensureAudio(); toggleMute(); }
  else if (key.toLowerCase() === 'r') restart();
});

// ---- screenshot staging ---------------------------------------------------
// ?shot=room|dial|glow|escape freezes a real mid-game state so the maker's
// screenshots are honest renders of the game's own code.
function stageShot(name) {
  S = freshState();
  S.screen = 'play';
  S.startedAt = performance.now();
  S.elapsed = 214;
  S.moves = 14;
  if (name === 'room') {
    S.drawerOpen = true; S.chestOpen = true;
    S.inv = ['brassKey', 'note', 'crank'];
    S.selected = 'crank';
    S.sawClock = true;
    mouse = { x: 705, y: 218 };
    say('The brass key turned like it was oiled yesterday. Inside the chest: a clock crank!',
      'The pendulum clock has an empty winding square. Fit the crank.');
  } else if (name === 'dial') {
    S.dial = [7, 2, 0];
    S.sawClock = true;
    S.modal = { kind: 'dial', title: 'Drawer dial lock', body: '' };
    mouse = { x: 890, y: 240 };
    say('The clock froze at 7:24. Two wheels agree already…',
      'Turn the third dial to 4, then try the drawer.');
  } else if (name === 'glow') {
    S.drawerOpen = true; S.chestOpen = true; S.crankFitted = true; S.panelOpen = true;
    S.inv = ['brassKey', 'note', 'ironKey'];
    S.lampOn = false; S.sawGlow = true;
    S.keypadEntry = '39';
    S.modal = { kind: 'keypad', title: 'Door keypad', body: '' };
    mouse = { x: 640, y: 430 };
    say('In the blue dark, above the door, four numbers glow: 3 · 9 · 1 · 8.',
      'Type the glowing numbers into the keypad.');
  } else if (name === 'escape') {
    S.drawerOpen = true; S.chestOpen = true; S.crankFitted = true; S.panelOpen = true;
    S.boltOpen = true; S.chainOpen = true;
    S.inv = ['brassKey', 'note', 'ironKey'];
    S.elapsed = 342; S.moves = 23; S.catPurrs = 3;
    S.escaped = true; S.screen = 'escaped';
    mouse = { x: 640, y: 560 };
    say('Salt air, gulls, and the whole harbour turning gold. You made it out before the tide.',
      'Every lock open. Dawn, achieved.');
  }
  shotT = 2.4;
}
if (shotMode) stageShot(shotMode);

// ---- main loop --------------------------------------------------------------
let frames = 0;
function frame(now) {
  const t = shotMode ? shotT : now / 1000;
  if (S.screen === 'play' && !shotMode) {
    S.elapsed = (now - S.startedAt) / 1000;
    const sec = Math.floor(S.elapsed);
    if (sec !== lastTickSecond) {
      lastTickSecond = sec;
      if (S.screen === 'play' && !S.escaped) sfx.tick(sec % 2 === 0);
    }
  }
  if (S.shake > 0) S.shake = Math.max(0, S.shake - 0.55);
  if (S.flash > 0) S.flash = Math.max(0, S.flash - 0.02);
  buttons = [];
  ctx.clearRect(0, 0, W, H);
  drawRoom(ctx, t, S);
  if (S.flash > 0) {
    ctx.fillStyle = `rgba(255,233,168,${S.flash * 0.16})`;
    ctx.fillRect(0, 54, W, 590);
  }
  drawHover(t);
  if (S.screen === 'title') drawTitle(t);
  if (S.screen === 'escaped') drawEscaped(t);
  drawModal(t);
  drawHud(t);
  drawInventory();
  frames++;
  if (shotMode && frames >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Play-test surface: the maker's autopilot drives the real click path.
window.__game = {
  state: () => ({
    screen: S.screen, lampOn: S.lampOn, drawerOpen: S.drawerOpen,
    chestOpen: S.chestOpen, panelOpen: S.panelOpen, crankFitted: S.crankFitted,
    boltOpen: S.boltOpen, chainOpen: S.chainOpen, escaped: S.escaped,
    inv: [...S.inv], selected: S.selected, dial: [...S.dial],
    keypadEntry: S.keypadEntry, modal: S.modal?.kind ?? null,
    locksDone: locksDone(), moves: S.moves, hintsUsed: S.hintsUsed,
    message: S.message, objective: S.objective,
  }),
  clickAt,
  activate,
  start: startGame,
  restart,
  setDial: (d) => { S.dial = [...d]; },
  setKeypad: (v) => { S.keypadEntry = v; },
  tryDial, tryKeypad, hint,
  select: (item) => { S.selected = item; },
  buttons: () => buttons.map((b) => ({ label: b.label, x: b.x + b.w / 2, y: b.y + b.h / 2 })),
};

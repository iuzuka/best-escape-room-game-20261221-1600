// The Tide-Clock Room — a one-room escape game.
// The keeper locked the study from the inside the night the light died.
// Three locks and a chain stand between you and the dawn: a dial drawer,
// a padlocked sea chest, a keypad bolt, and an iron key the clock is hiding.

import { W, H, rr, poly, grad, text, wrapText, drawRoom, drawKey, drawCrank } from './art.js';
import { ensureAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = W;
canvas.height = H;
const c = canvas.getContext('2d');

const DIAL_CODE = [7, 2, 4];
const KEYPAD_CODE = '3918';
const NOTE_TEXT = 'If the numbers hide, kill the light and look up. — M.';
const ITEM_ORDER = ['brassKey', 'note', 'crank', 'ironKey'];
const ITEM_NAMES = { brassKey: 'Brass key', note: 'Note', crank: 'Crank', ironKey: 'Iron key' };

const HOTSPOTS = [
  { id: 'lamp', label: 'Oil lamp', x: 566, y: 306, w: 52, h: 104 },
  { id: 'keypad', label: 'Keypad', x: 844, y: 288, w: 56, h: 116 },
  { id: 'window', label: 'Window', x: 238, y: 94, w: 196, h: 252 },
  { id: 'painting', label: 'Painting', x: 443, y: 91, w: 196, h: 196 },
  { id: 'clock', label: 'Pendulum clock', x: 660, y: 88, w: 90, h: 260 },
  { id: 'shelf', label: 'Bookshelf', x: 30, y: 96, w: 176, h: 448 },
  { id: 'desk', label: 'Desk', x: 292, y: 392, w: 340, h: 170 },
  { id: 'chest', label: 'Sea chest', x: 644, y: 430, w: 204, h: 158 },
  { id: 'door', label: 'Door', x: 900, y: 122, w: 158, h: 392 },
  { id: 'cat', label: 'Cat', x: 700, y: 566, w: 142, h: 66 },
  { id: 'telescope', label: 'Telescope', x: 196, y: 380, w: 140, h: 168 },
  { id: 'plant', label: 'Plant', x: 1092, y: 420, w: 124, h: 224 },
];

const EXAMINE = {
  window: ['The window', 'Rain needles the glass and the tide is up over the causeway, black and patient. Far off, the new lighthouse sweeps its beam across the water — the one they built after M. vanished. The window is painted shut; M. never trusted an easy exit.'],
  painting: ['The painting', 'A lighthouse in a storm, its lamp dark, a little boat rowing toward where the light should be. The brass plate reads: "When the light died, time stopped." M. painted it the winter after. Or the winter before. With M., it is hard to be sure.'],
  clock: ['The pendulum clock', 'The hands stopped at 7:24 and never moved again, though the pendulum still swings, faithful as a heartbeat. Below the dial is a square winding hole, empty. Whatever this clock is waiting for, it is waiting to be wound.'],
  shelf: ['The bookshelf', 'Tide tables, signal codes, three volumes of wreck reports, and a cookbook stained with salt. The third shelf is oddly shallow, as if the books there are only a face the wall is wearing.'],
  desk: ['The desk', 'Charts, spectacles, an ink pot gone to tar. The centre drawer is open now, its secret spent. M. kept this desk like a ship: everything lashed down, everything labelled, nothing explained.'],
  chest: ['The sea chest', 'Sailcloth folded with naval precision, smelling of tar and lavender. The stencil reads S.S. MERIDIAN — the ship M. served on before the lighthouse. Whatever else it held, you are already carrying.'],
  keypad: ['The keypad', 'A modern bolt on an old door; M. trusted brass and iron, but he trusted numbers most of all. The little lamp glows green now. The bolt has slid home — open, this time.'],
  door: ['The door', 'Oak planks, iron straps, a porthole weeping rain. This door was built to keep the sea out. Tonight it is keeping you in, and it is doing the job beautifully.'],
  cat: ['The cat', 'An orange cat, asleep on the compass rose as if he owns every direction. His name, according to the saucer by the desk, is Biscuit. He is the only creature in this room who is not locked in. He simply chooses to stay.'],
  telescope: ['The telescope', 'Brass, well kept, aimed out the window at the old lighthouse rock. Through it the empty tower looks close enough to touch. M. watched that rock every night for thirty years. Watching is a kind of keeping, too.'],
  plant: ['The plant', 'A monstera the size of a small sail, thriving on lamplight and neglect. Someone has been watering it. Someone, or the rain finds a way in that you have not.'],
};

let S;
let buttons = [];
let hover = null;
let focusIdx = -1;
let runId = 0;
let frameCount = 0;
const shotMode = new URLSearchParams(location.search).get('shot');

function freshState() {
  return {
    screen: 'title',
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
    modal: null,
    moves: 0,
    hintsUsed: 0,
    catPets: 0,
    message: 'The study door clicks shut behind you. Somewhere, a cat is asleep.',
    startedAt: null,
    frozenElapsed: null,
    shakeUntil: 0,
    finalStats: null,
  };
}
S = freshState();

function objective() {
  if (S.screen === 'title') return 'Begin when you are ready.';
  if (S.escaped) return 'You are out. The tide is going down.';
  if (!S.drawerOpen) return 'Objective: open the desk drawer — its dial wants three numbers.';
  if (!S.chestOpen) return 'Objective: the brass key fits something heavy. The sea chest, perhaps.';
  if (!S.crankFitted) return 'Objective: the crank belongs to the clock. Wind it and listen.';
  if (!S.panelOpen) return 'Objective: something is moving behind the books…';
  if (!S.inv.includes('ironKey')) return 'Objective: take what the hidden panel was keeping.';
  if (!S.boltOpen && !S.chainOpen) return 'Objective: two locks left — the keypad bolt and the iron chain.';
  if (!S.boltOpen) return 'Objective: the chain is off. Only the keypad bolt remains.';
  if (!S.chainOpen) return 'Objective: the bolt is open. Only the iron chain remains.';
  return 'Objective: every lock is open. Open the door.';
}

function locksDone() {
  return [S.drawerOpen, S.chestOpen, S.boltOpen].filter(Boolean).length;
}

function elapsed() {
  if (S.frozenElapsed !== null) return S.frozenElapsed;
  if (!S.startedAt) return 0;
  return Math.floor((Date.now() - S.startedAt) / 1000);
}

function fmtTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function say(msg) {
  S.message = msg;
  if (statusEl) statusEl.textContent = msg;
}

function give(item) {
  if (!S.inv.includes(item)) S.inv.push(item);
}

function openExamine(id) {
  const [title, body] = EXAMINE[id];
  S.modal = { kind: 'examine', title, body };
  sfx('paper');
}

function hintText() {
  if (!S.drawerOpen) return 'Hint: the painting says time stopped when the light died. The clock still shows that minute — 7:24. Three numbers, three wheels.';
  if (!S.chestOpen) return S.inv.includes('brassKey')
    ? 'Hint: select the brass key in your inventory, then use it on the sea chest.'
    : 'Hint: something in the drawer will open the chest.';
  if (!S.crankFitted) return 'Hint: select the crank, then click the clock. The square hole below its dial is waiting.';
  if (!S.panelOpen) return 'Hint: listen. Gears are turning somewhere to your left, behind the books.';
  if (!S.inv.includes('ironKey')) return 'Hint: the third shelf hid a panel. Click the bookshelf and take what is inside.';
  if (!S.boltOpen && !S.lampOn) return 'Hint: look up. The numbers are already written above the door — 3 9 1 8.';
  if (!S.boltOpen) return 'Hint: the note says numbers hide until the light dies. Try the oil lamp, then look above the door.';
  if (!S.chainOpen) return 'Hint: select the iron key, then use it on the chain across the door.';
  return 'Hint: nothing holds the door now. Click it and walk into the morning.';
}

function doHint() {
  S.hintsUsed += 1;
  say(hintText());
  sfx('click');
  draw();
  return S.message;
}

// --- actions -----------------------------------------------------------------

function startGame() {
  runId += 1;
  const keepMuted = isMuted();
  S = freshState();
  S.screen = 'play';
  S.startedAt = Date.now();
  say('Locked in. The lamp is lit, the tide is high, and M. left this room the way he left everything: as a puzzle with good manners.');
  ensureAudio();
  sfx('creak');
  if (keepMuted !== isMuted()) toggleMute();
  draw();
}

function restartGame() {
  startGame();
  say('Again, then. The locks reset, the cat does not stir, and the clock still says 7:24.');
  draw();
}

function tryDial() {
  S.moves += 1;
  if (S.dial.every((d, i) => d === DIAL_CODE[i])) {
    S.drawerOpen = true;
    give('brassKey');
    give('note');
    S.modal = null;
    S.selected = null;
    say('7-2-4. The drawer sighs open: a brass key, and a note in a careful hand. Both are yours now.');
    sfx('unlock');
    draw();
    return true;
  }
  S.shakeUntil = performance.now() + 420;
  say(`The wheels read ${S.dial.join('-')} and the drawer stays shut, smug as furniture.`);
  sfx('denied');
  draw();
  return false;
}

function tryKeypad() {
  S.moves += 1;
  if (S.keypadEntry === KEYPAD_CODE) {
    S.boltOpen = true;
    S.modal = null;
    say('3-9-1-8. Deep in the door, the bolt slides back with a sound like a held breath let go.');
    sfx('bolt');
    setTimeout(() => sfx('chime'), 260);
    draw();
    return true;
  }
  S.keypadEntry = '';
  S.shakeUntil = performance.now() + 420;
  say('The keypad buzzes, offended, and forgets everything you told it.');
  sfx('denied');
  draw();
  return false;
}

function toggleLamp() {
  S.lampOn = !S.lampOn;
  ensureAudio();
  sfx('lamp', S.lampOn);
  if (!S.lampOn) {
    say('Darkness — and above the door, painted numbers wake in green-blue fire: 3 … and more beside it. M. always did hide things in plain sight.');
  } else {
    say('The lamp catches again, and the room remembers its colours. Whatever glowed above the door keeps its secret in the light.');
  }
  draw();
}

function escape() {
  S.escaped = true;
  S.screen = 'escaped';
  S.frozenElapsed = elapsed();
  const time = S.frozenElapsed;
  let grade = 'D';
  if (time <= 300 && S.moves <= 30 && S.hintsUsed === 0) grade = 'S';
  else if (time <= 480 && S.moves <= 42 && S.hintsUsed <= 2) grade = 'A';
  else if (time <= 720 && S.hintsUsed <= 4) grade = 'B';
  else if (time <= 1080) grade = 'C';
  S.finalStats = { time, moves: S.moves, hints: S.hintsUsed, catPets: S.catPets, grade };
  say('The door swings wide. Dawn, gulls, and the smell of a tide going out. You are free — and Biscuit, unhurried, follows you out.');
  sfx('escape');
  draw();
}

function activateHotspot(id) {
  if (S.screen !== 'play' || S.modal) return null;
  ensureAudio();
  S.moves += 1;
  switch (id) {
    case 'lamp':
      toggleLamp();
      break;
    case 'cat':
      S.catPets += 1;
      say(S.catPets === 1
        ? 'You scratch behind Biscuit\'s ear. He purrs like a small engine and does not open his eyes. Morale improves measurably.'
        : `Biscuit accepts pet number ${S.catPets} as his due. The purring resumes, deeper this time.`);
      sfx('purr');
      break;
    case 'desk':
      if (!S.drawerOpen) {
        S.modal = { kind: 'dial' };
        say('Three brass wheels, each numbered 0 to 9. The drawer wants a time, perhaps. Everything in this room wants a time.');
        sfx('click');
      } else openExamine('desk');
      break;
    case 'chest':
      if (!S.chestOpen && S.selected === 'brassKey') {
        S.chestOpen = true;
        give('crank');
        S.selected = null;
        say('The brass key turns like it was oiled yesterday. Inside, on folded sailcloth: a heavy iron crank. You take it.');
        sfx('unlock');
        setTimeout(() => sfx('creak'), 180);
      } else if (!S.chestOpen && S.inv.includes('brassKey')) {
        S.modal = { kind: 'examine', title: 'The sea chest', body: 'A brass padlock, well kept. The brass key in your pocket is exactly its size — select the key first, then use it here.' };
        sfx('click');
      } else if (!S.chestOpen) {
        S.modal = { kind: 'examine', title: 'The sea chest', body: 'A sea chest stencilled S.S. MERIDIAN, locked with a brass padlock. It is far too heavy to move and far too smug to force. You need its key.' };
        sfx('click');
      } else openExamine('chest');
      break;
    case 'clock':
      if (!S.crankFitted && S.selected === 'crank') {
        S.crankFitted = true;
        S.inv = S.inv.filter((i) => i !== 'crank');
        S.selected = null;
        say('The crank seats into the square hole with a clunk. You wind — and somewhere inside the walls, old gears remember their work…');
        sfx('creak');
        const myRun = runId;
        setTimeout(() => {
          if (myRun !== runId || S.panelOpen) return;
          S.panelOpen = true;
          say('A click from the bookshelf. On the third shelf, a row of false book-spines has swung open like a tiny door.');
          sfx('chime');
          draw();
        }, 900);
        // the clock ticks while it works
        [0, 220, 440, 660].forEach((d) => setTimeout(() => sfx('tick'), d));
      } else if (!S.crankFitted && S.inv.includes('crank')) {
        S.modal = { kind: 'examine', title: 'The pendulum clock', body: 'Stopped at 7:24, pendulum still swinging. The square winding hole below the dial matches the crank you are carrying — select the crank, then use it here.' };
        sfx('click');
      } else openExamine('clock');
      break;
    case 'shelf':
      if (S.panelOpen && !S.inv.includes('ironKey')) {
        give('ironKey');
        S.selected = null;
        say('Behind the false books: a niche, and in it an iron key, cold as a coin from the sea. You take it.');
        sfx('pickup');
      } else if (S.panelOpen) {
        S.modal = { kind: 'examine', title: 'The bookshelf', body: 'The false books hang open on their hinge, the niche behind them empty now. M. hid a key inside a library. Of course he did.' };
        sfx('click');
      } else openExamine('shelf');
      break;
    case 'keypad':
      if (!S.boltOpen) {
        S.modal = { kind: 'keypad' };
        say('Four digits. The little lamp burns red, patient as a lighthouse in reverse.');
        sfx('click');
      } else openExamine('keypad');
      break;
    case 'door':
      if (!S.chainOpen && S.selected === 'ironKey') {
        S.chainOpen = true;
        say('The iron key turns with a grinding song, and the chain slithers down into a heap at the door\'s foot.');
        sfx('unlock');
        setTimeout(() => sfx('bolt'), 200);
      } else if (S.boltOpen && S.chainOpen) {
        escape();
      } else {
        const left = [];
        if (!S.boltOpen) left.push('the keypad bolt');
        if (!S.chainOpen) left.push('the iron chain');
        S.modal = {
          kind: 'examine',
          title: 'The door',
          body: `Oak, iron, and no handle worth the name on this side. Still holding you: ${left.join(' and ')}.${!S.chainOpen && S.inv.includes('ironKey') ? ' The iron key you carry fits that padlock — select it first.' : ''}`,
        };
        sfx('click');
      }
      break;
    default:
      if (EXAMINE[id]) openExamine(id);
      else { S.moves -= 1; return null; }
  }
  draw();
  return id;
}

function selectItem(item) {
  if (!S.inv.includes(item)) return null;
  S.selected = S.selected === item ? null : item;
  if (S.selected) say(`${ITEM_NAMES[item]} in hand. Now — where does it belong?`);
  sfx('click');
  draw();
  return S.selected;
}

function clickInventory(item) {
  if (S.screen !== 'play' || S.modal) return null;
  ensureAudio();
  if (!S.inv.includes(item)) {
    say('An empty slot. This room is generous, eventually.');
    sfx('click');
    draw();
    return item;
  }
  if (item === 'note') {
    S.selected = 'note';
    S.modal = { kind: 'note' };
    say('You unfold the note. The handwriting is small, upright, and entirely too calm.');
    sfx('paper');
    draw();
    return item;
  }
  return selectItem(item) || item;
}

// --- drawing the interface ---------------------------------------------------

function addButton(label, x, y, w, h, action, scope = 'play', opts = {}) {
  buttons.push({ label, x, y, w, h, action, scope });
  const hovered = hover && hover.x >= x && hover.x <= x + w && hover.y >= y && hover.y <= y + h;
  c.fillStyle = opts.primary
    ? grad(c, 0, y, 0, y + h, [[0, hovered ? '#a87f35' : '#96702c'], [1, '#6e4f1e']])
    : grad(c, 0, y, 0, y + h, [[0, hovered ? '#3d4a5c' : '#2c3644'], [1, '#1e2733']]);
  rr(c, x, y, w, h, Math.min(10, h / 2));
  c.fill();
  c.strokeStyle = opts.primary ? '#e8c877' : 'rgba(201,164,92,0.65)';
  c.lineWidth = 1.6;
  rr(c, x, y, w, h, Math.min(10, h / 2));
  c.stroke();
  text(c, label, x + w / 2, y + h / 2 + 1, {
    font: opts.font || 'bold 16px Georgia, serif',
    color: opts.primary ? '#fff3d6' : '#e9dcbc',
  });
}

function drawHud() {
  c.fillStyle = grad(c, 0, 0, 0, 54, [[0, '#141c28'], [1, '#0e141f']]);
  c.fillRect(0, 0, W, 54);
  c.fillStyle = 'rgba(201,164,92,0.55)';
  c.fillRect(0, 53, W, 1.5);
  text(c, '⚓ The Tide-Clock Room', 18, 28, {
    font: 'bold 19px Georgia, serif', color: '#e8d5a0', align: 'left',
  });
  const pills = [
    ['1 DIAL', S.drawerOpen],
    ['2 PADLOCK', S.chestOpen],
    ['3 KEYPAD', S.boltOpen],
    ['CHAIN', S.chainOpen],
  ];
  pills.forEach(([label, done], i) => {
    const x = 318 + i * 112;
    c.fillStyle = done ? 'rgba(46,110,64,0.95)' : 'rgba(38,48,64,0.95)';
    rr(c, x, 13, 102, 28, 14); c.fill();
    c.strokeStyle = done ? '#7fd79a' : 'rgba(201,164,92,0.5)';
    c.lineWidth = 1.3;
    rr(c, x, 13, 102, 28, 14); c.stroke();
    text(c, (done ? '✓ ' : '') + label, x + 51, 28, {
      font: 'bold 12.5px Georgia, serif', color: done ? '#e6ffe9' : '#cbbd97',
    });
  });
  text(c, `⏱ ${fmtTime(elapsed())}`, 806, 28, { font: 'bold 16px Georgia, serif', color: '#d9e4f0' });
  text(c, `Moves ${S.moves}`, 884, 28, { font: '15px Georgia, serif', color: '#aebdd0' });
  if (S.screen === 'play') {
    addButton('Hint', 946, 11, 78, 32, () => doHint(), 'play', { font: 'bold 14px Georgia, serif' });
    addButton(isMuted() ? 'Unmute' : 'Mute', 1034, 11, 86, 32, () => { ensureAudio(); toggleMute(); draw(); }, 'play', { font: 'bold 14px Georgia, serif' });
    addButton('Restart', 1130, 11, 92, 32, () => restartGame(), 'play', { font: 'bold 14px Georgia, serif' });
  }
}

function drawInventory() {
  c.fillStyle = grad(c, 0, 644, 0, H, [[0, '#101722'], [1, '#0b1019']]);
  c.fillRect(0, 644, W, H - 644);
  c.fillStyle = 'rgba(201,164,92,0.55)';
  c.fillRect(0, 644, W, 1.5);
  text(c, 'INVENTORY', 18, 661, { font: 'bold 11.5px Georgia, serif', color: '#c9a45c', align: 'left' });
  if (S.selected) {
    text(c, `in hand: ${ITEM_NAMES[S.selected]}`, 432, 661, {
      font: 'italic 12px Georgia, serif', color: '#aebdd0', align: 'right',
    });
  }
  ITEM_ORDER.forEach((item, i) => {
    const x = 18 + i * 104, y = 678, w = 94, h = 34;
    const owned = S.inv.includes(item);
    const selected = S.selected === item;
    buttons.push({ label: ITEM_NAMES[item], x, y, w, h, action: () => clickInventory(item), scope: 'play' });
    c.fillStyle = selected ? 'rgba(150,112,44,0.55)' : owned ? 'rgba(44,56,74,0.95)' : 'rgba(24,32,44,0.7)';
    rr(c, x, y, w, h, 8); c.fill();
    c.strokeStyle = selected ? '#f0d488' : owned ? 'rgba(201,164,92,0.7)' : 'rgba(120,130,150,0.3)';
    c.lineWidth = selected ? 2.2 : 1.3;
    rr(c, x, y, w, h, 8); c.stroke();
    if (owned) {
      if (item === 'brassKey') drawKey(c, x + 21, y + h / 2, 0.58, '#e3b34e');
      else if (item === 'ironKey') drawKey(c, x + 21, y + h / 2, 0.58, '#aeb6c2');
      else if (item === 'crank') drawCrank(c, x + 21, y + h / 2, 0.6, -0.4);
      else {
        c.save();
        c.translate(x + 24, y + h / 2); c.rotate(-0.12);
        c.fillStyle = '#efe3c2'; rr(c, -11, -12, 22, 24, 2); c.fill();
        c.strokeStyle = 'rgba(90,70,40,0.8)'; c.lineWidth = 1.2;
        [-6, -1, 4].forEach((off) => { c.beginPath(); c.moveTo(-7, off); c.lineTo(7, off); c.stroke(); });
        c.restore();
      }
      text(c, ITEM_NAMES[item], x + 40, y + h / 2 + 1, { font: 'bold 12px Georgia, serif', color: '#f0e4c4', align: 'left' });
    } else {
      text(c, '· · ·', x + w / 2, y + h / 2, { font: '14px Georgia, serif', color: 'rgba(150,162,182,0.45)' });
    }
  });
  // objective + narration, right of the slots
  text(c, objective(), 452, 660, {
    font: 'bold 14.5px Georgia, serif', color: '#e8d5a0', align: 'left',
  });
  wrapText(c, S.message, 452, 686, 806, 17, {
    font: '14px Georgia, serif', color: '#d5deea', align: 'left',
  });
}

function panel(x, y, w, h, title) {
  const shake = performance.now() < S.shakeUntil ? Math.sin(performance.now() * 0.09) * 5 : 0;
  c.save();
  c.translate(shake, 0);
  c.fillStyle = 'rgba(6,9,16,0.45)';
  c.fillRect(-shake, 54, W, 590);
  c.fillStyle = grad(c, 0, y, 0, y + h, [[0, '#26313f'], [1, '#171f2a']]);
  rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = '#c9a45c'; c.lineWidth = 2;
  rr(c, x, y, w, h, 16); c.stroke();
  c.strokeStyle = 'rgba(201,164,92,0.35)'; c.lineWidth = 1;
  rr(c, x + 7, y + 7, w - 14, h - 14, 12); c.stroke();
  if (title) {
    text(c, title, x + w / 2, y + 42, { font: 'bold 27px Georgia, serif', color: '#f0dca8' });
    c.fillStyle = 'rgba(201,164,92,0.6)';
    c.fillRect(x + w / 2 - 70, y + 62, 140, 1.6);
  }
  return shake;
}

function drawModal() {
  if (!S.modal) return;
  const kind = S.modal.kind;
  if (kind === 'examine' || kind === 'note') {
    const x = 360, y = 176, w = 560, h = 348;
    const shake = panel(x, y, w, h, kind === 'note' ? 'A note in a careful hand' : S.modal.title);
    if (kind === 'note') {
      c.save();
      c.translate(x + w / 2, y + 168); c.rotate(-0.015);
      c.fillStyle = grad(c, 0, -84, 0, 84, [[0, '#f4ead0'], [1, '#e2d2ac']]);
      rr(c, -218, -84, 436, 168, 4); c.fill();
      c.strokeStyle = 'rgba(120,95,55,0.5)'; c.lineWidth = 1.4;
      rr(c, -218, -84, 436, 168, 4); c.stroke();
      wrapText(c, NOTE_TEXT, 0, -26, 380, 34, {
        font: 'italic 25px Georgia, serif', color: '#43331a',
      });
      c.restore();
    } else {
      wrapText(c, S.modal.body, x + w / 2, y + 118, w - 96, 27, {
        font: '18.5px Georgia, serif', color: '#e2e9f2',
      });
    }
    addButton('Close', x + w / 2 - 76, y + h - 66, 152, 44, () => { S.modal = null; sfx('click'); draw(); }, 'modal', { primary: true });
    c.restore();
    return;
  }
  if (kind === 'dial') {
    const x = 360, y = 120, w = 560, h = 500;
    panel(x, y, w, h, 'The desk drawer');
    wrapText(c, 'Three brass wheels. The drawer wants a time — the minute everything in this room stopped.', x + w / 2, y + 92, w - 110, 24, {
      font: 'italic 16.5px Georgia, serif', color: '#c3cfdf',
    });
    S.dial.forEach((digit, i) => {
      const cx = x + w / 2 + (i - 1) * 132;
      const cy = y + 252;
      addButton('▲', cx - 34, cy - 108, 68, 46, () => {
        S.dial[i] = (S.dial[i] + 1) % 10; sfx('dialTurn'); draw();
      }, 'modal', { font: 'bold 19px Georgia, serif' });
      // wheel window
      c.fillStyle = '#120c05';
      rr(c, cx - 44, cy - 52, 88, 104, 12); c.fill();
      c.fillStyle = grad(c, cx - 40, 0, cx + 40, 0, [[0, '#8a6527'], [0.5, '#e8c877'], [1, '#7a5a22']]);
      rr(c, cx - 38, cy - 46, 76, 92, 10); c.fill();
      c.strokeStyle = 'rgba(70,50,16,0.55)'; c.lineWidth = 1.6;
      [-28, 28].forEach((off) => { c.beginPath(); c.moveTo(cx - 38, cy + off); c.lineTo(cx + 38, cy + off); c.stroke(); });
      text(c, String((digit + 9) % 10), cx, cy - 42, { font: 'bold 20px Georgia, serif', color: 'rgba(70,50,16,0.55)' });
      text(c, String(digit), cx, cy + 2, { font: 'bold 52px Georgia, serif', color: '#33240c' });
      text(c, String((digit + 1) % 10), cx, cy + 44, { font: 'bold 20px Georgia, serif', color: 'rgba(70,50,16,0.55)' });
      addButton('▼', cx - 34, cy + 62, 68, 46, () => {
        S.dial[i] = (S.dial[i] + 9) % 10; sfx('dialTurn'); draw();
      }, 'modal', { font: 'bold 19px Georgia, serif' });
    });
    addButton('Try the drawer', x + w / 2 - 118, y + h - 78, 236, 50, () => tryDial(), 'modal', { primary: true, font: 'bold 19px Georgia, serif' });
    addButton('Close', x + w - 118, y + 22, 92, 38, () => { S.modal = null; sfx('click'); draw(); }, 'modal', { font: 'bold 14px Georgia, serif' });
    c.restore();
    return;
  }
  if (kind === 'keypad') {
    const x = 400, y = 120, w = 480, h = 500;
    panel(x, y, w, h, 'The keypad');
    wrapText(c, S.lampOn
      ? 'Four digits. The red lamp waits. Somewhere in this room, the numbers are written down.'
      : 'Four digits. Above the door, the paint is glowing. You know these numbers.', x + w / 2, y + 90, w - 100, 23, {
      font: 'italic 16px Georgia, serif', color: '#c3cfdf',
    });
    // entry display
    for (let i = 0; i < 4; i++) {
      const bx = x + w / 2 + (i - 1.5) * 62;
      c.fillStyle = '#0d1a14';
      rr(c, bx - 26, y + 126, 52, 58, 9); c.fill();
      c.strokeStyle = 'rgba(127,215,154,0.45)'; c.lineWidth = 1.4;
      rr(c, bx - 26, y + 126, 52, 58, 9); c.stroke();
      const ch = S.keypadEntry[i];
      text(c, ch || '·', bx, y + 157, {
        font: 'bold 34px "Courier New", monospace',
        color: ch ? '#ffb37d' : 'rgba(255,179,125,0.35)',
      });
    }
    const rows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['C', '0', '⌫']];
    rows.forEach((row, r) => {
      row.forEach((key, col) => {
        const bx = x + w / 2 + (col - 1) * 92 - 40;
        const by = y + 196 + r * 58;
        addButton(key, bx, by, 80, 52, () => {
          ensureAudio();
          if (key === 'C') S.keypadEntry = '';
          else if (key === '⌫') S.keypadEntry = S.keypadEntry.slice(0, -1);
          else if (S.keypadEntry.length < 4) S.keypadEntry += key;
          sfx('keypadBeep', key);
          draw();
        }, 'modal', { font: 'bold 22px Georgia, serif' });
      });
    });
    addButton('Enter', x + w / 2 - 118, y + h - 70, 236, 48, () => tryKeypad(), 'modal', { primary: true, font: 'bold 19px Georgia, serif' });
    addButton('Close', x + w - 118, y + 22, 92, 38, () => { S.modal = null; sfx('click'); draw(); }, 'modal', { font: 'bold 14px Georgia, serif' });
    c.restore();
  }
}

function drawTitle() {
  c.fillStyle = 'rgba(7,10,18,0.52)';
  c.fillRect(0, 54, W, 590);
  const x = 300, y = 118, w = 680, h = 478;
  c.fillStyle = grad(c, 0, y, 0, y + h, [[0, 'rgba(32,42,56,0.96)'], [1, 'rgba(18,25,36,0.97)']]);
  rr(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = '#c9a45c'; c.lineWidth = 2.2;
  rr(c, x, y, w, h, 18); c.stroke();
  c.strokeStyle = 'rgba(201,164,92,0.35)'; c.lineWidth = 1;
  rr(c, x + 8, y + 8, w - 16, h - 16, 14); c.stroke();
  text(c, '⚓', x + w / 2, y + 52, { font: '30px Georgia, serif', color: '#c9a45c' });
  text(c, 'The Tide-Clock Room', x + w / 2, y + 98, { font: 'bold 46px Georgia, serif', color: '#f0dca8' });
  text(c, 'a one-room escape, in lamplight and rain', x + w / 2, y + 134, {
    font: 'italic 17px Georgia, serif', color: '#aebdd0',
  });
  wrapText(c,
    'The keeper M. vanished the night the lighthouse light died, and his study has been locked ever since — from the inside. Tonight the tide is over the causeway, the clock still says 7:24, and the door has just clicked shut behind you. Three locks and a chain stand between you and the dawn. The cat, at least, is on your side.',
    x + w / 2, y + 178, w - 120, 26, { font: '17.5px Georgia, serif', color: '#e2e9f2' });
  wrapText(c,
    'Click to examine and use  ·  select an item, then click where it belongs  ·  H hint  ·  L lamp  ·  M mute  ·  R restart  ·  Tab + Enter for keyboard play',
    x + w / 2, y + 330, w - 140, 24, { font: '14.5px Georgia, serif', color: '#93a5bc' });
  addButton('Begin the escape', x + w / 2 - 140, y + h - 92, 280, 58, () => startGame(), 'title', {
    primary: true, font: 'bold 22px Georgia, serif',
  });
}

function drawEscaped() {
  const st = S.finalStats || { time: elapsed(), moves: S.moves, hints: S.hintsUsed, catPets: S.catPets, grade: '—' };
  const x = 268, y = 128, w = 540, h = 452;
  c.fillStyle = grad(c, 0, y, 0, y + h, [[0, 'rgba(38,40,54,0.94)'], [1, 'rgba(22,24,38,0.96)']]);
  rr(c, x, y, w, h, 18); c.fill();
  c.strokeStyle = '#e8c877'; c.lineWidth = 2.2;
  rr(c, x, y, w, h, 18); c.stroke();
  text(c, '🌅 You escaped!', x + w / 2, y + 56, { font: 'bold 40px Georgia, serif', color: '#f6e3ae' });
  wrapText(c,
    'Dawn over a falling tide. Behind you, the study door stands open and the clock, wound at last, ticks on past 7:24. Somewhere M. is smiling. Biscuit leads the way down the causeway.',
    x + w / 2, y + 102, w - 100, 25, { font: '16.5px Georgia, serif', color: '#e2e9f2' });
  const rows = [
    ['Time', fmtTime(st.time)],
    ['Moves', String(st.moves)],
    ['Hints used', String(st.hints)],
    ['Cat pets', String(st.catPets)],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 198 + i * 38;
    c.fillStyle = i % 2 ? 'rgba(255,240,210,0.04)' : 'rgba(255,240,210,0.08)';
    rr(c, x + 90, ry - 19, w - 180, 38, 9); c.fill();
    text(c, label, x + 118, ry, { font: '16.5px Georgia, serif', color: '#c3cfdf', align: 'left' });
    text(c, value, x + w - 118, ry, { font: 'bold 18px Georgia, serif', color: '#f0e4c4', align: 'right' });
  });
  text(c, `Grade  ${st.grade}`, x + w / 2, y + 198 + 4 * 38 + 4, {
    font: 'bold 30px Georgia, serif', color: '#f0d488',
  });
  addButton('Play again', x + w / 2 - 118, y + h - 72, 236, 52, () => restartGame(), 'escaped', {
    primary: true, font: 'bold 20px Georgia, serif',
  });
}

function drawHover() {
  if (S.screen !== 'play' || S.modal) return;
  let target = null;
  if (focusIdx >= 0) target = HOTSPOTS[focusIdx];
  else if (hover) target = HOTSPOTS.find((hs) => hover.x >= hs.x && hover.x <= hs.x + hs.w && hover.y >= hs.y && hover.y <= hs.y + hs.h);
  if (!target) { canvas.style.cursor = 'default'; return; }
  canvas.style.cursor = 'pointer';
  c.save();
  c.strokeStyle = 'rgba(240,212,136,0.95)';
  c.lineWidth = 2.2;
  c.setLineDash([8, 6]);
  rr(c, target.x + 2, target.y + 2, target.w - 4, target.h - 4, 10);
  c.stroke();
  c.setLineDash([]);
  const label = target.label;
  c.font = 'bold 14px Georgia, serif';
  const tw = c.measureText(label).width + 22;
  const lx = Math.max(8, Math.min(W - tw - 8, target.x + target.w / 2 - tw / 2));
  const ly = Math.max(60, target.y - 34);
  c.fillStyle = 'rgba(14,20,31,0.92)';
  rr(c, lx, ly, tw, 26, 13); c.fill();
  c.strokeStyle = 'rgba(201,164,92,0.7)'; c.lineWidth = 1.2;
  rr(c, lx, ly, tw, 26, 13); c.stroke();
  text(c, label, lx + tw / 2, ly + 14, { font: 'bold 14px Georgia, serif', color: '#f0e4c4' });
  c.restore();
}

function draw() {
  buttons = [];
  const t = shotMode ? 2.4 : performance.now() / 1000;
  drawRoom(c, t, S);
  drawHover();
  drawHud();
  drawInventory();
  if (S.screen === 'title') drawTitle();
  else if (S.screen === 'escaped') drawEscaped();
  else drawModal();
  if (statusEl) statusEl.textContent = S.message;
}

function loop() {
  frameCount += 1;
  draw();
  if (shotMode && frameCount >= 4) window.__shotReady = true;
  requestAnimationFrame(loop);
}

// --- input -------------------------------------------------------------------

function clickAt(x, y) {
  ensureAudio();
  const allowed = S.modal ? ['modal'] : S.screen === 'title' ? ['title'] : S.screen === 'escaped' ? ['escaped'] : ['play'];
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (!allowed.includes(b.scope)) continue;
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return b.label;
    }
  }
  if (S.screen === 'play' && !S.modal) {
    const hs = HOTSPOTS.find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
    if (hs) return activateHotspot(hs.id);
  }
  return null;
}

function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('pointermove', (ev) => {
  hover = toGameCoords(ev);
  focusIdx = -1;
});
canvas.addEventListener('pointerleave', () => { hover = null; });
canvas.addEventListener('pointerdown', (ev) => {
  const p = toGameCoords(ev);
  clickAt(p.x, p.y);
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key;
  if (key === 'Tab') {
    ev.preventDefault();
    if (S.screen === 'play' && !S.modal) {
      focusIdx = (focusIdx + (ev.shiftKey ? HOTSPOTS.length - 1 : 1)) % HOTSPOTS.length;
      say(`${HOTSPOTS[focusIdx].label}. Press Enter to use it.`);
      draw();
    }
    return;
  }
  if (key === 'Escape') {
    if (S.modal) { S.modal = null; sfx('click'); draw(); }
    return;
  }
  if (S.screen === 'title' && (key === 'Enter' || key === ' ')) { startGame(); return; }
  if (S.screen === 'escaped' && key === 'Enter') { restartGame(); return; }
  if (S.screen !== 'play') return;
  ensureAudio();
  if (S.modal && S.modal.kind === 'keypad') {
    if (/^[0-9]$/.test(key) && S.keypadEntry.length < 4) {
      S.keypadEntry += key; sfx('keypadBeep', key); draw();
    } else if (key === 'Backspace') {
      S.keypadEntry = S.keypadEntry.slice(0, -1); sfx('keypadBeep', 0); draw();
    } else if (key === 'Enter') tryKeypad();
    return;
  }
  if (S.modal && S.modal.kind === 'dial') {
    if (key === '1' || key === '2' || key === '3') {
      const i = Number(key) - 1;
      S.dial[i] = (S.dial[i] + 1) % 10; sfx('dialTurn'); draw();
    } else if (key === 'Enter') tryDial();
    return;
  }
  if (S.modal) {
    if (key === 'Enter' || key === ' ') { S.modal = null; draw(); }
    return;
  }
  const lower = key.toLowerCase();
  if (key === 'Enter' && focusIdx >= 0) activateHotspot(HOTSPOTS[focusIdx].id);
  else if (lower === 'h') doHint();
  else if (lower === 'l') { S.moves += 1; toggleLamp(); }
  else if (lower === 'm') { toggleMute(); draw(); }
  else if (lower === 'r') restartGame();
});

// --- deterministic screenshot staging -----------------------------------------

function stageShot(mode) {
  S = freshState();
  S.screen = 'play';
  S.frozenElapsed = 184;
  S.moves = 14;
  if (mode === 'room') {
    S.drawerOpen = true;
    S.chestOpen = true;
    S.inv = ['brassKey', 'note', 'crank'];
    S.selected = 'crank';
    S.dial = [7, 2, 4];
    say('The crank is heavy and honest in your hand. The clock across the room is waiting to be wound.');
  } else if (mode === 'dial') {
    S.dial = [7, 2, 0];
    S.moves = 6;
    S.frozenElapsed = 72;
    S.modal = { kind: 'dial' };
    say('Three brass wheels. 7… 2… one more number, the minute the light died.');
  } else if (mode === 'glow') {
    S.lampOn = false;
    S.drawerOpen = true;
    S.chestOpen = true;
    S.crankFitted = true;
    S.panelOpen = true;
    S.inv = ['brassKey', 'note', 'ironKey'];
    S.selected = 'ironKey';
    S.dial = [7, 2, 4];
    S.keypadEntry = '39';
    S.modal = { kind: 'keypad' };
    S.moves = 23;
    S.frozenElapsed = 261;
    say('In the dark, the paint above the door glows: 3 9 1 8. Your fingers find the keypad.');
  } else if (mode === 'escape') {
    S.drawerOpen = true;
    S.chestOpen = true;
    S.crankFitted = true;
    S.panelOpen = true;
    S.boltOpen = true;
    S.chainOpen = true;
    S.escaped = true;
    S.screen = 'escaped';
    S.inv = ['brassKey', 'note', 'ironKey'];
    S.dial = [7, 2, 4];
    S.keypadEntry = '3918';
    S.moves = 27;
    S.hintsUsed = 1;
    S.catPets = 3;
    S.frozenElapsed = 342;
    S.finalStats = { time: 342, moves: 27, hints: 1, catPets: 3, grade: 'A' };
    say('The door swings wide. Dawn, gulls, and the smell of a tide going out.');
  }
}

// --- test / automation surface -------------------------------------------------

window.__game = {
  state() {
    return {
      screen: S.screen,
      lampOn: S.lampOn,
      drawerOpen: S.drawerOpen,
      chestOpen: S.chestOpen,
      panelOpen: S.panelOpen,
      crankFitted: S.crankFitted,
      boltOpen: S.boltOpen,
      chainOpen: S.chainOpen,
      escaped: S.escaped,
      inv: [...S.inv],
      selected: S.selected,
      dial: [...S.dial],
      keypadEntry: S.keypadEntry,
      modal: S.modal ? S.modal.kind : null,
      locksDone: locksDone(),
      moves: S.moves,
      hintsUsed: S.hintsUsed,
      catPets: S.catPets,
      elapsed: elapsed(),
      muted: isMuted(),
      message: S.message,
      objective: objective(),
    };
  },
  clickAt,
  activate(id) {
    if (id === 'hint') return doHint();
    if (id === 'lamp' && S.screen === 'play' && !S.modal) return activateHotspot('lamp');
    return activateHotspot(id);
  },
  start: startGame,
  restart: restartGame,
  setDial(a, b, cc) {
    const arr = Array.isArray(a) ? a : [a, b, cc];
    S.dial = arr.map((d) => ((Number(d) % 10) + 10) % 10);
    draw();
    return [...S.dial];
  },
  setKeypad(v) {
    S.keypadEntry = String(v).replace(/[^0-9]/g, '').slice(0, 4);
    draw();
    return S.keypadEntry;
  },
  tryDial,
  tryKeypad,
  hint: doHint,
  select: selectItem,
  buttons() {
    return buttons.map((b) => ({ label: b.label, x: b.x + b.w / 2, y: b.y + b.h / 2 }));
  },
};

if (shotMode) stageShot(shotMode);
if (statusEl) statusEl.textContent = S.message;
draw();
requestAnimationFrame(loop);

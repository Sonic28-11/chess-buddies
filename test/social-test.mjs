// Accounts that outlive the browser: sign in, add each other as friends, and
// send a challenge that turns into a real board. No dependencies, no browser.
//
//   node test/social-test.mjs
//
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SERVER = path.join(here, '..', 'server.js');
const PORT = Number(process.env.TEST_PORT || 8098);
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(os.tmpdir(), 'chess-buddies-social-test');
fs.rmSync(DATA_DIR, { recursive: true, force: true });

let pass = 0;
const fails = [];
function ok(cond, label, extra) {
  if (cond) {
    pass += 1;
    return;
  }
  fails.push(label);
  console.log(`FAIL  ${label}`, extra === undefined ? '' : JSON.stringify(extra).slice(0, 400));
}

let srv = null;
function startServer() {
  srv = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(PORT), DATA_DIR },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stdout.on('data', () => {});
  srv.stderr.on('data', (d) => process.stderr.write(d));
  return new Promise((r) => setTimeout(r, 900));
}
function stopServer() {
  if (!srv) return Promise.resolve();
  const dead = new Promise((r) => srv.once('exit', r));
  srv.kill();
  srv = null;
  return dead;
}

// One cookie jar per person: the session is the account, exactly as in a browser.
function person(name) {
  const jar = { cookie: '' };
  const call = async (method, p, body) => {
    const res = await fetch(BASE + p, {
      method,
      headers: { 'content-type': 'application/json', ...(jar.cookie ? { cookie: jar.cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) jar.cookie = set.split(';')[0];
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };
  return { name, jar, call };
}

const ownerKey = () => JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'config.json'), 'utf8')).ownerKey;

async function main() {
  await startServer();

  // ---- accounts are real -------------------------------------------------
  const islam = person('Islam');
  const omar = person('Omar');
  const youssef = person('Youssef');

  const first = await islam.call('POST', '/api/session', { username: 'Islam', password: 'islam-pass-1' });
  ok(first.status === 200 && first.data.name === 'Islam', 'a new name and password makes an account', first.data);
  ok(!!islam.jar.cookie, 'and the browser gets a session cookie');

  const wrong = await person('x').call('POST', '/api/session', { username: 'Islam', password: 'not-it-1' });
  ok(wrong.status === 401, 'a wrong password is refused', wrong.status);

  const again = await person('y').call('POST', '/api/session', { username: 'islam', password: 'islam-pass-1' });
  ok(again.status === 200 && again.data.name === 'Islam', 'the same name in any case is the same account', again.data);

  await omar.call('POST', '/api/session', { username: 'Omar', password: 'omar-pass-1' });
  await youssef.call('POST', '/api/session', { username: 'Youssef', password: 'youssef-1' });
  const owner = person('owner');
  await owner.call('POST', '/api/session', { username: 'Sonic28_11', password: 'owner-pass-1', ownerKey: ownerKey() });

  const anon = await fetch(BASE + '/api/social');
  ok(anon.status === 401, 'friends need a signed-in session', anon.status);

  // ---- friends -----------------------------------------------------------
  let social = (await islam.call('GET', '/api/social')).data;
  ok(social.name === 'Islam' && social.friends.length === 0, 'a fresh account has no friends yet', social);

  let r = await islam.call('POST', '/api/friends/request', { name: 'Omar' });
  ok(r.status === 200 && r.data.outgoing.some((f) => f.name === 'Omar'), 'asking someone adds them to your outgoing list', r.data.outgoing);
  ok(r.data.friends.length === 0, 'and does not make them a friend yet', r.data.friends);

  const omarSocial = (await omar.call('GET', '/api/social')).data;
  ok(omarSocial.incoming.some((f) => f.name === 'Islam'), 'the request shows up on their side', omarSocial.incoming);

  r = await omar.call('POST', '/api/friends/accept', { name: 'Islam' });
  ok(r.status === 200 && r.data.friends.some((f) => f.name === 'Islam'), 'accepting makes them a friend', r.data.friends);
  ok(r.data.incoming.length === 0, 'and clears the request', r.data.incoming);
  const islamSocial = (await islam.call('GET', '/api/social')).data;
  ok(islamSocial.friends.some((f) => f.name === 'Omar') && islamSocial.outgoing.length === 0, 'both sides end up friends', islamSocial);

  r = await islam.call('POST', '/api/friends/request', { name: 'omar' });
  ok(r.data.friends.length === 1 && r.data.outgoing.length === 0, 'asking twice does not duplicate anything', r.data);

  r = await islam.call('POST', '/api/friends/request', { name: 'Nobody' });
  ok(r.status === 404, 'asking a name that does not exist is refused', r.status);
  r = await islam.call('POST', '/api/friends/request', { name: 'Islam' });
  ok(r.status === 400, 'you cannot add yourself', r.status);

  // asking back is the same as accepting
  await youssef.call('POST', '/api/friends/request', { name: 'Omar' });
  r = await omar.call('POST', '/api/friends/request', { name: 'Youssef' });
  ok(r.status === 200 && r.data.friends.some((f) => f.name === 'Youssef'), 'asking someone who already asked you makes you friends', r.data.friends);

  // ---- finding people ----------------------------------------------------
  let found = (await islam.call('GET', '/api/people?q=om')).data.people;
  ok(found.length === 1 && found[0].name === 'Omar' && found[0].friend === true, 'search finds a friend and says so', found);
  found = (await islam.call('GET', '/api/people?q=yous')).data.people;
  ok(found.length === 1 && found[0].friend === false, 'search also finds people you have not added', found);
  ok((await islam.call('GET', '/api/people?q=o')).data.people.length === 0, 'one letter is too little to search on');
  ok(!(await islam.call('GET', '/api/people?q=isl')).data.people.some((p) => p.name === 'Islam'), 'you never find yourself');

  // ---- challenges --------------------------------------------------------
  r = await youssef.call('POST', '/api/challenges', { name: 'Islam', time: 5, color: 'w' });
  ok(r.status === 403, 'you can only challenge a friend', r.status);

  r = await islam.call('POST', '/api/challenges', { name: 'Omar', time: 5, color: 'w' });
  ok(r.status === 200 && !!r.data.id, 'a friend can be challenged', r.data);
  const challengeId = r.data.id;
  ok(r.data.challenges.outgoing.some((c) => c.id === challengeId && c.state === 'open'), 'the challenge waits in your list', r.data.challenges.outgoing);

  const omarIncoming = (await omar.call('GET', '/api/social')).data.challenges.incoming;
  ok(omarIncoming.length === 1 && omarIncoming[0].from === 'Islam' && omarIncoming[0].time === 5, 'and lands on their side with the time control', omarIncoming);

  r = await youssef.call('POST', '/api/challenges/accept', { id: challengeId });
  ok(r.status === 403, 'somebody else cannot accept it', r.status);

  r = await omar.call('POST', '/api/challenges/accept', { id: challengeId });
  ok(r.status === 200 && !!r.data.code, 'accepting makes a room', r.data);
  const code = r.data.code;
  ok(r.data.color === 'b', 'the challenger keeps the colour they picked', r.data.color);
  ok(r.data.challenges.incoming.length === 0, 'and the challenge leaves the list', r.data.challenges.incoming);

  const afterAccept = (await islam.call('GET', '/api/social')).data.challenges.outgoing;
  ok(afterAccept.some((c) => c.id === challengeId && c.state === 'accepted' && c.roomCode === code), 'the challenger is told the room code', afterAccept);

  // ---- the board it made -------------------------------------------------
  const asWhite = (await islam.call('GET', `/api/rooms/${code}`)).data;
  const asBlack = (await omar.call('GET', `/api/rooms/${code}`)).data;
  ok(asWhite.you.color === 'w' && asBlack.you.color === 'b', 'both players are seated the right way round', { w: asWhite.you, b: asBlack.you });
  ok(asWhite.status === 'playing' && asBlack.status === 'playing', 'and the game is already going', asWhite.status);
  ok(asWhite.timeControl.minutes === 5 && asBlack.clock && asBlack.clock.w !== null, 'with the clock the challenge asked for', asWhite.timeControl);
  ok(asWhite.chat.some((m) => m.system && m.text.includes('challenged')), 'the table says who challenged whom', asWhite.chat);

  const move = await islam.call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' });
  ok(move.status === 200 && move.data.moves.length === 1, 'white can move', move.status);
  const notYours = await omar.call('POST', `/api/rooms/${code}/move`, { from: 'e2', to: 'e4' });
  ok(notYours.status === 400, 'black cannot move white pieces', notYours.status);
  const reply = await omar.call('POST', `/api/rooms/${code}/move`, { from: 'e7', to: 'e5' });
  ok(reply.status === 200 && reply.data.moves.length === 2, 'black answers', reply.status);
  const outOfTurn = await omar.call('POST', `/api/rooms/${code}/move`, { from: 'd7', to: 'd5' });
  ok(outOfTurn.status === 409, 'and cannot move twice in a row', outOfTurn.status);

  // a fresh sign-in on another device is still the same seat
  const phone = person('Islam-phone');
  await phone.call('POST', '/api/session', { username: 'Islam', password: 'islam-pass-1' });
  const onPhone = (await phone.call('GET', `/api/rooms/${code}`)).data;
  ok(onPhone.you.color === 'w', 'the same account on another device still has the seat', onPhone.you);

  // ---- the coach is still only the owner's ------------------------------
  const hint = await islam.call('POST', `/api/rooms/${code}/hint`, {});
  ok(hint.status === 403, 'a friend asking for a hint still gets nothing', hint.status);
  const ownerHint = await owner.call('POST', `/api/rooms/${code}/hint`, {});
  ok(ownerHint.status === 403 || ownerHint.status === 200, 'the owner path is untouched', ownerHint.status);

  // ---- declining and cancelling -----------------------------------------
  r = await omar.call('POST', '/api/challenges', { name: 'Islam', time: 0, color: 'random' });
  const id2 = r.data.id;
  ok((await islam.call('GET', '/api/social')).data.challenges.incoming.some((c) => c.id === id2 && c.time === 0), 'a no-clock challenge arrives as a no-clock challenge');
  r = await islam.call('POST', '/api/challenges/decline', { id: id2 });
  ok(r.status === 200 && r.data.challenges.incoming.length === 0, 'declining clears it', r.data.challenges);
  ok((await omar.call('GET', '/api/social')).data.challenges.outgoing.length === 0, 'and the sender stops waiting', true);

  r = await islam.call('POST', '/api/challenges', { name: 'Omar', time: 3, color: 'b' });
  const id3 = r.data.id;
  r = await islam.call('POST', '/api/challenges/decline', { id: id3 });
  ok(r.status === 200 && !r.data.challenges.outgoing.some((c) => c.id === id3), 'the sender can take a challenge back', r.data.challenges.outgoing);
  ok((await omar.call('GET', '/api/social')).data.challenges.incoming.length === 0, 'and it is gone for the other side too');

  // ---- unfriending -------------------------------------------------------
  r = await islam.call('POST', '/api/friends/remove', { name: 'Omar' });
  ok(r.status === 200 && r.data.friends.length === 0, 'a friend can be removed', r.data.friends);
  ok((await omar.call('GET', '/api/social')).data.friends.every((f) => f.name !== 'Islam'), 'and it is gone on their side too');

  // ---- it all survives a restart ----------------------------------------
  await stopServer();
  await startServer();

  const islamAfter = person('Islam-again');
  await islamAfter.call('POST', '/api/session', { username: 'Islam', password: 'islam-pass-1' });
  const omarAfter = person('Omar-again');
  await omarAfter.call('POST', '/api/session', { username: 'Omar', password: 'omar-pass-1' });

  // the same browser cookie still works: a restart does not sign anyone out
  const sameCookie = await omar.call('GET', '/api/social');
  ok(sameCookie.status === 200 && sameCookie.data.name === 'Omar', 'the session cookie survives a server restart', sameCookie.status);

  const afterRestart = (await omarAfter.call('GET', '/api/social')).data;
  ok(afterRestart.name === 'Omar' && afterRestart.friends.some((f) => f.name === 'Youssef'), 'accounts and friends survive a restart', afterRestart.friends);
  const roomAfter = (await islamAfter.call('GET', `/api/rooms/${code}`)).data;
  ok(roomAfter && roomAfter.moves.length === 2, 'and so does the board the challenge made', roomAfter && roomAfter.moves.length);
  ok(roomAfter.you.color === 'w', 'with the seat still yours after a restart', roomAfter.you);

  await stopServer();
}

try {
  await main();
} catch (err) {
  fails.push('threw: ' + err.message);
  console.log('FAIL  threw', err.stack);
} finally {
  await stopServer();
}

console.log(`\n${pass} passed, ${fails.length} failed`);
if (fails.length) {
  for (const f of fails) console.log('  - ' + f);
  process.exit(1);
}

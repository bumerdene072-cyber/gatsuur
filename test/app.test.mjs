import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { randomUUID } from 'node:crypto';
import { classic, items } from '../public/catalogGenerator1000.js';
import { branches, clearance, distanceSquared, hangsNearBranch, opensAt, pointAt, seedOrnaments } from '../public/tree-model.js';

const seeds = seedOrnaments(items);
test('catalog categories and deterministic branch distribution', () => {
  const totals = [220,220,180,200,180];
  totals.forEach((minimum, category) => assert.ok(items.filter(item=>item.category === category).length >= minimum));
  assert.equal(new Set(items.map(item=>item.name)).size, items.length);
  assert.ok(items.filter(item=>item.signature).length >= 90);
  assert.ok(items.filter(item=>!item.signature).length >= 910);
  assert.equal(seeds.length,1080);
  assert.deepEqual(seeds,seedOrnaments(items));
  assert.equal(new Set(branches.map(branch=>branch.tier)).size,36);
  for(const [index, ornament] of seeds.entries()) {
    assert.ok(hangsNearBranch(ornament.point));
    assert.ok(seeds.slice(0,index).every(other=>distanceSquared(other.point,ornament.point)>=clearance**2));
  }
});
test('server locks private wish text and audio, saves placements and reveals after midnight',async t=>{
  const folder = await mkdtemp(join(tmpdir(),'wish-integration-'));
  const database = join(folder,'test.sqlite');
  const clockFile = join(folder,'clock.mjs');
  t.after(()=>rm(folder,{recursive:true,force:true}));
  const portServer = createServer();
  portServer.listen(0,'127.0.0.1');
  await once(portServer,'listening');
  const port = portServer.address().port;
  await new Promise(resolve=>portServer.close(resolve));

  let child;
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child,'exit');
    child.kill();
    await exited;
  }
  t.after(stop);
  const base = 'http://127.0.0.1:' + port;
  let cookie;
  async function start(now) {
    await writeFile(clockFile,'Date.now = () => ' + now + ';');
    child = spawn(process.execPath,['--import',clockFile,'server.mjs'],
      {env:{...process.env,PORT:String(port),WISH_DATABASE:database},stdio:'inherit'});
    for(let attempt=0;attempt<40;attempt++) {
      try {await fetch(base); return;} catch {await new Promise(resolve=>setTimeout(resolve,50));}
    }
    throw new Error('Server did not start');
  }
  async function request(path, data, headers={}) {
    const options = {headers:{...headers}};
    if (cookie) options.headers.Cookie = cookie;
    if (data !== undefined) {
      options.method = 'POST';
      options.body = JSON.stringify(data);
      options.headers['Content-Type'] = 'application/json';
    }
    const response = await fetch(base+path,options);
    cookie ||= response.headers.get('set-cookie')?.split(';')[0];
    return response;
  }

  await start(opensAt-1000);
  const initial = await (await request('/api/tree')).json();
  assert.equal(initial.wishes.length,1080);
  assert.equal(initial.opensAt,opensAt);
  assert.ok(initial.wishes.every(wish=>!('message' in wish)));
  const point = branches.flatMap(branch=>[.93,.77,.63,.50].map(t=>pointAt(branch,t))).find(point=>
    seeds.every(wish=>distanceSquared(wish.point,point)>=clearance**2));
  assert.ok(point);
  const create = {name:'Бороо',message:'Нууц хүсэл',item:'11-0',point,request:randomUUID(),audio:'T2dnUw==',mime:'audio/ogg'};
  assert.equal((await request('/api/wishes',{...create,point:[0,99,0]})).status,400);
  assert.equal((await request('/api/wishes',create,{Origin:'https://example.invalid'})).status,403);
  assert.equal((await request('/api/wishes',{...create,point:seeds[0].point})).status,409);
  const submitted = await request('/api/wishes',create);
  assert.equal(submitted.status,201);
  const {wish, wallet: initialWallet} = await submitted.json();
  assert.deepEqual(wish.point,point);
  assert.equal((await (await request('/api/wishes',create)).json()).wish.id,wish.id);
  assert.equal((await request('/api/wishes',{...create,request:randomUUID()})).status,409);
  const path = '/api/wishes/' + wish.id;
  const locked = await (await request(path+'?preview=1')).json();
  assert.equal(locked.locked,true);
  assert.equal(locked.message,undefined);
  assert.equal((await request(path+'/audio')).status,404);
  assert.equal((await request('/api/wallet/demo',{})).status,410);
  assert.equal((await request('/api/wallet/mystery',{})).status,410);
  assert.ok(items.every(item=>item.price===0));
  assert.equal(initialWallet.balance,3000);
  await stop();

  await start(opensAt);
  const revealed = await (await request(path)).json();
  assert.equal(revealed.locked,false);
  assert.equal(revealed.message,create.message);
  const audio = await request(revealed.audio);
  assert.equal(audio.headers.get('content-type'),'audio/ogg');
  assert.equal(await audio.text(),'OggS');
  const after = await (await request('/api/tree')).json();
  assert.equal(after.wishes.length,1081);
  assert.equal(after.wallet.balance,3000);
  await stop();
});

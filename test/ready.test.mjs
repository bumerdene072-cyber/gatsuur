import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readyItems} from '../public/ready-catalog.js';
import {items, byId} from '../public/catalogGenerator1000.js';
import {assetFor} from '../public/imported-models.js';
test('29 bundled CC0 source models and every catalog item are free',()=>{
 assert.equal(readyItems.length,29);
 assert.ok(items.every(item=>item.price===0));
 for(const item of readyItems){
  assert.equal(byId.get(item.id),item);
  assert.equal(assetFor(item),item.asset);
  const b=readFileSync(new URL('../public/models/'+item.asset+'.glb',import.meta.url));
  assert.equal(b.subarray(0,4).toString(),'glTF');
  assert.equal(b.readUInt32LE(8),b.length);
  const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
  assert.equal(json.meshes.length,1);
  assert.equal(json.meshes[0].primitives.length,1);
  assert.ok(json.accessors[json.meshes[0].primitives[0].attributes.POSITION].count>0);
  assert.equal(item.license,'CC0-1.0');
 }
});
test('uploaded fir model is optimized and has baked PBR textures',()=>{
 const b=readFileSync(new URL('../public/models/user-fir.glb',import.meta.url));
 assert.equal(b.subarray(0,4).toString(),'glTF');
 assert.equal(b.readUInt32LE(8),b.length);
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 const primitive=j.meshes[0].primitives[0];
 assert.ok(j.accessors[primitive.indices].count/3<=21000);
 assert.ok(j.materials[0].pbrMetallicRoughness.baseColorTexture);
 assert.ok(j.materials[0].normalTexture);
 assert.ok(b.length<2_000_000);
});

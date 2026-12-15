import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {premiumItems} from '../public/premium-catalog.js';
import {premiumModel} from '../public/premium-models.js';
import {assetFor} from '../public/imported-models.js';
import {byId} from '../public/catalogGenerator1000.js';
const context=vm.createContext({console});
vm.runInContext(readFileSync(new URL('../public/vendor/three.min.js',import.meta.url),'utf8'),context);
const T=context.THREE;
test('108 individually addressable premium designs have valid full and mobile 3D meshes',()=>{
 assert.equal(premiumItems.length,108);
 assert.equal(new Set(premiumItems.map(i=>i.asset)).size,108);
 const fingerprints=new Set();
 for(const item of premiumItems){
  assert.equal(byId.get(item.id),item);
  assert.equal(assetFor(item),item.asset);
  for(const far of [false,true]){
   const {geometry,material,top}=premiumModel(T,item.asset,far,null);
   const {position,normal,color}=geometry.attributes;
   assert.ok(position.count>0 && position.count%3===0);
   assert.equal(position.count,normal.count);
   assert.equal(position.count,color.count);
   assert.ok(position.array.every(Number.isFinite));
   assert.ok(normal.array.every(Number.isFinite));
   assert.ok(top>0 && top<=1.001);
   assert.equal(material.vertexColors,true);
   if(!far) fingerprints.add(Array.from(position.array.slice(-120)).join(',')+position.count+Array.from(color.array.slice(-30)).join(','));
   geometry.dispose(); material.dispose();
  }
 }
 assert.equal(fingerprints.size,108);
});

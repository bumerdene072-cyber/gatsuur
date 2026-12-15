import {test} from 'node:test';
import assert from 'node:assert/strict';
import {storyCopy,storyThemes,countdownParts} from '../public/share-story.js';
import {opensAt} from '../public/tree-model.js';
test('countdown is accurate at day boundaries and never becomes negative',()=>{
 assert.deepEqual(countdownParts(opensAt,opensAt-90061000),{seconds:90061,values:[1,1,1,1]});
 assert.deepEqual(countdownParts(opensAt,opensAt-1).values,[0,0,0,1]);
 assert.deepEqual(countdownParts(opensAt,opensAt).values,[0,0,0,0]);
 assert.deepEqual(countdownParts(opensAt,opensAt+60000).values,[0,0,0,0]);
});
test('three Story styles always keep actual wish text and audio private',()=>{
 assert.equal(Object.keys(storyThemes).length,3);
 const wish={name:'Бороо',message:'SECRET',audio:'PRIVATE'};
 for(const open of [true,false]){
  const copy=storyCopy(wish,open);
  const text=JSON.stringify(copy);
  assert.ok(text.includes('Бороо'));
  assert.ok(!text.includes('SECRET')&&!text.includes('PRIVATE'));
  assert.equal(storyCopy(null,open).callout,'Бүгдэд нээлттэй · Үнэгүй');
 }
});

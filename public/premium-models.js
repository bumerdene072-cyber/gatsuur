// Original three-dimensional ornament meshes. Each design is made of solid
// geometry, with baked per-vertex colors and a shared PBR material for instancing.
export function premiumModel(T,name,far,environment) {
 const [,typeString,variantString]=name.split('-'), type=+typeString,v=+variantString;
 const gold=['#d7aa55','#b4c8df','#f0adbb'][v], cream='#fff3d8', dark='#28364b', red='#b72240', green='#24765c';
 const parts=[], q=far?8:24, pi=Math.PI;
 function part(g,c,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
  g.applyMatrix4(m); const p=g.index?g.toNonIndexed():g; if(p!==g)g.dispose();
  const count=p.attributes.position.count, col=new T.Color(c).convertSRGBToLinear(), rgb=new Float32Array(count*3);
  for(let i=0;i<count;i++)col.toArray(rgb,i*3);p.setAttribute('color',new T.BufferAttribute(rgb,3));parts.push(p);
 }
 const ball=(c,x,y,z,a,b=a,d=a)=>part(new T.SphereGeometry(1,q,Math.max(6,q/2)),c,x,y,z,a,b,d);
 const box=(c,x,y,z,a,b,d,rz=0)=>part(new T.BoxGeometry(a,b,d),c,x,y,z,1,1,1,0,0,rz);
 const cone=(c,x,y,z,a,b,h,rz=0)=>part(new T.CylinderGeometry(a,b,h,q),c,x,y,z,1,1,1,0,0,rz);
 const ring=(c,x,y,z,r,t,rx=0,ry=0)=>part(new T.TorusGeometry(r,t,far?4:8,q),c,x,y,z,1,1,1,rx,ry);
 function rod(c,a,b,r=.04){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),g=new T.CylinderGeometry(r,r,d.length(),q);g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())));const mid=A.add(B).multiplyScalar(.5);part(g,c,mid.x,mid.y,mid.z);}
 function shape(c,pts,depth=.22,x=0,y=0,z=0){const s=new T.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();part(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:far?1:3,bevelSize:.035,bevelThickness:.035,curveSegments:q}),c,x,y,z-depth/2);}
 function star(c,n,r=.8,inner=.38){shape(c,Array.from({length:n*2},(_,i)=>{const a=pi/2+i*pi/n,R=i%2?inner:r;return [Math.cos(a)*R,Math.sin(a)*R]}),.18);}
 function eyes(y,z){for(const x of [-.13,.13])ball(dark,x,y,z,.045);}
 function ornamentBall(){ball(gold,0,0,0,.66);for(let i=0;i<6+v*2;i++)ring(cream,0,0,0,.65,.025,pi/2,i*pi/(6+v*2));}
 switch(type){
 case 0: part(new T.IcosahedronGeometry(.8,v),gold);ring(cream,0,0,0,.73,.035,pi/2);break;
 case 1: ornamentBall();break;
 case 2: part(new T.LatheGeometry([[0,-.93],[.22,-.7],[.49,-.25],[.55,.05],[.35,.45],[.12,.78],[0,.83]].map(p=>new T.Vector2(...p)),q),gold);for(let i=0;i<3+v;i++)ring(cream,0,-.2+i*.12,0,.48-i*.035,.023,pi/2);break;
 case 3: cone(gold,0,-.36,0,.59,.65,.22);for(let i=0;i<5+v;i++){let a=i*2*pi/(5+v);cone(gold,.44*Math.cos(a),.02,.44*Math.sin(a),0,.17,.7);ball(red,.44*Math.cos(a),.41,.44*Math.sin(a),.09);}break;
 case 4: shape(gold,Array.from({length:48},(_,i)=>{let a=2*pi*i/48;return [.043*16*Math.sin(a)**3,.046*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]}),.32);ball(cream,0,.03,.22,.12+v*.03);break;
 case 5: star(gold,5+v,.85,.39);ball(cream,0,0,.16,.16);break;
 case 6: box(red,0,0,0,1.12,1.08,1.04);box(gold,0,0,0,.18,1.1,1.07);box(gold,0,0,0,1.14,1.1,.16);ring(gold,-.22,.64,0,.21,.06,0,.2);ring(gold,.22,.64,0,.21,.06,0,-.2);break;
 case 7: ball(cream,0,-.35,0,.48);ball(cream,0,.29,0,.34);eyes(.36,.3);cone('#ed793a',0,.23,.36,.06,0,.25);cone(dark,0,.67,0,.24,.24,.27);cone(dark,0,.54,0,.39,.39,.07);for(let i=0;i<3;i++)ball(red,0,-.15-i*.16,.45,.04);break;
 case 8: cone(red,0,.11,0,0,.6,1.2,-.23-v*.14);ring(cream,0,-.47,0,.54,.11,pi/2);ball(cream,.17+v*.1,.7,0,.17);break;
 case 9: part(new T.LatheGeometry([[0,.75],[.14,.74],[.3,.54],[.36,.2],[.43,-.19],[.72,-.55],[.72,-.66],[.61,-.65],[.35,-.4],[0,-.4]].map(p=>new T.Vector2(...p)),q),gold);ring(cream,0,-.52,0,.67,.045,pi/2);ball(gold,0,-.65,0,.12);break;
 case 10: {const curve=new T.CatmullRomCurve3([new T.Vector3(0,-.8,0),new T.Vector3(0,.35,0),new T.Vector3(.15,.65,0),new T.Vector3(.43,.65,0),new T.Vector3(.62,.35,0)]);for(let i=0;i<12+v*2;i++){const n=12+v*2;const c=new T.CatmullRomCurve3([curve.getPoint(i/n),curve.getPoint((i+.5)/n),curve.getPoint((i+1)/n)]);part(new T.TubeGeometry(c,4,.115,far?6:12,false),i%2?cream:red);}break;}
 case 11: for(let i=0;i<3+v;i++)cone(i%2?cream:green,0,-.5+i*.29,0,0,.69-i*.09,.62);cone(gold,0,.79+v*.29,0,0,.11,.25);break;
 case 12: ball('#916139',0,-.25,0,.48,.56,.37);ball('#916139',0,.39,0,.42);for(const x of [-.35,.35]){ball('#916139',x,.7,0,.17);ball(cream,x,.7,.1,.09);ball('#916139',x,-.5,.2,.2);}ball(cream,0,.23,.34,.22,.15,.11);eyes(.45,.38);ball(dark,0,.28,.45,.065);break;
 case 13: ball(cream,0,-.28,0,.42,.53,.35);ball(cream,0,.28,0,.37);for(const x of [-.16,.16]){ball(cream,x,.78,0,.13,.41,.12);ball('#e99aaf',x,.79,.105,.06,.29,.03);}eyes(.34,.33);ball(red,0,.18,.35,.06);break;
 case 14: ball(gold,0,-.26,0,.45,.54,.36);ball(gold,0,.36,0,.43);for(const x of [-.27,.27])cone(gold,x,.76,0,0,.18,.37,x*.8);eyes(.42,.4);ball(red,0,.22,.39,.06);for(const sign of [-1,1])for(let i=0;i<3;i++)rod(cream,[sign*.12,.17,.4],[sign*.45,.10+i*.075,.4],.009);break;
 case 15: ball(dark,0,-.14,0,.47,.72,.4);ball(cream,0,-.21,.22,.35,.55,.23);ball(dark,0,.52,0,.33);eyes(.58,.31);cone(gold,0,.43,.33,.04,.13,.19,-pi/2);for(const x of [-.3,.3])ball(gold,x,-.77,.16,.2,.09,.23);break;
 case 16: ball('#835437',0,0,0,.55,.74,.38);for(const x of [-.22,.22]){ball(cream,x,.3,.29,.24,.24,.12);ball(dark,x,.3,.39,.09);cone(gold,x,.7,0,0,.16,.28);}cone(gold,0,.08,.37,0,.09,.18,pi);break;
 case 17: ball('#d76a30',0,-.25,0,.45,.5,.37);ball('#d76a30',0,.35,0,.4);for(const x of [-.29,.29])cone('#d76a30',x,.73,0,0,.19,.38,x*.6);ball(cream,0,.18,.25,.28,.22,.16);eyes(.43,.35);ball(dark,0,.19,.41,.06);ball('#d76a30',.55,-.38,0,.24,.52,.22);break;
 case 18: ball(gold,0,0,0,.56);for(let i=0;i<2+v;i++)ring(cream,0,0,0,.72+i*.09,.035,1.1,.2);break;
 case 19: {const pts=[];for(let i=0;i<=32;i++){let a=-pi/2+i*pi*2/32;pts.push([.7*Math.cos(a),.75*Math.sin(a)]);}const s=new T.Shape();s.absarc(0,0,.77,0,2*pi,false);const hole=new T.Path();hole.absarc(.37,.1,.64,0,2*pi,true);/* crescent outline via intersecting arcs */shape(gold,Array.from({length:26},(_,i)=>{let a=pi/3+i*4*pi/3/25;return [.77*Math.cos(a),.77*Math.sin(a)]}).concat(Array.from({length:25},(_,i)=>{let a=4*pi/3-i*2*pi/3/24;return [.38+.56*Math.cos(a),.67*Math.sin(a)]})),.22);break;}
 case 20: cone(cream,0,0,0,.28,.34,1.05);cone(red,0,.73,0,0,.28,.43);ball('#74badc',0,.17,.29,.15);for(const x of [-.35,.35])cone(red,x,-.48,0,0,.19,.5);cone(gold,0,-.7,0,.23,.15,.25);break;
 case 21: ball(gold,0,-.1,0,.81,.23,.7);ball('#77bfd8',0,.14,0,.38,.3,.35);for(let i=0;i<6+v;i++){let a=i*2*pi/(6+v);ball(cream,.6*Math.cos(a),-.07,.55*Math.sin(a),.06);}break;
 case 22: part(new T.LatheGeometry([[0,-.7],[.35,-.68],[.55,-.37],[.43,.1],[.21,.38],[.22,.56],[.35,.62],[.35,.69]].map(p=>new T.Vector2(...p)),q),gold);ring(cream,0,.57,0,.31,.04,pi/2);ball(red,0,-.15,.49,.14);break;
 case 23: ring(gold,0,.5,0,.33,.09);rod(gold,[0,.2,0],[0,-.66,0],.09);for(let i=0;i<2+v;i++)box(gold,.13,-.56+i*.16,0,.28,.1,.12);break;
 case 24: ball('#9c4e2c',0,-.38,0,.47,.46,.15);ball('#9c4e2c',0,.02,0,.34,.35,.15);box(gold,0,.53,0,.16,.76,.12);box(cream,0,.89,0,.26,.23,.16);ball(dark,0,-.14,.145,.13,.13,.025);for(let i=0;i<4+v;i++)rod(cream,[-.05+i*.02,-.53,.18],[-.05+i*.02,.9,.18],.005);break;
 case 25: part(new T.CylinderGeometry(.74,.74,.1,q),dark,0,0,0,1,1,1,pi/2);for(let i=0;i<5+v;i++)ring(gold,0,0,.065,.32+i*.06,.008);ball(red,0,0,.08,.23,.23,.025);break;
 case 26: box(dark,0,0,0,1.28,.78,.52);box(gold,0,.44,0,.44,.19,.42);part(new T.CylinderGeometry(.31,.36,.26,q),gold,0,0,.36,1,1,1,pi/2);ball('#426c85',0,0,.51,.24,.24,.08);break;
 case 27: ball(dark,0,0,0,.75,.4,.23);for(const x of [-.49,.49])ball(dark,x,-.26,0,.27,.4,.23);box(cream,-.39,0,.22,.3,.08,.06);box(cream,-.39,0,.22,.08,.3,.06);for(let i=0;i<4;i++)ball(gold,.4+.12*Math.cos(i*pi/2),.12*Math.sin(i*pi/2),.23,.06);break;
 case 28: cone(gold,0,-.23,0,.13,.12,.9);ball(dark,0,.46,0,.33,.35,.32);for(let i=0;i<5+v;i++)ring(gold,0,.2+i*.08,0,.28,.014,pi/2);break;
 case 29: for(const y of [-.7,.7])cone(gold,0,y,0,.48,.48,.12);for(const y of [-.31,.31])cone(cream,0,y,0,y>0?.38:.04,y>0?.04:.38,.62);for(const x of [-.4,.4])rod(gold,[x,-.65,0],[x,.65,0],.035);break;
 case 30: cone(cream,0,-.28,0,.65,.65,.72);cone(gold,0,.23,0,.08,.7,.36);cone(gold,0,.46,0,.15,.12,.12);box(red,0,-.29,.65,.27,.48,.045);for(let i=0;i<8+v;i++){let a=i*2*pi/(8+v);rod(gold,[.65*Math.cos(a),.08,.65*Math.sin(a)],[.65*Math.cos(a),-.63,.65*Math.sin(a)],.019);}break;
 case 31: shape('#965f33',[[-.43,-.7],[.43,-.7],[.28,-.08],[-.28,-.08]],.23);box(gold,0,.37,0,.14,1,.14);ball('#965f33',0,.93,0,.23,.15,.12);for(let i=0;i<3;i++)rod(cream,[-.045+i*.04,-.61,.16],[-.045+i*.04,.86,.16],.008);break;
 case 32: for(let i=0;i<6+v;i++){let a=i*2*pi/(6+v),u=[Math.cos(a),Math.sin(a)];rod(cream,[0,0,0],[u[0]*.83,u[1]*.83,0],.045);for(const s of [-1,1])rod(gold,[u[0]*.48,u[1]*.48,0],[u[0]*.68-s*u[1]*.17,u[1]*.68+s*u[0]*.17,0],.027);}ball(gold,0,0,0,.12);break;
 case 33: cone('#637c86',-.24,-.21,0,0,.57,1.18);cone('#637c86',.37,-.3,.13,0,.43,.92);cone(cream,-.24,.23,0,0,.2,.32);cone(cream,.37,.03,.13,0,.15,.26);break;
 case 34: box(gold,0,-.6,0,.83,.14,.83);box(gold,0,.54,0,.83,.14,.83);box('#e8b65e',0,0,0,.6,.95,.6);for(const x of [-.36,.36])for(const z of [-.36,.36])rod(gold,[x,-.53,z],[x,.53,z],.045);cone(gold,0,.71,0,0,.48,.25);break;
 case 35: part(new T.LatheGeometry([[.3,-.6],[.38,-.52],[.24,-.4],[.18,-.19],[.49,.09],[.62,.5],[.57,.52],[.45,.14],[.12,-.16],[0,-.22]].map(p=>new T.Vector2(...p)),q),gold);ring(cream,0,.48,0,.59,.038,pi/2);break;
 default: ornamentBall();
 }
 // Different editions also have distinct relief details and hanging crowns.
 const bounds=new T.Box3();for(const p of parts){p.computeBoundingBox();bounds.union(p.boundingBox);}
 const top=bounds.max.y;
 cone(gold,0,top+.07,0,.1,.15,.14);ring(gold,0,top+.19,0,.09,.025);
 if(v===1){for(const x of [-.16,.16])ball(gold,x,top+.035,0,.06);}
 if(v===2)ring(cream,0,top+.01,0,.17,.035,pi/2);
 const total=parts.reduce((n,p)=>n+p.attributes.position.count,0),geometry=new T.BufferGeometry();
 for(const key of ['position','normal','color']){const arr=new Float32Array(total*3);let offset=0;for(const p of parts){arr.set(p.attributes[key].array,offset);offset+=p.attributes[key].array.length;}geometry.setAttribute(key,new T.BufferAttribute(arr,3));}
 parts.forEach(p=>p.dispose());geometry.computeBoundingBox();const mid=geometry.boundingBox.getCenter(new T.Vector3()),size=geometry.boundingBox.getSize(new T.Vector3()),scale=2/Math.max(size.x,size.y,size.z);geometry.translate(-mid.x,-mid.y,-mid.z);geometry.scale(scale,scale,scale);
 const material=new T.MeshStandardMaterial({vertexColors:true,metalness:[0,1,2,3,4,5,9,18,19,23,29,32,35].includes(type)?.65:.22,roughness:far?.43:.29,envMap:environment,envMapIntensity:far?.6:1});
 return {geometry,material,top:size.y*scale/2};
}

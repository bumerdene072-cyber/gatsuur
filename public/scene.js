import {assetFor,createModelLibrary} from './imported-models.js';
import {makeModels, modelFamily} from './ornament-models.js';
import {byId, emblem} from './catalogGenerator1000.js';
import {branches, randomSequence, pointAt, clearance, distanceSquared} from './tree-model.js';

export function createTree(stage, hooks) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({alpha:true,antialias: true, powerPreference:'high-performance', preserveDrawingBuffer:false});
  stage.append(renderer.domElement);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new T.Scene();
  scene.background = new T.Color('#325467').convertSRGBToLinear();
  scene.fog = new T.FogExp2(scene.background, .022);
  const camera = new T.PerspectiveCamera(41, 1, .045, 100);
  camera.position.set(1, 6.4, 21);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .09;
  controls.enablePan = true;
  controls.minDistance = .29;
  controls.maxDistance = 34;
  controls.maxPolarAngle = Math.PI * .493;
  controls.minPolarAngle = .05;
  controls.zoomSpeed = .85;
  controls.mouseButtons.RIGHT = T.MOUSE.PAN;
  const ambient = new T.HemisphereLight('#e2f4ff','#81939d', .82);
  scene.add(ambient);
  const directional = new T.DirectionalLight('#ffe9c9', 1.5);
  directional.position.set(-5, 14, 8);
  scene.add(directional);
  const rim = new T.DirectionalLight('#a9e8ff', .69);
  rim.position.set(6, 8, -8);
  scene.add(rim);
  // Broad warm and cool studio reflections give lacquer and metal varied
  // highlights without a network-fetched HDR texture.
  const studio = new T.Scene();
  studio.background = new T.Color(.045,.062,.055);
  const panels = [
    [-4,5,4,4,7,1.9,1.4,1.0], [4,3,1,2,6,.51,.78,1.0],
    [0,6,-5,5,2,1.6,1.0,.43], [0,8,0,6,3,.76,.91,.84]
  ];
  for (const [x,y,z,w,h,r,g,b] of panels) {
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(r,g,b),side:T.DoubleSide}));
    panel.position.set(x,y,z);
    panel.lookAt(0,0,0);
    studio.add(panel);
  }
  const pmrem=new T.PMREMGenerator(renderer);
  const reflections=pmrem.fromScene(studio,.035);
  studio.traverse(object=>{
    object.geometry?.dispose();
    object.material?.dispose();
  });
  pmrem.dispose();
  const library=createModelLibrary(T,reflections.texture);
  const distantAssets=new Map();
  const closeAssets=new Map();
  let texturedFir=false, premiumFir=false;
  function assetError(error) {
    console.warn('A 3D asset could not be loaded; using fallback geometry.',error);
  }
  const rng = randomSequence(270027);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dummy = new T.Object3D();
  const up = new T.Vector3(0,1,0);
  const branchShape = new T.CylinderGeometry(.025, .055, 1, 5);
  const woody = new T.InstancedMesh(branchShape, new T.MeshStandardMaterial({color:'#493022'}), branches.length * 2);
  const targets = new T.InstancedMesh(new T.CylinderGeometry(.09,.09,1,6), new T.MeshBasicMaterial(), branches.length);
  targets.visible = false;
  const positions = [], colors = [], extra = [], extraColors = [], sprays = [], sprayColors = [];
  const palette = ['#153f2e','#236443','#326748','#0b3c2c','#478168','#5b896e','#adceb9'].map(color => new T.Color(color).convertSRGBToLinear());
  function cylinder(batch, index, a, b, thickness = 1) {
    const axis = b.clone().sub(a);
    dummy.position.copy(a).addScaledVector(axis,.5);
    dummy.quaternion.setFromUnitVectors(up, axis.clone().normalize());
    dummy.scale.set(thickness,axis.length(),thickness);
    dummy.updateMatrix();
    batch.setMatrixAt(index,dummy.matrix);
  }
  function line(points, colorArray, a, b, color, intensity = 1) {
    points.push(a.x,a.y,a.z,b.x,b.y,b.z);
    colorArray.push(color.r*intensity,color.g*intensity,color.b*intensity,color.r,color.g,color.b);
  }
  function geometry(points, col) {
    const mesh = new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(points,3));
    if (col) mesh.setAttribute('color',new T.Float32BufferAttribute(col,3));
    return mesh;
  }
  function blade(origin, tip, width, color) {
    const axis = tip.clone().sub(origin);
    const wing = new T.Vector3(-axis.z,0,axis.x).normalize().multiplyScalar(width);
    const ridge = origin.clone().lerp(tip,.30);
    ridge.y += width*.55;
    for (const [edge, shade] of [[-1,.62],[1,1.18]]) {
      const base = origin.clone().addScaledVector(wing,edge);
      for (const [point,intensity] of [[base,shade*.72],[ridge,shade],[tip,shade*1.17]]) {
        sprays.push(point.x,point.y,point.z);
        sprayColors.push(color.r*intensity,color.g*intensity,color.b*intensity);
      }
    }
  }
  const coneShape = new T.LatheGeometry(
    [[0,-.17],[.07,-.14],[.11,-.08],[.13,0],[.10,.1],[.05,.16],[0,.19]]
      .map(([x,y])=>new T.Vector2(x,y)), 12
  );
  const coneMesh = new T.InstancedMesh(coneShape,new T.MeshStandardMaterial({color:'#73432f',roughness:.88,flatShading:true}),120);
  let coneCount = 0;
  const scaleGeometry = new T.SphereGeometry(.055,6,4);
  const coneScales = new T.InstancedMesh(scaleGeometry,new T.MeshStandardMaterial({
    color:new T.Color('#986142').convertSRGBToLinear(),roughness:.70,flatShading:true
  }),120*28);
  let scaleCount=0;
  for (const [index, branch] of branches.entries()) {
    const p = t => new T.Vector3(...pointAt(branch,t));
    cylinder(woody,index * 2,p(0),p(.58),Math.max(.25,branch.radius / 4));
    cylinder(woody,index * 2 + 1,p(.58),p(1),Math.max(.22,branch.radius / 6));
    cylinder(targets,index,p(.29),p(1));
    const needles = 8 + Math.floor(branch.radius * 9);
    const tangent = new T.Vector3(-Math.sin(branch.angle),0,Math.cos(branch.angle));
    for (let k=0;k<needles;k++) {
      const t = .17 + k / needles * .83;
      const root = p(t);
      const breadth = (.11 + branch.radius * .12) * Math.sin(t * Math.PI * .95);
      for (const side of [-1,1]) {
        const tip = p(Math.min(1.025,t + .08 + rng() * .09)).addScaledVector(tangent, side * breadth * (.5+rng()*.55));
        tip.y += (rng()-.46)*.28;
        const tone = palette[Math.floor(rng()*6)];
        const sprayTone = palette[(index+k)%5];
        for (let j=0;j<6;j++) {
          const twig = root.clone().lerp(tip,j/6);
          const end = twig.clone().addScaledVector(tangent,side*(.063 + breadth*.22));
          end.x += Math.cos(branch.angle)*(.13+j*.009);
          end.z += Math.sin(branch.angle)*(.13+j*.009);
          end.y += .035 + .035*Math.sin(j*4+index);
          const frosted = j < 4 && side === 1 && Math.sin(index * 1.8 + k*.17) > .72;
          blade(twig,end,.015+.008*Math.sin(j*2+index)**2,frosted ? palette[6] : sprayTone);
        }
        line(positions,colors,root,tip,tone,.65);
        for (let n=0;n<8;n++) {
          const origin = root.clone().lerp(tip,n/8);
          const leaf = origin.clone().addScaledVector(tangent,(rng()-.5)*.13);
          leaf.x += Math.cos(branch.angle) * (.035+rng()*.14);
          leaf.z += Math.sin(branch.angle) * (.035+rng()*.14);
          leaf.y += .035 + rng() * .105;
          const shade = rng() < .056 ? palette[6] : tone;
          const fine = n % 3 !== 0;
          line(fine ? extra : positions,fine ? extraColors : colors,origin,leaf,shade,.60);
        }
      }
    }
    if (index % 7 === 0 && coneCount < 120) {
      dummy.position.copy(p(.60));
      dummy.position.y -= .15;
      dummy.rotation.set(.23,branch.angle,.12);
      dummy.scale.set(.63,1.31,.62);
      dummy.updateMatrix();
      coneMesh.setMatrixAt(coneCount++,dummy.matrix);
      const body = dummy.position.clone();
      for (let j=0;j<28;j++) {
        const angle=j*2.39996;
        const t=j/27;
        const radius=.091*Math.sin(Math.PI*(.14+.79*t));
        dummy.position.copy(body).add(new T.Vector3(Math.cos(angle)*radius,(t-.5)*.37,Math.sin(angle)*radius));
        dummy.rotation.set(.25,Math.PI/2-angle,.22);
        dummy.scale.set(.94,.54,.56);
        dummy.updateMatrix();
        coneScales.setMatrixAt(scaleCount++,dummy.matrix);
      }
    }
  }
  coneMesh.count = coneCount;
  const foliage = new T.LineBasicMaterial({vertexColors:true});
  coneScales.count=scaleCount;
  const needleCanopy=new T.Mesh(geometry(sprays,sprayColors),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const coarseFoliage=new T.LineSegments(geometry(positions,colors),foliage);
  scene.add(woody,targets,coneMesh,coneScales,needleCanopy,coarseFoliage);
  // The alpha-cut needle sprigs use Poly Haven's photographic twig atlas.
  // Two intersecting surfaces keep each sprig dimensional from different angles.
  const sprigGeometry=new T.PlaneGeometry(1,1,2,1);
  sprigGeometry.translate(.5,0,0);
  const sprigMaterial=new T.MeshStandardMaterial({
    alphaTest:.43,side:T.DoubleSide,roughness:.94,color:'#ffffff',emissive:'#9eb29b',emissiveIntensity:.24
  });
  const sprigs=new T.InstancedMesh(sprigGeometry,sprigMaterial,branches.length*24);
  sprigs.visible=false;
  let sprigIndex=0;
  for(const [index,branch] of branches.entries()) {
    for(let i=0;i<12;i++) {
      const t=.18+i*.069+.022*Math.sin(index*5.41+i*11.7);
      const root=new T.Vector3(...pointAt(branch,t));
      const flip=(i%2)*2-1;
      const breadth=(.22+branch.radius*.13)*Math.sin(.45+t*2.1);
      const direction=branch.angle+flip*(.49+.37*Math.sin(index*.93+i))*(1-.58*t);
      const length=(.31+branch.radius*.115)*(1-.23*t);
      const yTilt=.08+.25*Math.sin(index*2.41+i*1.36);
      for(let side=0;side<2;side++) {
        dummy.position.copy(root);
        dummy.position.y+=.045+.06*Math.sin(index*1.78+i*2.73);
        dummy.rotation.set(0,-direction,0,'YZX');
        dummy.rotation.z=yTilt;
        dummy.rotation.x=side ? 1.34 : .17;
        dummy.scale.set(length,breadth*(side?.77:1),1);
        dummy.updateMatrix();
        sprigs.setMatrixAt(sprigIndex,dummy.matrix);
        const frost=Math.sin(index*4.79+i*1.18)>.74;
        const tint=new T.Color(frost?'#d8e4da':'#8db58a').convertSRGBToLinear();
        if(frost) tint.lerp(new T.Color(1,1,1),.34);
        sprigs.setColorAt(sprigIndex++,tint);
      }
    }
  }
  sprigs.count=sprigIndex;
  scene.add(sprigs);
  const fineFoliage = new T.LineSegments(geometry(extra,extraColors),foliage);
  scene.add(fineFoliage);
  const trunk = new T.Mesh(new T.CylinderGeometry(.027,.31,10.8,11),new T.MeshStandardMaterial({color:'#593d2b', roughness:.94}));
  trunk.position.y = 5.4;
  scene.add(trunk);

  const snowPlane = new T.PlaneGeometry(155,155,64,64);
  snowPlane.rotateX(-Math.PI/2);
  const snowPosition = snowPlane.attributes.position;
  const snowColors = [];
  for (let i=0;i<snowPosition.count;i++) {
    const radius = Math.hypot(snowPosition.getX(i),snowPosition.getZ(i));
    const x=snowPosition.getX(i),z=snowPosition.getZ(i);
    const drift = Math.min(1,radius*.16) * (.19*Math.sin(x*.21+z*.13)+.13*Math.cos(z*.37-x*.23));
    snowPosition.setY(i, -.14 + drift);
    const edge = new T.Color('#c2d8e8').lerp(new T.Color('#ffffff'), Math.exp(-radius*.034)*.76).convertSRGBToLinear();
    edge.multiplyScalar(.97+rng()*.055);
    snowColors.push(edge.r,edge.g,edge.b);
  }
  snowPlane.setAttribute('color',new T.Float32BufferAttribute(snowColors,3));
  snowPlane.computeVertexNormals();
  scene.add(new T.Mesh(snowPlane,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));

  // A soft ground contact shadow and a hazy evergreen forest frame the tree.
  const shadeCanvas=document.createElement('canvas');
  shadeCanvas.width=shadeCanvas.height=128;
  const shade=shadeCanvas.getContext('2d');
  const groundShade=shade.createRadialGradient(64,64,7,64,64,64);
  groundShade.addColorStop(0,'rgba(52,77,99,.48)');
  groundShade.addColorStop(.48,'rgba(68,96,114,.24)');
  groundShade.addColorStop(1,'rgba(85,112,130,0)');
  shade.fillStyle=groundShade;
  shade.fillRect(0,0,128,128);
  const contact=new T.Mesh(new T.PlaneGeometry(16,13),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shadeCanvas),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }));
  contact.rotation.x=-Math.PI/2;
  contact.position.set(.24,.005,.10);
  scene.add(contact);
  const forest=new T.InstancedMesh(new T.ConeGeometry(.9,2.6,8),new T.MeshBasicMaterial(),192);
  const forestRandom=randomSequence(55111);
  for(let i=0;i<64;i++) {
    const angle=i*2.39996;
    const radius=43+forestRandom()*16;
    const height=.9+forestRandom()*1.9;
    const x=Math.sin(angle)*radius,z=Math.cos(angle)*radius;
    const tint=new T.Color('#81a5b7').lerp(new T.Color('#b8d2db'),forestRandom()).convertSRGBToLinear();
    for(let layer=0;layer<3;layer++) {
      dummy.position.set(x,height*(.60+layer*.48),z);
      dummy.scale.set(height*(.63-layer*.15),height*.62,height*(.63-layer*.15));
      dummy.rotation.set(0,angle,0);
      dummy.updateMatrix();
      forest.setMatrixAt(i*3+layer,dummy.matrix);
      forest.setColorAt(i*3+layer,tint);
    }
  }
  scene.add(forest);

  for (let i=0;i<13;i++) {
    const packageBox = new T.Group();
    const width = .28+rng()*.52;
    const height = .24+rng()*.49;
    const boxColors = ['#792c43','#23503f','#5b384c','#8a703b'];
    const box = new T.Mesh(new T.BoxGeometry(width,height,width),new T.MeshStandardMaterial({color:boxColors[i%boxColors.length],roughness:.6}));
    const ribbon = new T.MeshStandardMaterial({color:i%3===0?'#ebc7ba':'#e3b664',emissive:'#392510',emissiveIntensity:.12,metalness:.48,roughness:.34});
    packageBox.add(box,new T.Mesh(new T.BoxGeometry(width*.16,height+.014,width+.013),ribbon),new T.Mesh(new T.BoxGeometry(width+.014,height+.018,width*.15),ribbon));
    const lid = new T.Mesh(new T.BoxGeometry(width*1.04,.079,width*1.04),box.material);
    lid.position.y=height*.43;
    packageBox.add(lid);
    for (const side of [-1,1]) {
      const bow = new T.Mesh(new T.TorusGeometry(width*.18,width*.044,6,16),ribbon);
      bow.position.set(side*width*.14,height*.55,0);
      bow.rotation.set(.18,side*.31,-side*.29);
      bow.scale.set(1,.61,.68);
      packageBox.add(bow);
    }
    const knot=new T.Mesh(new T.SphereGeometry(width*.063,8,5),ribbon);
    knot.position.y=height*.56;
    packageBox.add(knot);
    const angle = i * 2.4;
    const ring = 3.0 + rng()*2.2;
    packageBox.position.set(Math.cos(angle)*ring,height/2-.06,Math.sin(angle)*ring);
    packageBox.rotation.y = angle;
    scene.add(packageBox);
  }

  // A large, individually faceted champagne-gold topper, separate from the fir.
  const starVertices = [], starColors = [];
  const starGold = ['#fff2c2','#e3aa45','#ffe5a0','#bd7a26'].map(hex=>new T.Color(hex).convertSRGBToLinear());
  const starTip = j => {
    const angle=Math.PI/2+j*Math.PI/5;
    const radius=j%2 ? .50 : 1.24;
    return [Math.cos(angle)*radius,Math.sin(angle)*radius,0];
  };
  for (const side of [1,-1]) for (let i=0;i<10;i++) {
    const face = side===1 ? [starTip(i),starTip(i+1)] : [starTip(i+1),starTip(i)];
    starVertices.push(0,0,side*.34,...face.flat());
    const gold=starGold[i%4];
    for(let n=0;n<3;n++) starColors.push(gold.r,gold.g,gold.b);
  }
  const starGeometry=geometry(starVertices,starColors);
  starGeometry.computeVertexNormals();
  const star = new T.Group();
  const starMetal=new T.MeshStandardMaterial({
    vertexColors:true,metalness:.76,roughness:.20,emissive:'#ee9a31',emissiveIntensity:.8,
    envMap:reflections.texture,envMapIntensity:1.5
  });
  star.add(new T.Mesh(starGeometry,starMetal));
  const starEdge=new T.MeshStandardMaterial({color:'#fff0b0',metalness:.52,roughness:.18,emissive:'#ffbe54',emissiveIntensity:1.9});
  for(const side of [-1,1]) {
    for(let i=0;i<10;i++) {
      const a=new T.Vector3(...starTip(i)), b=new T.Vector3(...starTip((i+1)%10));
      a.z=b.z=side*.022; const d=b.clone().sub(a);
      const strip=new T.Mesh(new T.CylinderGeometry(.022,.022,d.length(),8),starEdge);
      strip.position.copy(a).add(b).multiplyScalar(.5);
      strip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
      star.add(strip);
      const node=new T.Mesh(new T.SphereGeometry(.038,8,6),starEdge);node.position.copy(a);star.add(node);
    }
    const jewel=new T.Mesh(new T.OctahedronGeometry(.20),starEdge);jewel.position.z=side*.34;star.add(jewel);
  }
  const socket=new T.Mesh(new T.CylinderGeometry(.11,.17,.34,16),starMetal.clone());
  socket.material.vertexColors=false;socket.material.color.set('#d4a85c');socket.position.y=-.82;star.add(socket);
  star.position.set(0,11.72,0);
  scene.add(star);
  const topperLight=new T.PointLight('#ffcc74',1.1,5.2,2);
  topperLight.position.set(0,11.46,.45);scene.add(topperLight);

  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const glow = ctx.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'rgba(255,255,255,1)');
    glow.addColorStop(.15,'rgba(255,255,255,.9)');
    glow.addColorStop(.39,'rgba(255,255,255,.35)');
    glow.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,64,64);
    return new T.CanvasTexture(c);
  }
  const glow = glowTexture();
  const starGlow = new T.Sprite(new T.SpriteMaterial({map:glow,color:'#ffb54e',opacity:.58,depthWrite:false,blending:T.AdditiveBlending}));
  starGlow.scale.set(5.1,5.1,1);
  starGlow.position.copy(star.position);
  scene.add(starGlow);
  const lightPoints = [];
  for (let i=0;i<330;i++) {
    const angle = i * .32;
    const tier = Math.min(35,Math.floor(i / 330 * 36));
    const candidates = branches.filter(branch => branch.tier === tier);
    const branch = candidates.reduce((best,branch) => Math.cos(branch.angle-angle) > Math.cos(best.angle-angle) ? branch : best);
    const point = pointAt(branch,1.09);
    lightPoints.push(point[0],point[1]+.022,point[2]);
  }
  const lightMaterial = new T.PointsMaterial({color:'#ffad37',map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,size:.37,opacity:1});
  scene.add(new T.Points(geometry(lightPoints),lightMaterial));
  const bulbs=new T.InstancedMesh(new T.SphereGeometry(.031,6,4),new T.MeshBasicMaterial({color:'#ffd070'}),lightPoints.length/3);
  dummy.scale.setScalar(1);
  dummy.rotation.set(0,0,0);
  for (let i=0;i<bulbs.count;i++) {
    dummy.position.fromArray(lightPoints,i*3);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i,dummy.matrix);
  }
  scene.add(bulbs);
  function motes(count, color, size, extent) {
    const points = [];
    for (let i=0;i<count;i++) points.push((rng()-.5)*extent,rng()*18,(rng()-.5)*extent);
    const group = new T.Points(geometry(points),new T.PointsMaterial({color,size,map:glow,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(group);
    return group;
  }
  const flakes = motes(790,'#ffffff',.19,43);
  const fireflies = motes(105,'#ffc16d',.14,20);
  const fireworks = motes(240,'#ffd381',.23,2);
  fireworks.visible = false;
  fireworks.frustumCulled = false;

  const animation = {value:0};
  const celebration = {value:0};
  const ornamentMaterial = new T.MeshPhysicalMaterial({color:'#ffffff',metalness:.34,roughness:.31,clearcoat:.82,envMap:reflections.texture,envMapIntensity:.73});
  ornamentMaterial.onBeforeCompile = shader => {
    shader.uniforms.wishTime = animation;
    shader.uniforms.wishParty = celebration;
    shader.vertexShader = 'uniform float wishTime; uniform float wishParty;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
      vec3 attachment = instanceMatrix[3].xyz;
      attachment.y += instanceMatrix[1].y * 1.75;
      float phase = dot(attachment, vec3(2.7, .81, 3.1));
      float sway = sin(wishTime * 1.9 + phase) * (.11 + .15 * wishParty);
      float c = cos(sway), s = sin(sway);
      vec2 pendulum = transformed.xy + vec2(0., 1.75);
      transformed.xy = mat2(c,s,-s,c)*pendulum - vec2(0.,1.75);
      #endif
    `);
  };
  const models = makeModels(T);
  const batches = new Map();
  const batchSlots = new Map();
  const close = new T.SphereGeometry(1,32,20);
  const decoration = new T.Mesh(close,new T.MeshPhysicalMaterial({metalness:.33,roughness:.24,clearcoat:1,envMap:reflections.texture,envMapIntensity:1.05}));
  const fallbackMaterial=decoration.material;
  decoration.visible = false;
  scene.add(decoration);
  const heroRing = new T.Mesh(new T.TorusGeometry(1,.055,8,32),new T.MeshStandardMaterial({
    color:new T.Color('#ffd494').convertSRGBToLinear(),emissive:'#925619',emissiveIntensity:.18,metalness:.57,roughness:.3
  }));
  heroRing.visible = false;
  scene.add(heroRing);
  const emblemSprite = new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
  emblemSprite.visible = false;
  scene.add(emblemSprite);
  const cap = new T.Mesh(new T.CylinderGeometry(.028,.035,.054,9),new T.MeshStandardMaterial({color:'#f5d387', metalness:.7,roughness:.27}));
  cap.visible = false;
  scene.add(cap);
  const loop = new T.Mesh(new T.TorusGeometry(.019,.004,6,12),cap.material);
  loop.visible = false;
  scene.add(loop);
  const lineCord = new T.Line(geometry([0,0,0,0,0,0]),new T.LineBasicMaterial({color:'#d5b57a'}));
  lineCord.visible = false;
  lineCord.frustumCulled = false;
  scene.add(lineCord);
  const selectedPreview=new T.Mesh(close,ornamentMaterial);
  selectedPreview.visible=false;
  scene.add(selectedPreview);
  let previewAsset=null;
  const guide = new T.Mesh(close,new T.MeshBasicMaterial({color:'#fff0a5',transparent:true,opacity:.76}));
  guide.visible = false;
  guide.scale.setScalar(.09);
  scene.add(guide);
  const shootingStar = new T.Sprite(new T.SpriteMaterial({map:glow,color:'#fff2ae', depthWrite:false,blending:T.AdditiveBlending}));
  shootingStar.visible = false;
  scene.add(shootingStar);

  let wishes = [], selected = null, hovered = null, placement = false, anchor = null, flight = null;
  let heroItem, heroTexture, transition, partySince = -Infinity, layoutMobile;
  let width, height, frame = 0, slow = 0, pixelRatio = Math.min(devicePixelRatio || 1,1.55);
  const raycaster = new T.Raycaster();
  const pointer = new T.Vector2();
  const offset = new T.Vector3(), target = new T.Vector3(), center = new T.Vector3();
  const spritePosition = new T.Vector3();
  const sizeOf = wish => byId.get(wish.item).vip ? .134 : .084 + (wish.id.length % 4) * .004;
  function home() {
    const mobile = stage.clientWidth < 680;
    const aspect = stage.clientWidth / Math.max(1,stage.clientHeight);
    return {
      target:new T.Vector3(mobile ? 0 : -Math.min(2.7,aspect*1.4),mobile ? 5.5 : 6.3,0),
      position:new T.Vector3(mobile ? 0 : -Math.min(1.0,aspect*.54),mobile ? 6.7 : 7.6,
        mobile ? Math.max(25,15.4/aspect) : 23.2)
    };
  }
  function resize() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width/height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width,height,false);
    if (layoutMobile !== (width < 680)) {
      layoutMobile = width < 680;
      reset(true);
    }
  }
  function reset(instant = false) {
    selected = null;
    hovered = null;
    const view = home();
    if (instant || reduced) {
      controls.target.copy(view.target);
      camera.position.copy(view.position);
      controls.update();
    } else transition = {...view, started:performance.now(), fromCamera:camera.position.clone(), fromTarget:controls.target.clone()};
  }
  function updateWishes(records) {
    wishes = records;
    const families = new Map();
    for (const batch of batches.values()) batch.count=0;
    records.forEach(wish => {
      const item=byId.get(wish.item);
      const asset=assetFor(item);
      if ((asset.startsWith('premium-') || asset.startsWith('ready-')) && !distantAssets.has(asset)) {
        // Procedural meshes are synchronous internally; deduplicate pending LOD requests.
        distantAssets.set(asset,null);
        library.ornament(asset,true).then(model=>{
          model.material.onBeforeCompile=ornamentMaterial.onBeforeCompile;
          distantAssets.set(asset,model); updateWishes(wishes);
        }).catch(error=>{distantAssets.delete(asset);assetError(error);});
      }
      const family=distantAssets.get(asset) ? asset : modelFamily(item);
      if (!families.has(family)) families.set(family,[]);
      families.get(family).push(wish);
    });
    batchSlots.clear();
    dummy.rotation.set(0,0,0);
    for (const [family,members] of families) {
      let batch=batches.get(family);
      if (!batch || batch.instanceMatrix.count < members.length) {
        if (batch) {scene.remove(batch); batch.dispose();}
        const imported=distantAssets.get(family);
        batch=new T.InstancedMesh(imported?.geometry || models.get(family),imported?.material || ornamentMaterial,Math.ceil(members.length*1.2));
        batch.frustumCulled=false;
        batches.set(family,batch);
        scene.add(batch);
      }
      batch.count=members.length;
      members.forEach((wish,i) => {
        dummy.position.set(...wish.point);
        const size=sizeOf(wish);
        dummy.position.y-=size*1.75;
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        batch.setMatrixAt(i,dummy.matrix);
        const tint=new T.Color(byId.get(wish.item).color).convertSRGBToLinear();
        if(distantAssets.has(family)) tint.lerp(new T.Color(1,1,1),.92);
        batch.setColorAt(i,tint);
        batchSlots.set(wish.id,{batch,index:i});
      });
      batch.instanceMatrix.needsUpdate=true;
      batch.instanceColor.needsUpdate=true;
    }
    restore.length=0;
  }
  function focus(wish) {
    selected = wish;
    loadClose(assetFor(byId.get(wish.item)));
    const point = new T.Vector3(...wish.point);
    const outward = new T.Vector3(point.x,.25,point.z).normalize();
    const position = point.clone().addScaledVector(outward,1.85);
    point.y -= .10;
    transition = {target:point,position,started:performance.now(),fromCamera:camera.position.clone(),fromTarget:controls.target.clone()};
  }
  function setAnchor(point) {
    anchor = point;
    guide.visible = Boolean(point);
    if (point) {
      guide.position.set(...point);
      guide.position.y -= .12;
    }
    hooks.anchor(point);
  }
  function begin(item, near) {
    placement = true;
    transition = null;
    guide.material.color.set(item.color);
    previewAsset=assetFor(item);
    loadClose(previewAsset);
    setAnchor(null);
    if (!near) return;
    focus(near);
    const options = [];
    for (const branch of branches) for (const t of [.93,.86,.77,.65,.56,.45,.34]) {
      const point = pointAt(branch,t);
      const dist = distanceSquared(point,near.point);
      if (dist > .85**2 || wishes.some(wish => distanceSquared(point,wish.point) < clearance ** 2)) continue;
      options.push({point,dist});
    }
    options.sort((a,b)=>a.dist-b.dist);
    if (options.length) setAnchor(options[0].point);
  }
  function finish() {
    placement = false;
    setAnchor(null);
  }
  function setPointer(event) {
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set((event.clientX-bounds.x)/bounds.width*2-1,1-(event.clientY-bounds.y)/bounds.height*2);
    raycaster.setFromCamera(pointer,camera);
  }
  function placeAt(event, confirm) {
    setPointer(event);
    const hit = raycaster.intersectObject(targets,false)[0];
    if (!hit) {
      if (confirm) setAnchor(null);
      return;
    }
    const branch = branches[hit.instanceId];
    const a = new T.Vector3(...pointAt(branch,.29));
    const b = new T.Vector3(...pointAt(branch,1));
    const axis = b.clone().sub(a);
    const t = T.MathUtils.clamp(hit.point.clone().sub(a).dot(axis)/axis.lengthSq(),0,1);
    const point = pointAt(branch,.29+t*.71);
    const free = !wishes.some(wish => distanceSquared(wish.point,point) < clearance**2);
    guide.material.color.set(free ? '#fff0a5' : '#ff6f6f');
    if (confirm) setAnchor(free ? point : null);
    else {
      guide.visible = true;
      guide.position.set(...point);
      guide.position.y -= .12;
    }
  }
  function sway(wish, time, magnitude) {
    const [x,y,z] = wish.point;
    const phase = x*2.7+y*.81+z*3.1;
    const hang = sizeOf(wish)*1.75;
    const angle = Math.sin(time*1.9+phase)*magnitude;
    return [x+Math.sin(angle)*hang,y-Math.cos(angle)*hang,z];
  }
  function pick(event) {
    setPointer(event);
    let closest = Infinity, result = null;
    const time = animation.value;
    for (const wish of wishes) {
      center.set(...sway(wish,time,.11+.15*celebration.value));
      offset.copy(center).sub(raycaster.ray.origin);
      const distance = offset.dot(raycaster.ray.direction);
      if (distance < 0 || distance >= closest) continue;
      const threshold = camera.position.distanceTo(center) > 9 ? .135 : sizeOf(wish)*1.43;
      if (raycaster.ray.distanceSqToPoint(center) > threshold**2) continue;
      closest = distance;
      result = wish;
    }
    return result;
  }
  let pressed, lastPointer = 0, multiplePointers = false;
  const activePointers = new Set();
  renderer.domElement.addEventListener('pointerdown',event => {
    activePointers.add(event.pointerId);
    multiplePointers ||= activePointers.size > 1;
    if (activePointers.size === 1) pressed = [event.clientX,event.clientY];
    transition = null;
  });
  renderer.domElement.addEventListener('pointercancel',event => {
    activePointers.delete(event.pointerId);
    if (!activePointers.size) multiplePointers = false;
    pressed = null;
  });
  renderer.domElement.addEventListener('pointerup',event => {
    activePointers.delete(event.pointerId);
    const moved = !pressed || Math.hypot(event.clientX-pressed[0],event.clientY-pressed[1]) > 7;
    if (!multiplePointers && !moved && event.button === 0) {
      if (placement) placeAt(event,true);
      else {
        const wish = pick(event);
        if (wish) { focus(wish); hooks.inspect(wish); }
      }
    }
    if (!activePointers.size) { pressed = null; multiplePointers = false; }
  });
  renderer.domElement.addEventListener('pointermove',event => {
    if (event.pointerType === 'touch' || pressed || performance.now()-lastPointer < 45) return;
    lastPointer = performance.now();
    if (placement && !anchor) placeAt(event,false);
    else if (!placement) {
      hovered = pick(event);
      renderer.domElement.style.cursor = hovered ? 'pointer' : 'grab';
    }
  });
  renderer.domElement.addEventListener('pointerleave',() => {
    hovered = null;
    guide.visible = Boolean(anchor);
    if (anchor) {guide.position.set(...anchor); guide.position.y -= .12;}
  });

  function loadClose(asset) {
    if (closeAssets.has(asset)) return;
    closeAssets.set(asset,null);
    library.ornament(asset,false).then(model=>{closeAssets.set(asset,model);stage.dataset.closeModel=asset;}).catch(assetError);
  }
  function hero(wish,time) {
    const size = sizeOf(wish);
    const item = byId.get(wish.item);
    decoration.position.set(...sway(wish,time,.21+.15*celebration.value));
    const asset=assetFor(item);
    loadClose(asset);
    const imported=closeAssets.get(asset) || distantAssets.get(asset);
    decoration.geometry = imported?.geometry || (modelFamily(item)==='orb' ? close : models.get(modelFamily(item)));
    decoration.material=imported?.material || fallbackMaterial;
    decoration.scale.setScalar(size * 1.08);
    decoration.rotation.y = Math.atan2(camera.position.x-decoration.position.x,camera.position.z-decoration.position.z);
    if (imported) {
      emblemSprite.visible=heroRing.visible=cap.visible=loop.visible=false;
      cap.position.copy(decoration.position);
      cap.position.y+=size*imported.top;
    } else {
      decoration.material.color.set(item.color).convertSRGBToLinear();
      decoration.material.emissive.set(item.vip ? item.color : '#000000');
      decoration.material.emissiveIntensity = item.vip ? .35 : 0;
      decoration.material.roughness = modelFamily(item)==='crystal' ? .16 : .26;
      decoration.material.metalness = item.vip ? .56 : .29;
      if (heroItem !== item) {
        heroItem = item;
        heroTexture?.dispose();
        heroTexture = new T.TextureLoader().load(emblem(item));
        heroTexture.encoding = T.sRGBEncoding;
        emblemSprite.material.map = heroTexture;
        emblemSprite.material.needsUpdate = true;
      }
      spritePosition.copy(camera.position).sub(decoration.position).normalize();
      emblemSprite.position.copy(decoration.position).addScaledVector(spritePosition,size*.99);
      emblemSprite.scale.set(size*.96,size*.96,1);
      heroRing.position.copy(decoration.position).addScaledVector(spritePosition,size*.99);
      heroRing.scale.setScalar(size*.44);
      heroRing.quaternion.copy(camera.quaternion);
      cap.position.copy(decoration.position);
      cap.position.y += size;
      loop.position.copy(cap.position);
      loop.position.y+=.033;
      loop.rotation.y=decoration.rotation.y;
    }
    const cord = lineCord.geometry.attributes.position;
    cord.setXYZ(0,...wish.point);
    cord.setXYZ(1,cap.position.x,cap.position.y,cap.position.z);
    cord.needsUpdate = true;
  }
  const restore = [];
  function enhance(heroWish,time) {
    const distance = camera.position.distanceTo(controls.target);
    const nearest = heroWish || (distance < 3 ? wishes.find(wish => center.set(...wish.point).distanceTo(controls.target)<.29) : null);
    const active = Boolean(nearest && camera.position.distanceTo(center.set(...nearest.point)) < 5);
    decoration.visible = emblemSprite.visible = cap.visible = loop.visible = lineCord.visible = heroRing.visible = active;
    if (restore.length && (!active || restore[0][0] !== nearest.id)) {
      const [id,matrix] = restore.pop();
      const slot = batchSlots.get(id);
      if (slot) {
        slot.batch.setMatrixAt(slot.index,matrix);
        slot.batch.instanceMatrix.needsUpdate = true;
      }
    }
    if (!active) return;
    if (!restore.length) {
      const slot = batchSlots.get(nearest.id);
      if (slot) {
        const matrix = new T.Matrix4();
        slot.batch.getMatrixAt(slot.index,matrix);
        restore.push([nearest.id,matrix]);
        slot.batch.setMatrixAt(slot.index,new T.Matrix4().makeScale(.000001,.000001,.000001));
        slot.batch.instanceMatrix.needsUpdate = true;
      }
    }
    hero(nearest,time);
  }
  function launch(point) {
    flight = {point:new T.Vector3(...point),started:performance.now()};
  }
  function celebrate() { partySince = performance.now(); }
  function draw(now) {
    requestAnimationFrame(draw);
    if (document.hidden) return;
    const elapsed = frame ? now-frame : 16;
    frame = now;
    if (elapsed < 250) slow = elapsed > 25 ? slow+1 : Math.max(0,slow-1);
    if (slow > 72 && pixelRatio > 1) {pixelRatio = Math.max(1,pixelRatio*.8); slow=0; resize();}
    const time = reduced ? 0 : now/1000;
    animation.value = time;
    const festival = (now-partySince)/1000;
    celebration.value = festival < 6 && !reduced ? 1 : 0;
    lightMaterial.opacity = festival < 6 ? 1 : .78+Math.sin(time*2)*.15;
    lightMaterial.size = festival < 6 ? .49 : .37;
    if (transition) {
      const t = Math.min(1,(now-transition.started)/(reduced ? 1 : 650));
      const ease = 1-(1-t)**3;
      camera.position.lerpVectors(transition.fromCamera,transition.position,ease);
      controls.target.lerpVectors(transition.fromTarget,transition.target,ease);
      if (t >= 1) transition = null;
    }
    controls.target.y = Math.max(.2,controls.target.y);
    controls.update();
    if (camera.position.y < .25) camera.position.y = .25;
    const closeToTree=camera.position.distanceTo(controls.target)<13;
    fineFoliage.visible = !premiumFir && !texturedFir && (closeToTree || slow < 32);
    coneScales.visible = !premiumFir && closeToTree;
    sprigs.visible = texturedFir;
    needleCanopy.visible = !premiumFir && !texturedFir && (closeToTree || slow < 52);
    flakes.position.y = -(time*.53)%3;
    flakes.rotation.y = time*.032;
    fireflies.rotation.y = -time*.055;
    fireflies.position.y = Math.sin(time*.7)*.46;
    star.rotation.y = .20*Math.sin(time*.30);
    starEdge.emissiveIntensity=1.8+.35*Math.sin(time*1.4);
    starMetal.emissiveIntensity=.75+.16*Math.sin(time*1.1);
    topperLight.intensity=1.0+.15*Math.sin(time*1.2);
    starGlow.material.opacity = .48+.12*Math.sin(time*1.3);
    fireworks.visible = festival < 5 && !reduced;
    if (fireworks.visible) {
      const attr = fireworks.geometry.attributes.position;
      for (let i=0;i<attr.count;i++) {
        const burst = Math.floor(i/48);
        const age = (festival-burst*.32)%1.55;
        const angle = i*2.39996;
        const φ = Math.acos(1-2*((i%48)+.5)/48);
        const r = Math.max(0,age)*2.05;
        attr.setXYZ(i,Math.sin(burst*2.4)*5+Math.cos(angle)*Math.sin(φ)*r,10+burst*.59+Math.cos(φ)*r-age*age*.45,-2+Math.sin(angle)*Math.sin(φ)*r);
      }
      attr.needsUpdate = true;
    }
    shootingStar.visible = Boolean(flight);
    if (flight) {
      const t = Math.min(1,(now-flight.started)/(reduced ? 1 : 620));
      shootingStar.position.copy(flight.point).add(new T.Vector3(-3*(1-t),5*(1-t),2*(1-t)));
      shootingStar.scale.setScalar(.49 + .48*(1-t));
      if (t >= 1) flight = null;
    }
    enhance(hovered || selected,time);
    const model=placement && guide.visible && (closeAssets.get(previewAsset) || distantAssets.get(previewAsset));
    selectedPreview.visible=Boolean(model);
    if(model) {
      selectedPreview.geometry=model.geometry;
      selectedPreview.material=model.material;
      selectedPreview.position.copy(guide.position);
      selectedPreview.position.y-=.08;
      selectedPreview.scale.setScalar(.13);
      selectedPreview.rotation.y=time*.65;

    }
    renderer.render(scene,camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();hooks.notice('3D дүрслэл түр тасалдлаа.');});
  const textures=new T.TextureLoader();
  textures.load('/models/pine-needles.png',texture=>{
    texture.encoding=T.sRGBEncoding;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    sprigMaterial.map=texture;
    sprigMaterial.emissiveMap=texture;
    sprigMaterial.needsUpdate=true;
    sprigs.visible=true;
    texturedFir=true;
    coarseFoliage.visible=false;
    if (!premiumFir) stage.dataset.treeModel='textured';
  },undefined,assetError);
  textures.load('/models/pine-bark.jpg',texture=>{
    texture.encoding=T.sRGBEncoding;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.repeat.set(1,3);
    for (const mesh of [woody,trunk]) {
      mesh.material.map=texture;
      mesh.material.color.set('#a48c73').convertSRGBToLinear();
      mesh.material.needsUpdate=true;
    }
  },undefined,assetError);
  library.christmasTree().then(model=>{
    scene.add(model);
    premiumFir=true;
    for (const object of [coarseFoliage,woody,trunk,coneMesh]) object.visible=false;
    stage.dataset.treeModel=model.userData.assetName;
  }).catch(assetError);
  Promise.allSettled(library.ornamentAssets.map(async name=>{
    const model=await library.ornament(name,true);
    model.material.onBeforeCompile=ornamentMaterial.onBeforeCompile;
    distantAssets.set(name,model);
  })).then(results=>{
    results.forEach(result=>{if(result.status==='rejected') assetError(result.reason);});
    updateWishes(wishes);
    stage.dataset.ornamentModels=String(distantAssets.size);
  });
  resize();
  requestAnimationFrame(draw);
  function paintStory(ctx,x,y,w,h,wish) {
    const portrait=new T.PerspectiveCamera(38,w/h,.05,100);
    portrait.position.set(2.4,6.9,24.5);
    portrait.lookAt(0,6.2,0);
    const hidden=[guide,selectedPreview,decoration,emblemSprite,heroRing,cap,loop,lineCord,shootingStar];
    const visible=hidden.map(object=>object.visible);
    const fine=fineFoliage.visible;
    hidden.forEach(object=>{object.visible=false;});
    fineFoliage.visible=!premiumFir && !texturedFir;
    try {
      renderer.setPixelRatio(1);
      renderer.setSize(w,h,false);
      renderer.render(scene,portrait);
      ctx.drawImage(renderer.domElement,x,y,w,h);
      const asset=wish ? assetFor(byId.get(wish.item)) : null;
      const model=asset && (closeAssets.get(asset) || distantAssets.get(asset));
      if (model) {
        const size=226;
        const badgeX=x+w-size-20;
        const badgeY=y+h-size-19;
        const badge = new T.Scene();
        badge.background=new T.Color('#102f33').convertSRGBToLinear();
        badge.add(ambient.clone(),directional.clone(),rim.clone());
        const ornament=new T.Mesh(model.geometry,model.material);
        ornament.rotation.y=.42;
        badge.add(ornament);
        const lens=new T.PerspectiveCamera(32,1,.1,25);
        lens.position.set(.2,.08,4.65);
        lens.lookAt(0,0,0);
        renderer.setSize(size,size,false);
        renderer.render(badge,lens);
        ctx.save();
        ctx.beginPath();
        ctx.arc(badgeX+size/2,badgeY+size/2,size/2-2,0,Math.PI*2);
        ctx.clip();
        ctx.drawImage(renderer.domElement,badgeX,badgeY,size,size);
        ctx.restore();
        ctx.strokeStyle='#e7ca91';
        ctx.lineWidth=3;
        ctx.beginPath();
        ctx.arc(badgeX+size/2,badgeY+size/2,size/2-2,0,Math.PI*2);
        ctx.stroke();
      }
    } finally {
      hidden.forEach((object,i)=>{object.visible=visible[i];});
      fineFoliage.visible=fine;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width,height,false);
      renderer.render(scene,camera);
    }
  }
  const thumbnails=new Map();
  const productStudio=new T.Scene();
  productStudio.add(ambient.clone(),directional.clone(),rim.clone());
  const productCamera=new T.PerspectiveCamera(31,1,.1,25);
  productCamera.position.set(.32,.21,4.7);
  productCamera.lookAt(0,0,0);
  const productMesh=new T.Mesh();
  productMesh.rotation.y=.4;
  productStudio.add(productMesh);
  function modelThumbnail(item) {
    const name=assetFor(item);
    if (!thumbnails.has(name)) {
      thumbnails.set(name,library.ornament(name,false).then(model=>{
        productMesh.geometry=model.geometry;
        productMesh.material=model.material;
        const preview=document.createElement('canvas');
        preview.width=preview.height=192;
        try {
          renderer.setPixelRatio(1);
          renderer.setSize(192,192,false);
          renderer.setClearAlpha(0);
          renderer.render(productStudio,productCamera);
          preview.getContext('2d').drawImage(renderer.domElement,0,0);
          return preview.toDataURL('image/png');
        } finally {
          renderer.setClearAlpha(1);
          renderer.setPixelRatio(pixelRatio);
          renderer.setSize(width,height,false);
        }
      }));
    }
    return thumbnails.get(name);
  }
  return {updateWishes, reset, focus, begin, finish, launch, celebrate, setAnchor, paintStory, modelThumbnail};
}

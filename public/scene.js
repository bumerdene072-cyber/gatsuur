import {byId, emblem} from './catalogGenerator1000.js';
import {branches, randomSequence, pointAt, clearance, distanceSquared} from './tree-model.js';

export function createTree(stage, hooks) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({antialias: true, powerPreference:'high-performance', preserveDrawingBuffer:false});
  stage.append(renderer.domElement);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new T.Scene();
  scene.background = new T.Color('#0d211e');
  scene.fog = new T.FogExp2('#0d211e', .028);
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
  const ambient = new T.HemisphereLight('#daf7e8','#253326', .95);
  scene.add(ambient);
  const directional = new T.DirectionalLight('#ffe6ae', 1.22);
  directional.position.set(-5, 14, 8);
  scene.add(directional);
  const rim = new T.DirectionalLight('#a9e8ff', .69);
  rim.position.set(6, 8, -8);
  scene.add(rim);
  const rng = randomSequence(270027);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dummy = new T.Object3D();
  const up = new T.Vector3(0,1,0);
  const branchShape = new T.CylinderGeometry(.025, .055, 1, 5);
  const woody = new T.InstancedMesh(branchShape, new T.MeshStandardMaterial({color:'#493022'}), branches.length * 2);
  const targets = new T.InstancedMesh(new T.CylinderGeometry(.09,.09,1,6), new T.MeshBasicMaterial(), branches.length);
  targets.visible = false;
  const positions = [], colors = [], extra = [], extraColors = [];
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
  const coneShape = new T.SphereGeometry(.12, 7, 5);
  const coneMesh = new T.InstancedMesh(coneShape,new T.MeshStandardMaterial({color:'#73432f',roughness:.88,flatShading:true}),120);
  let coneCount = 0;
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
    }
  }
  coneMesh.count = coneCount;
  const foliage = new T.LineBasicMaterial({vertexColors:true});
  scene.add(woody,targets,coneMesh,new T.LineSegments(geometry(positions,colors),foliage));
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
    snowPosition.setY(i, -.12 + (rng()-.5) * Math.min(.21,radius*.01));
    const edge = new T.Color('#42605e').lerp(new T.Color('#c7d5d1'), Math.exp(-radius*.13)*.76).convertSRGBToLinear();
    edge.multiplyScalar(.89+rng()*.19);
    snowColors.push(edge.r,edge.g,edge.b);
  }
  snowPlane.setAttribute('color',new T.Float32BufferAttribute(snowColors,3));
  snowPlane.computeVertexNormals();
  scene.add(new T.Mesh(snowPlane,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));

  for (let i=0;i<13;i++) {
    const packageBox = new T.Group();
    const width = .28+rng()*.52;
    const height = .24+rng()*.49;
    const boxColors = ['#792c43','#23503f','#5b384c','#8a703b'];
    const box = new T.Mesh(new T.BoxGeometry(width,height,width),new T.MeshStandardMaterial({color:boxColors[i%boxColors.length],roughness:.6}));
    const ribbon = new T.MeshStandardMaterial({color:i%3===0?'#e4b3a5':'#e1b36a', metalness:.35,roughness:.46});
    packageBox.add(box,new T.Mesh(new T.BoxGeometry(width*.16,height+.014,width+.013),ribbon),new T.Mesh(new T.BoxGeometry(width+.014,height+.018,width*.15),ribbon));
    const angle = i * 2.4;
    const ring = 3.0 + rng()*2.2;
    packageBox.position.set(Math.cos(angle)*ring,height/2-.06,Math.sin(angle)*ring);
    packageBox.rotation.y = angle;
    scene.add(packageBox);
  }

  const starOutline = new T.Shape();
  for (let i=0;i<16;i++) {
    const a = Math.PI/2 + i*Math.PI/8;
    const radius = i%2 ? .24 : (i%4 ? .47 : .66);
    const x = Math.cos(a)*radius, y = Math.sin(a)*radius;
    if (i === 0) starOutline.moveTo(x,y); else starOutline.lineTo(x,y);
  }
  starOutline.closePath();
  const star = new T.Mesh(new T.ExtrudeGeometry(starOutline,{depth:.09,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2}),new T.MeshStandardMaterial({color:'#fbd184',metalness:.52,roughness:.25,emissive:'#f29732',emissiveIntensity:.8}));
  star.position.set(0,11.41,0);
  scene.add(star);

  function glowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const glow = ctx.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'rgba(255,255,255,1)');
    glow.addColorStop(.15,'rgba(255,255,255,.9)');
    glow.addColorStop(.35,'rgba(255,255,255,.25)');
    glow.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,64,64);
    return new T.CanvasTexture(c);
  }
  const glow = glowTexture();
  const starGlow = new T.Sprite(new T.SpriteMaterial({map:glow,color:'#ffb54e',opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));
  starGlow.scale.set(3.3,3.3,1);
  starGlow.position.copy(star.position);
  scene.add(starGlow);
  const lightPoints = [];
  for (let i=0;i<330;i++) {
    const angle = i * .32;
    const tier = Math.min(35,Math.floor(i / 330 * 36));
    const candidates = branches.filter(branch => branch.tier === tier);
    const branch = candidates.reduce((best,branch) => Math.cos(branch.angle-angle) > Math.cos(best.angle-angle) ? branch : best);
    const point = pointAt(branch,1.055);
    lightPoints.push(point[0],point[1]+.022,point[2]);
  }
  const lightMaterial = new T.PointsMaterial({color:'#ffb450',map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,size:.206,opacity:.92});
  scene.add(new T.Points(geometry(lightPoints),lightMaterial));
  function motes(count, color, size, extent) {
    const points = [];
    for (let i=0;i<count;i++) points.push((rng()-.5)*extent,rng()*18,(rng()-.5)*extent);
    const group = new T.Points(geometry(points),new T.PointsMaterial({color,size,map:glow,transparent:true,opacity:.72,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(group);
    return group;
  }
  const flakes = motes(770,'#d5f0ff',.095,42);
  const fireflies = motes(105,'#ffc16d',.14,20);
  const fireworks = motes(240,'#ffd381',.23,2);
  fireworks.visible = false;
  fireworks.frustumCulled = false;

  const animation = {value:0};
  const celebration = {value:0};
  const ornamentMaterial = new T.MeshPhysicalMaterial({color:'#ffffff',metalness:.28,roughness:.28,clearcoat:.75});
  ornamentMaterial.onBeforeCompile = shader => {
    shader.uniforms.wishTime = animation;
    shader.uniforms.wishParty = celebration;
    shader.vertexShader = 'uniform float wishTime; uniform float wishParty;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 attachment = instanceMatrix[3].xyz;
      attachment.y += instanceMatrix[1].y * 1.75;
      float phase = dot(attachment, vec3(2.7, .81, 3.1));
      float sway = sin(wishTime * 1.9 + phase) * (.11 + .15 * wishParty);
      float c = cos(sway), s = sin(sway);
      vec2 pendulum = transformed.xy + vec2(0., 1.75);
      transformed.xy = mat2(c,s,-s,c)*pendulum - vec2(0.,1.75);
    `);
  };
  const distant = new T.SphereGeometry(1,10,7);
  const close = new T.SphereGeometry(1,32,20);
  let ornaments = new T.InstancedMesh(distant,ornamentMaterial,1);
  ornaments.count = 0;
  ornaments.frustumCulled = false;
  scene.add(ornaments);
  const decoration = new T.Mesh(close,new T.MeshPhysicalMaterial({metalness:.27,roughness:.20,clearcoat:1}));
  decoration.visible = false;
  scene.add(decoration);
  const emblemSprite = new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
  emblemSprite.visible = false;
  scene.add(emblemSprite);
  const cap = new T.Mesh(new T.CylinderGeometry(.028,.035,.054,9),new T.MeshStandardMaterial({color:'#f5d387', metalness:.7,roughness:.27}));
  cap.visible = false;
  scene.add(cap);
  const lineCord = new T.Line(geometry([0,0,0,0,0,0]),new T.LineBasicMaterial({color:'#d5b57a'}));
  lineCord.visible = false;
  lineCord.frustumCulled = false;
  scene.add(lineCord);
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
  const sizeOf = wish => byId.get(wish.item).vip ? .088 : .068 + (wish.id.length % 4) * .003;
  function home() {
    const mobile = stage.clientWidth < 680;
    const aspect = stage.clientWidth / Math.max(1,stage.clientHeight);
    return {
      target:new T.Vector3(mobile ? 0 : -Math.min(2.7,aspect*1.4),mobile ? 4.55 : 5.8,0),
      position:new T.Vector3(mobile ? 0 : -Math.min(1.0,aspect*.54),mobile ? 5.65 : 7.1,
        mobile ? Math.max(23,12.5/aspect) : 21.4)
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
    if (ornaments.instanceMatrix.count < records.length) {
      scene.remove(ornaments);
      ornaments.dispose();
      ornaments = new T.InstancedMesh(distant,ornamentMaterial,Math.max(records.length,Math.ceil(records.length*1.24)));
      ornaments.frustumCulled = false;
      scene.add(ornaments);
    }
    ornaments.count = records.length;
    dummy.rotation.set(0,0,0);
    records.forEach((wish,i) => {
      dummy.position.set(...wish.point);
      const size = sizeOf(wish);
      dummy.position.y -= size*1.75;
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      ornaments.setMatrixAt(i,dummy.matrix);
      ornaments.setColorAt(i,new T.Color(byId.get(wish.item).color).convertSRGBToLinear());
    });
    ornaments.instanceMatrix.needsUpdate = true;
    if (ornaments.instanceColor) ornaments.instanceColor.needsUpdate = true;
  }
  function focus(wish) {
    selected = wish;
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

  function hero(wish,time) {
    const size = sizeOf(wish);
    const item = byId.get(wish.item);
    decoration.position.set(...sway(wish,time,.21+.15*celebration.value));
    decoration.scale.setScalar(size * 1.08);
    decoration.material.color.set(item.color).convertSRGBToLinear();
    decoration.material.emissive.set(item.vip ? item.color : '#000000');
    decoration.material.emissiveIntensity = item.vip ? .35 : 0;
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
    emblemSprite.scale.setScalar(size*1.47);
    cap.position.copy(decoration.position);
    cap.position.y += size;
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
    decoration.visible = emblemSprite.visible = cap.visible = lineCord.visible = active;
    if (restore.length && (!active || restore[0][0] !== nearest.id)) {
      const [id,matrix] = restore.pop();
      const index = wishes.findIndex(wish => wish.id === id);
      if (index >= 0) ornaments.setMatrixAt(index,matrix);
      ornaments.instanceMatrix.needsUpdate = true;
    }
    if (!active) return;
    if (!restore.length) {
      const index = wishes.indexOf(nearest);
      if (index >= 0) {
        const matrix = new T.Matrix4();
        ornaments.getMatrixAt(index,matrix);
        restore.push([nearest.id,matrix]);
        ornaments.setMatrixAt(index,new T.Matrix4().makeScale(.000001,.000001,.000001));
        ornaments.instanceMatrix.needsUpdate = true;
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
    lightMaterial.size = festival < 6 ? .30 : .206;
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
    fineFoliage.visible = camera.position.distanceTo(controls.target) < 17 || slow < 32;
    flakes.position.y = -(time*.53)%3;
    flakes.rotation.y = time*.032;
    fireflies.rotation.y = -time*.055;
    fireflies.position.y = Math.sin(time*.7)*.46;
    star.rotation.y = .24*Math.sin(time*.30);
    starGlow.material.opacity = .61+.16*Math.sin(time*1.3);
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
    renderer.render(scene,camera);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();hooks.notice('3D дүрслэл түр тасалдлаа.');});
  resize();
  requestAnimationFrame(draw);
  return {updateWishes, reset, focus, begin, finish, launch, celebrate, setAnchor};
}

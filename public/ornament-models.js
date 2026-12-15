// Each family shares a silhouette. Catalog colors, engraving and finishes give
// individual entries their identity without creating a draw call for each wish.
const families = [
  ['orb','crown','lantern','crystal','crescent','ripple','shield','comet'],
  ['orb','snow','comet','sun','lantern','bell','crown','ripple','shield','crystal'],
  ['comet','ripple','sun','record','bell','shield','lantern','crystal'],
  ['shield','sun','crown','comet','crystal','ripple','orb','heart'],
  ['orb','orb','snow','crown','dragon','lantern','sun','comet','crystal','bell']
];
export function modelFamily(item) {
  const index = Number(item.id.split('-')[1]);
  const silhouettes = families[item.category] || families[4];
  return silhouettes[index % silhouettes.length];
}
export function makeModels(T) {
  function outline(points, depth = .45) {
    const shape = new T.Shape();
    points.forEach(([x,y],i)=>i ? shape.lineTo(x,y) : shape.moveTo(x,y));
    shape.closePath();
    const geometry = new T.ExtrudeGeometry(shape,{depth,steps:1,bevelThickness:.11,bevelSize:.12,bevelSegments:2,curveSegments:10});
    geometry.translate(0,0,-depth/2);
    geometry.computeVertexNormals();
    return geometry;
  }
  function radial(arms, inner, radius = .9, rotation = Math.PI/2) {
    return Array.from({length:arms*2},(_,i) => {
      const angle = rotation + i*Math.PI/arms;
      const r = i%2 ? inner : radius;
      return [Math.cos(angle)*r,Math.sin(angle)*r];
    });
  }
  function turned(points) {
    return new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),20);
  }
  const heart = Array.from({length:32},(_,i)=>{
    const a = i / 32 * Math.PI * 2;
    return [.054 * 16 * Math.sin(a)**3,.055 * (13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))+.18];
  });
  const crescent = [
    ...Array.from({length:19},(_,i)=>{const a=(45 + i*15)*Math.PI/180;return [.86*Math.cos(a),.86*Math.sin(a)];}),
    ...Array.from({length:17},(_,i)=>{const y=-.61+i*1.22/16;return [.60-.79*Math.cos(y/.61*Math.PI/2),y];})
  ];
  const snow = Array.from({length:6},(_,i)=>{
    const angle=Math.PI/2+i*Math.PI/3;
    return [[-.17,.28],[-.38,.51],[-.30,.62],[-.15,.50],[-.10,.86],[.10,.86],[.15,.50],[.30,.62],[.38,.51],[.17,.28]].map(([x,y])=>[
      x*Math.sin(angle)+y*Math.cos(angle),-x*Math.cos(angle)+y*Math.sin(angle)
    ]);
  }).flat();
  const record=new T.CylinderGeometry(.9,.9,.20,36);
  record.rotateX(Math.PI/2);
  return new Map(Object.entries({
    orb:new T.SphereGeometry(.94,18,12),
    crystal:new T.IcosahedronGeometry(1.01,0),
    heart:outline(heart,.49),
    shield:outline([[-.76,.62],[0,.84],[.76,.62],[.65,-.28],[0,-.83],[-.65,-.28]],.34),
    comet:outline(radial(5,.43),.37),
    sun:outline(radial(12,.73),.33),
    crescent:outline(crescent,.34),
    snow:outline(snow,.22),
    crown:outline([[-.88,.49],[-.44,.20],[0,.85],[.44,.20],[.88,.49],[.62,-.57],[-.62,-.57]],.51),
    dragon:outline([[-.75,-.64],[-.05,-.65],[.48,-.27],[.41,.07],[.14,.01],[.23,.36],[.55,.37],[.73,.78],[.14,.65],[-.13,.77],[-.09,.43],[-.60,.20],[-.39,-.12],[-.09,-.06],[-.20,-.36]],.54),
    lantern:turned([[0,-.86],[.37,-.83],[.48,-.70],[.68,-.39],[.75,0],[.67,.40],[.49,.65],[.30,.76],[.30,.85],[0,.85]]),
    bell:turned([[0,-.73],[.64,-.70],[.83,-.59],[.74,-.47],[.59,-.34],[.43,.35],[.34,.60],[.15,.79],[0,.80]]),
    ripple:turned([[0,-.84],[.34,-.83],[.58,-.62],[.76,-.36],[.81,-.18],[.70,-.04],[.81,.09],[.71,.24],[.77,.37],[.54,.63],[.33,.76],[0,.78]]),
    record
  }));
}

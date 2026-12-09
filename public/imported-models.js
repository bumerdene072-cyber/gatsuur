// Licensed source models and their mobile LODs are bundled under /models.
const ornamentAssets = ['glass-ruby','glass-gold','glass-silver','glass-blue','glass-green',
  'glass-banded','glass-drop','gold-bell','silver-star','lantern','candy'];

export function assetFor(item) {
  const index = Number(item.id.split('-')[1]);
  if (item.category === 4 && index < 5) return ['glass-gold','glass-ruby','silver-star','glass-gold','glass-drop'][index];
  return ornamentAssets[(index + item.category * 2) % ornamentAssets.length];
}

export function createModelLibrary(T, environment) {
  const loader = new T.GLTFLoader();
  const requests = new Map();
  const load = name => {
    if (!requests.has(name)) requests.set(name, loader.loadAsync('/models/' + name + '.glb').then(result=>result.scene));
    return requests.get(name);
  };

  async function ornament(name, far) {
    const root = await load(name + (far ? '-far' : ''));
    root.updateMatrixWorld(true);
    let mesh;
    root.traverse(object=>{if (object.isMesh && !mesh) mesh=object;});
    if (!mesh) throw new Error('Missing ornament mesh: ' + name);
    const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    geometry.computeBoundingBox();
    const {min,max} = geometry.boundingBox;
    const middle = geometry.boundingBox.getCenter(new T.Vector3());
    const extent = geometry.boundingBox.getSize(new T.Vector3());
    geometry.translate(-middle.x,-middle.y,-middle.z);
    const scale=2/Math.max(extent.x,extent.y,extent.z);
    geometry.scale(scale,scale,scale);
    const material=mesh.material.clone();
    material.envMap=environment;
    material.envMapIntensity=far ? .55 : 1;
    return {geometry,material,top:(max.y-min.y)*scale/2};
  }

  return {ornament,ornamentAssets};
}

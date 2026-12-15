import {premiumModel} from './premium-models.js';
// Licensed source models and their mobile LODs are bundled under /models.
const ornamentAssets = ['glass-ruby','glass-gold','glass-silver','glass-blue','glass-green',
  'glass-banded','glass-drop','gold-bell','silver-star','lantern','candy','champagne','nutcracker','filigree-star'];

export function assetFor(item) {
  if (item.asset) return item.asset;
  const index = Number(item.id.split('-')[1]);
  if (item.category === 4 && index < 5) return ['champagne','glass-ruby','silver-star','filigree-star','glass-drop'][index];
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
    if(name.startsWith('premium-')) return premiumModel(T,name,far,environment);
    const root = await load(name + (far && !name.startsWith('ready-') ? '-far' : ''));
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

  async function christmasTree() {
    let assetName='user-fir';
    const source=await load(assetName).catch(()=>{assetName='norway';return load(assetName);});
    const bounds=new T.Box3().setFromObject(source);
    const size=bounds.getSize(new T.Vector3());
    const middle=bounds.getCenter(new T.Vector3());
    const model=new T.Group();
    source.position.set(-middle.x,-bounds.min.y,-middle.z);
    model.add(source);
    model.userData.assetName=assetName;
    model.scale.set(8.58/size.x,11.04/size.y,8.58/size.z);
    model.rotation.y=.37;
    model.position.y=-.10;
    source.traverse(mesh=>{
      if (!mesh.isMesh) return;
      mesh.material.envMap=environment;
      mesh.material.envMapIntensity=.55;
      mesh.material.roughness=1;
      mesh.material.metalness=0;
    });
    return model;
  }
  return {ornament,ornamentAssets,christmasTree};
}

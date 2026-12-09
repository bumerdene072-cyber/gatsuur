// Licensed source models and their mobile LODs are bundled under /models.
const ornamentAssets = ['red-bauble','blue-bauble','bells','lantern','candy'];

export function assetFor(item) {
  const index = Number(item.id.split('-')[1]);
  if (item.category === 4 && index < 3) return index === 2 ? 'blue-bauble' : 'red-bauble';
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

  async function fir(radiusAt) {
    const root=await load('fir');
    root.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(root);
    const center=bounds.getCenter(new T.Vector3());
    const span=bounds.getSize(new T.Vector3());
    const bands=34;
    const profile=Array(bands).fill(0);
    const parts=[];
    const point=new T.Vector3();
    root.traverse(mesh=>{
      if (!mesh.isMesh) return;
      const geometry=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
      const vertices=geometry.attributes.position;
      for (let i=0;i<vertices.count;i++) {
        point.fromBufferAttribute(vertices,i);
        const fraction=(point.y-bounds.min.y)/span.y;
        const band=Math.min(bands-1,Math.max(0,Math.floor(fraction*bands)));
        profile[band]=Math.max(profile[band],Math.hypot(point.x-center.x,point.z-center.z));
      }
      parts.push({geometry,material:mesh.material});
    });
    const globalRadius=Math.max(...profile);
    const radii=profile.map((radius,i)=>Math.max(radius,profile[i-1]||0,profile[i+1]||0,globalRadius*.034));
    const group=new T.Group();
    for (const {geometry,material} of parts) {
      const vertices=geometry.attributes.position;
      for (let i=0;i<vertices.count;i++) {
        point.fromBufferAttribute(vertices,i);
        const fraction=T.MathUtils.clamp((point.y-bounds.min.y)/span.y,0,1);
        const band=Math.min(bands-1,fraction*(bands-1));
        const low=Math.floor(band);
        const radial=T.MathUtils.lerp(radii[low],radii[Math.min(bands-1,low+1)],band-low);
        const target=radiusAt(Math.max(0,(fraction*10.85-.68)/10.42))*.96;
        const uniform=4.68/globalRadius;
        const mapped=T.MathUtils.clamp(target/radial,uniform*.61,uniform*1.68);
        vertices.setXYZ(i,(point.x-center.x)*mapped,fraction*10.85-.08,(point.z-center.z)*mapped);
      }
      geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      material.roughness=.93;
      material.metalness=0;
      material.envMap=environment;
      material.envMapIntensity=.16;
      group.add(new T.Mesh(geometry,material));
    }
    return group;
  }
  return {ornament,fir,ornamentAssets};
}

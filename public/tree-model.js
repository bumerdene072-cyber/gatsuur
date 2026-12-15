export const opensAt = Date.parse('2026-12-31T00:00:00+08:00');
export const goldenAngle = Math.PI * (3 - Math.sqrt(5));
export const tiers = 36;
export const radiusAt = t => 4.65 * (1 - t) ** 1.18 + .23;
export const clearance = .188;
export const branches = [];
export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
for (let tier = 0; tier < tiers; tier++) {
  const t = tier / tiers;
  const count = Math.round(25 - t * 15);
  for (let k = 0; k < count; k++) {
    const angle = tier * goldenAngle + k * Math.PI * 2 / count;
    const radius = radiusAt(t) * (.86 + .14 * Math.sin(k * 94.3 + tier));
    branches.push({ angle, radius, y: .82 + tier * .289, droop: .29 - .21 * t, tier });
  }
}
export function pointAt(branch, t) {
  return [Math.cos(branch.angle) * branch.radius * t,
    branch.y - branch.droop * t + .09 * t * t,
    Math.sin(branch.angle) * branch.radius * t];
}
export const distanceSquared = (a, b) => (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2;
export const hangsNearBranch = point => branches.some(branch => {
  const radius = Math.hypot(point[0], point[2]);
  if (radius > branch.radius + .15 || Math.abs(branch.y - point[1]) > .48) return false;
  const t = Math.min(1, radius / branch.radius);
  return t >= .24 && distanceSquared(point, pointAt(branch, t)) < .16 ** 2;
});
export function seedOrnaments(catalog) {
  catalog = catalog.filter(item=>!item.asset);
  const records = [];
  for (const [pass, fraction] of [.94, .72, .50, .83, .61].entries()) {
    for (const [index, branch] of branches.entries()) {
      if (records.length >= 1080) return records;
      const point = pointAt(branch, fraction + .035 * Math.sin(index * goldenAngle + pass));
      if (records.some(item => distanceSquared(item.point, point) < clearance ** 2)) continue;
      const item = catalog[(index * 17 + 31 * pass) % catalog.length];
      records.push({ id: 's' + records.length, name: 'Цасан од ' + (records.length + 1), item: item.id, point, seeded: true });
    }
  }
  return records;
}

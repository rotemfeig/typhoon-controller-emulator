const SNAP_THRESHOLD = 2.5;

export function calcSnaps(dragKey, positions, containerRect) {
  const item = positions[dragKey];
  if (!item) return { snappedTop: item?.top, snappedLeft: item?.left, guides: [] };

  const w = item.size ?? item.width ?? 0;
  const h = item.size != null
    ? (item.size * containerRect.width) / containerRect.height
    : (item.height ?? 0);

  const cx = item.left + w / 2;
  const cy = item.top + h / 2;

  let bestX = null;
  let bestY = null;

  const tryX = (dist, snapLeft, guidePos) => {
    if (Math.abs(dist) < SNAP_THRESHOLD && (!bestX || Math.abs(dist) < Math.abs(bestX.dist))) {
      bestX = { dist, snapLeft, guide: { type: 'vertical', pos: guidePos } };
    }
  };

  const tryY = (dist, snapTop, guidePos) => {
    if (Math.abs(dist) < SNAP_THRESHOLD && (!bestY || Math.abs(dist) < Math.abs(bestY.dist))) {
      bestY = { dist, snapTop, guide: { type: 'horizontal', pos: guidePos } };
    }
  };

  // Snap to container center
  tryX(cx - 50, 50 - w / 2, 50);
  tryY(cy - 50, 50 - h / 2, 50);

  for (const [key, other] of Object.entries(positions)) {
    if (key === dragKey) continue;

    const ow = other.size ?? other.width ?? 0;
    const oh = other.size != null
      ? (other.size * containerRect.width) / containerRect.height
      : (other.height ?? 0);
    const ocx = other.left + ow / 2;
    const ocy = other.top + oh / 2;

    // Center-to-center
    tryX(cx - ocx, ocx - w / 2, ocx);
    tryY(cy - ocy, ocy - h / 2, ocy);

    // Edge-to-edge
    tryX(item.left - other.left, other.left, other.left);
    tryX((item.left + w) - (other.left + ow), other.left + ow - w, other.left + ow);
    tryY(item.top - other.top, other.top, other.top);
    tryY((item.top + h) - (other.top + oh), other.top + oh - h, other.top + oh);
  }

  const guides = [];
  if (bestX) guides.push(bestX.guide);
  if (bestY) guides.push(bestY.guide);

  return {
    snappedLeft: bestX ? bestX.snapLeft : item.left,
    snappedTop: bestY ? bestY.snapTop : item.top,
    guides,
  };
}

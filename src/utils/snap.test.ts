import { describe, it, expect } from 'vitest';
import { calcSnaps } from './snap';

const rect = { width: 800, height: 600 };

describe('calcSnaps', () => {
  it('returns original position when no other items', () => {
    const positions = {
      trigger: { top: 10, left: 20, width: 50, height: 7, rotate: 0 },
    };
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedTop).toBe(10);
    expect(result.snappedLeft).toBe(20);
    expect(result.guides).toEqual([]);
  });

  it('snaps to container center', () => {
    const w = 50;
    // cx = left + w/2 => for cx === 50, left = 50 - 25 = 25
    const positions = {
      trigger: { top: 10, left: 25, width: w, height: 7, rotate: 0 },
    };
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedLeft).toBe(25);
    expect(result.guides).toEqual(
      expect.arrayContaining([{ type: 'vertical', pos: 50 }])
    );
  });

  it('snaps vertically to container center', () => {
    const h = 7;
    // For width/height items, h is used directly (no aspect ratio conversion)
    const topForCenter = 50 - h / 2; // 46.5
    const positions = {
      trigger: { top: topForCenter, left: 10, width: 50, height: h, rotate: 0 },
    };
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedTop).toBeCloseTo(topForCenter, 1);
    expect(result.guides).toEqual(
      expect.arrayContaining([{ type: 'horizontal', pos: 50 }])
    );
  });

  it('snaps center-to-center between items', () => {
    const pushCx = 31; // push left=21.5, size=19, cx=31
    const triggerW = 50;
    const triggerLeft = pushCx - triggerW / 2 + 1; // 31 - 25 + 1 = 7, cx = 32 (1 away from 31)
    const positions = {
      trigger: { top: 10, left: triggerLeft, width: triggerW, height: 7, rotate: 0 },
      push: { top: 40, left: 21.5, size: 19, rotate: 0 },
    };
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedLeft).toBeCloseTo(pushCx - triggerW / 2, 1);
    expect(result.guides).toEqual(
      expect.arrayContaining([{ type: 'vertical', pos: pushCx }])
    );
  });

  it('snaps edge-to-edge between items', () => {
    const positions = {
      trigger: { top: 10, left: 21.8, width: 50, height: 7, rotate: 0 },
      push: { top: 40, left: 22, size: 19, rotate: 0 },
    };
    // left edge: trigger.left=21.8 vs push.left=22, dist=0.2 < 2.5
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedLeft).toBe(22);
    expect(result.guides).toEqual(
      expect.arrayContaining([{ type: 'vertical', pos: 22 }])
    );
  });

  it('does not snap beyond SNAP_THRESHOLD (2.5)', () => {
    const positions = {
      trigger: { top: 10, left: 10, width: 50, height: 7, rotate: 0 },
      push: { top: 40, left: 16, size: 19, rotate: 0 },
    };
    // left edge distance = |10 - 16| = 6 > 2.5
    // cx trigger = 35, cx push = 25.5, dist=9.5 > 2.5
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedLeft).toBe(10);
    expect(result.snappedTop).toBe(10);
    expect(result.guides).toEqual([]);
  });

  it('handles items with size dimension (square items)', () => {
    const positions = {
      dpad: { top: 48.5, left: 49, size: 23, rotate: 0 },
    };
    // cx = 49 + 11.5 = 60.5, far from 50
    // cy = 48.5 + (23 * 800 / 600)/2 = 48.5 + 15.33 = 63.83, far from 50
    // So no snap expected here
    const result = calcSnaps('dpad', positions, rect);
    expect(result.guides).toEqual([]);
  });

  it('handles items with width/height dimensions', () => {
    const positions = {
      trigger: { top: 49, left: 24, width: 52, height: 7, rotate: 0 },
    };
    // cx = 24 + 26 = 50 — exact center!
    const result = calcSnaps('trigger', positions, rect);
    expect(result.snappedLeft).toBe(24);
    expect(result.guides).toEqual(
      expect.arrayContaining([{ type: 'vertical', pos: 50 }])
    );
  });

  it('returns zero values gracefully for missing dragKey', () => {
    const positions = {};
    const result = calcSnaps('missing', positions, rect);
    expect(result.snappedTop).toBe(0);
    expect(result.snappedLeft).toBe(0);
    expect(result.guides).toEqual([]);
  });
});

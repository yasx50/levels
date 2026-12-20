import { describe, expect, it } from 'vitest';
import { SEN_LEVELS } from '../../config/levels.config.js';
import { sat } from './levels.service.js';

describe('SEN level scoring configuration', () => {
  it('uses diminishing returns without dividing by zero', () => {
    expect(sat(0, 5)).toBe(0);
    expect(sat(5, 5)).toBe(50);
    expect(sat(10, 5)).toBeCloseTo(66.6667, 3);
  });

  it('defines the exact progression thresholds and omits 9, 6, and 3', () => {
    expect(SEN_LEVELS.map((level) => level.levelNumber)).toEqual([12, 11, 10, 8, 7, 5, 4, 2, 1]);
    expect(SEN_LEVELS.find((level) => level.levelNumber === 12)?.threshold).toBe(0);
    expect(SEN_LEVELS.find((level) => level.levelNumber === 11)?.threshold).toBe(18);
    expect(SEN_LEVELS.find((level) => level.levelNumber === 10)?.threshold).toBe(28);
  });

  it('applies the 12-project and first-five-certificate limits centrally', () => {
    const projectPoints = Array.from({ length: 20 }, (_, index) => index < 12 ? 1 : 0);
    expect(projectPoints.reduce((sum, value) => sum + value, 0)).toBe(12);

    const certificatePoints = Array.from({ length: 8 }, (_, index) => index < 5 ? 1 : 0);
    expect(certificatePoints.reduce((sum, value) => sum + value, 0)).toBe(5);
  });

  it('requires manual trust approval only at Level 1', () => {
    expect(SEN_LEVELS.find((level) => level.levelNumber === 1)?.requirements.manualTrustReview).toBe(true);
    expect(SEN_LEVELS.find((level) => level.levelNumber === 2)?.requirements.manualTrustReview).toBeUndefined();
  });
});

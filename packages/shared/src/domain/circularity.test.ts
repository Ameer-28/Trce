import { describe, expect, it } from 'vitest';
import {
  calculateCircularity,
  calculateLevel,
  type UserCircularityInput,
} from './circularity';

describe('calculateCircularity and calculateLevel (T-206)', () => {
  describe('calculateLevel', () => {
    it('returns Tier 1 (Pemula Sirkular) for 0 points', () => {
      const level = calculateLevel(0);
      expect(level.tier).toBe(1);
      expect(level.title).toBe('Pemula Sirkular');
      expect(level.current_points).toBe(0);
      expect(level.next_tier_points).toBe(50);
      expect(level.progress_percent).toBe(0);
    });

    it('returns Tier 1 for points between 1 and 49', () => {
      const level = calculateLevel(25);
      expect(level.tier).toBe(1);
      expect(level.title).toBe('Pemula Sirkular');
      expect(level.progress_percent).toBe(50);
    });

    it('returns Tier 2 (Penyelamat Serat) for points 50 to 149', () => {
      const level50 = calculateLevel(50);
      expect(level50.tier).toBe(2);
      expect(level50.title).toBe('Penyelamat Serat');
      expect(level50.next_tier_points).toBe(150);
      expect(level50.progress_percent).toBe(0);

      const level100 = calculateLevel(100);
      expect(level100.tier).toBe(2);
      expect(level100.progress_percent).toBe(50);
    });

    it('returns Tier 3 (Pejuang Sirkular) for points 150 to 299', () => {
      const level150 = calculateLevel(150);
      expect(level150.tier).toBe(3);
      expect(level150.title).toBe('Pejuang Sirkular');
      expect(level150.next_tier_points).toBe(300);
      expect(level150.progress_percent).toBe(0);

      const level225 = calculateLevel(225);
      expect(level225.tier).toBe(3);
      expect(level225.progress_percent).toBe(50);
    });

    it('returns Tier 4 (Pelopor Nol Limbah) for 300+ points', () => {
      const level300 = calculateLevel(300);
      expect(level300.tier).toBe(4);
      expect(level300.title).toBe('Pelopor Nol Limbah');
      expect(level300.next_tier_points).toBeNull();
      expect(level300.progress_percent).toBe(100);

      const level500 = calculateLevel(500);
      expect(level500.tier).toBe(4);
      expect(level500.current_points).toBe(500);
      expect(level500.progress_percent).toBe(100);
    });

    it('handles negative or decimal values safely', () => {
      const levelNegative = calculateLevel(-20);
      expect(levelNegative.current_points).toBe(0);
      expect(levelNegative.tier).toBe(1);

      const levelDecimal = calculateLevel(49.8);
      expect(levelDecimal.current_points).toBe(49);
      expect(levelDecimal.tier).toBe(1);
    });
  });

  describe('calculateCircularity', () => {
    it('returns zero points and locked badges for empty wardrobe', () => {
      const emptyInput: UserCircularityInput = {
        total_garments: 0,
        label_verified_garments: 0,
        pure_fiber_garments: 0,
        recycled_garments: 0,
        shared_garments: 0,
      };

      const res = calculateCircularity(emptyInput);
      expect(res.points).toBe(0);
      expect(res.level.tier).toBe(1);
      expect(res.badges.every((b) => !b.unlocked)).toBe(true);
    });

    it('unlocks first_garment when user registers 1 garment', () => {
      const input: UserCircularityInput = {
        total_garments: 1,
        label_verified_garments: 0,
        pure_fiber_garments: 0,
        recycled_garments: 0,
        shared_garments: 0,
      };

      const res = calculateCircularity(input);
      expect(res.points).toBe(10);
      const firstBadge = res.badges.find((b) => b.id === 'first_garment');
      expect(firstBadge?.unlocked).toBe(true);
      const curatorBadge = res.badges.find((b) => b.id === 'wardrobe_curator');
      expect(curatorBadge?.unlocked).toBe(false);
    });

    it('unlocks all badges and reaches Tier 3 or 4 for active circular user', () => {
      const input: UserCircularityInput = {
        total_garments: 6, // 6 * 10 = 60
        label_verified_garments: 4, // 4 * 15 = 60
        pure_fiber_garments: 3, // 3 * 10 = 30
        shared_garments: 2, // 2 * 20 = 40
        recycled_garments: 4, // 4 * 30 = 120
      };
      // Total points: 60 + 60 + 30 + 40 + 120 = 310 (Tier 4)

      const res = calculateCircularity(input);
      expect(res.points).toBe(310);
      expect(res.level.tier).toBe(4);
      expect(res.level.title).toBe('Pelopor Nol Limbah');
      expect(res.badges.every((b) => b.unlocked)).toBe(true);
    });

    it('safely handles missing or negative input values', () => {
      const messyInput = {
        total_garments: -5,
        label_verified_garments: 0,
        pure_fiber_garments: 0,
        recycled_garments: 0,
        shared_garments: 0,
      } as UserCircularityInput;

      const res = calculateCircularity(messyInput);
      expect(res.points).toBe(0);
      expect(res.summary.total_garments).toBe(0);
    });
  });
});

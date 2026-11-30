import { describe, expect, it } from 'vitest';
import { calculateDistanceKm } from './geo';

describe('calculateDistanceKm (Haversine)', () => {
  it('returns 0 for the same origin and destination coordinates', () => {
    const point = { latitude: -6.2088, longitude: 106.8456 };
    expect(calculateDistanceKm(point, point)).toBe(0);
  });

  it('calculates 1 degree distance along equator correctly (~111.19 km)', () => {
    const p1 = { latitude: 0, longitude: 0 };
    const p2 = { latitude: 0, longitude: 1 };
    const distance = calculateDistanceKm(p1, p2);
    expect(distance).toBeCloseTo(111.19, 1);
  });

  it('calculates 1 degree distance along meridian correctly (~111.19 km)', () => {
    const p1 = { latitude: 0, longitude: 0 };
    const p2 = { latitude: 1, longitude: 0 };
    const distance = calculateDistanceKm(p1, p2);
    expect(distance).toBeCloseTo(111.19, 1);
  });

  it('calculates distance between Jakarta and Bandung accurately (~120 km)', () => {
    const monasJakarta = { latitude: -6.175392, longitude: 106.827153 };
    const gedungSateBandung = { latitude: -6.902484, longitude: 107.61881 };
    const distance = calculateDistanceKm(monasJakarta, gedungSateBandung);
    // Great circle distance is ~120.0 km
    expect(distance).toBeGreaterThan(119);
    expect(distance).toBeLessThan(121);
  });

  it('calculates distance between London and Paris accurately (~343 km)', () => {
    const london = { latitude: 51.5074, longitude: -0.1278 };
    const paris = { latitude: 48.8566, longitude: 2.3522 };
    const distance = calculateDistanceKm(london, paris);
    expect(distance).toBeGreaterThan(342);
    expect(distance).toBeLessThan(345);
  });

  it('is symmetric: distance(A, B) === distance(B, A)', () => {
    const a = { latitude: -6.2, longitude: 106.8 };
    const b = { latitude: -7.25, longitude: 112.75 }; // Jakarta - Surabaya
    expect(calculateDistanceKm(a, b)).toBe(calculateDistanceKm(b, a));
  });
});

// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { mergeHoyolabMappings } from '../update-hoyolab-map.mjs';
import { TRAVELER_VARIANTS } from '../../src/utils/hoyolabIntegrity.js';
import characters from '../../src/data/characters.json';
import weapons from '../../src/data/weapons.json';
import existing from '../../src/data/hoyolabMap.json';

const repaired = {
  characters: {
    10000136: 'Mitya',
    10000137: 'Valeriy',
    10000147: 'Danica',
    10000149: 'Anastasya',
  },
  weapons: {
    14525: 'StarsealedEdict',
    15517: 'Silverdawn',
    12517: 'TorrentsOfSpring',
    12438: 'BlazingLionfang',
  },
};
const readFixture = () => ({
  characters,
  weapons,
  travelers: TRAVELER_VARIANTS.map((id) => ({ id })),
  existing: structuredClone(existing),
  upstreamCharacters: [],
  upstreamWeapons: [],
});

describe('upstream HoYoLAB mapping merge', () => {
  it('retains all eight verified repairs and all other mappings when upstream lags', () => {
    const fixture = readFixture();
    const result = mergeHoyolabMappings(fixture);
    expect(result).toEqual(existing);
    expect(result.characters).toMatchObject(repaired.characters);
    expect(result.weapons).toMatchObject(repaired.weapons);
    expect(fixture.existing).toEqual(existing);
  });

  it('adds a verified upstream identity where the existing canonical entity lacks a mapping', () => {
    const fixture = readFixture();
    delete fixture.existing.characters['10000147'];
    fixture.upstreamCharacters = [{ id: 10000147, name: 'Danica' }];
    expect(mergeHoyolabMappings(fixture)).toEqual(existing);
    expect(fixture.existing.characters['10000147']).toBeUndefined();
  });

  it.each([
    [{ id: 10000147, name: 'Anastasya' }, /already mapped/],
    [{ id: 10000999, name: 'Danica' }, /already mapped/],
    [
      { id: 10000147, name: 'Unknown upstream entity' },
      /disagrees with existing mapping/,
    ],
  ])(
    'rejects conflicting upstream identities without mutating the existing map',
    (entry, message) => {
      const fixture = readFixture();
      fixture.upstreamCharacters = [entry];
      expect(() => mergeHoyolabMappings(fixture)).toThrow(message);
      expect(fixture.existing).toEqual(existing);
    }
  );

  it('rejects ambiguous normalized canonical names and duplicate upstream IDs', () => {
    const fixture = readFixture();
    fixture.characters = [...characters, { id: 'FakeDanica', name: 'Da-nica' }];
    expect(() => mergeHoyolabMappings(fixture)).toThrow(
      /ambiguous canonical name/
    );
    fixture.characters = characters;
    fixture.upstreamCharacters = [
      { id: 10000147, name: 'Danica' },
      { id: 10000147, name: 'Danica' },
    ];
    expect(() => mergeHoyolabMappings(fixture)).toThrow(
      /duplicate upstream numeric ID/
    );
  });
});

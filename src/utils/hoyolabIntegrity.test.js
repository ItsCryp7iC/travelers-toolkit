import { describe, expect, it } from 'vitest';
import {
  auditHoyolabMappings,
  normalizeHoyolabId,
  parseDatabaseJson,
  TRAVELER_VARIANTS,
} from './hoyolabIntegrity';

const travelers = TRAVELER_VARIANTS.map((id) => ({ id }));
const characters = [{ id: 'Danica' }, { id: 'Mitya' }];
const weapons = [{ id: 'Silverdawn' }];
const mappings = {
  characters: {
    10000005: 'Traveler',
    10000007: 'Traveler',
    10000147: 'Danica',
  },
  weapons: { 15517: 'Silverdawn' },
};

describe('HoYoLAB mapping integrity', () => {
  it.each(['', '0', '-1', '1.5', '1e5', '12abc', '00123', '9007199254740992'])(
    'rejects malformed ID %s',
    (input) => {
      expect(normalizeHoyolabId(input)).toBeNull();
    }
  );
  it('normalizes surrounding whitespace without imposing an ID length', () => {
    expect(normalizeHoyolabId(' 10000149 ')).toBe('10000149');
    expect(normalizeHoyolabId('123')).toBe('123');
  });
  it('counts applicable entities and explicitly accounts for special cases', () => {
    const audit = auditHoyolabMappings({
      characters,
      weapons,
      travelers,
      mappings,
    });
    expect(audit.categories.characters).toEqual({
      total: 2,
      mapped: 1,
      missing: ['Mitya'],
    });
    expect(audit.categories.weapons).toEqual({
      total: 1,
      mapped: 1,
      missing: [],
    });
    expect(audit.errors).toEqual([]);
    expect(audit.healthy).toBe(false);
    expect(audit.exclusions).toEqual(['10000117', '10000118']);
  });
  it('detects a removed mapping and a missing Traveler mapping independently', () => {
    const complete = {
      ...mappings,
      characters: { ...mappings.characters, 10000136: 'Mitya' },
    };
    expect(
      auditHoyolabMappings({
        characters,
        weapons,
        travelers,
        mappings: complete,
      }).healthy
    ).toBe(true);
    const removed = structuredClone(complete);
    delete removed.weapons['15517'];
    delete removed.characters['10000007'];
    const audit = auditHoyolabMappings({
      characters,
      weapons,
      travelers,
      mappings: removed,
    });
    expect(audit.categories.weapons.missing).toEqual(['Silverdawn']);
    expect(audit.errors).toContain(
      'Missing required Traveler mapping 10000007'
    );
    expect(audit.healthy).toBe(false);
  });

  it('detects invalid targets, duplicate entities and unintentional aliases', () => {
    const audit = auditHoyolabMappings({
      characters: [...characters, characters[0]],
      weapons,
      travelers,
      mappings: {
        ...mappings,
        characters: {
          ...mappings.characters,
          10000148: 'Danica',
          10000149: 'Missing',
          10000117: 'Mitya',
        },
      },
    });
    expect(audit.errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('duplicate internal ID Danica'),
        expect.stringContaining('multiple mappings target Danica'),
        expect.stringContaining('invalid target Missing'),
        expect.stringContaining('intentionally excluded'),
      ])
    );
  });
  it('reports numeric IDs shared across character and weapon categories', () => {
    const audit = auditHoyolabMappings({
      characters,
      weapons,
      travelers,
      mappings: { ...mappings, weapons: { 10000147: 'Silverdawn' } },
    });
    expect(audit.errors).toContain(
      'Numeric ID 10000147 is present in both mapping categories'
    );
  });
  it('rejects duplicate key syntax before JSON parsing loses it', () => {
    expect(() =>
      parseDatabaseJson('{"weapons":{"11501":"A","11501":"B"}}', 'map')
    ).toThrow('duplicate JSON key 11501');
    expect(() =>
      parseDatabaseJson(
        '{"weapons":{"11501":"A"},"characters":{"11501":"B"}}',
        'map'
      )
    ).not.toThrow();
    expect(() =>
      parseDatabaseJson(
        String.raw`{"weapons":{"11501":"A","\u00311501":"B"}}`,
        'map'
      )
    ).toThrow('duplicate JSON key 11501');
    expect(() =>
      parseDatabaseJson('{"nested":[{"id":1,"id":2}]}', 'data')
    ).toThrow('duplicate JSON key id');
  });
});

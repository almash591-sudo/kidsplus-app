import { describe, expect, it } from 'vitest';
import { worldGame } from './games';
import { WORLD_LESSONS } from './world-lessons';

describe('библиотека общеобразования', () => {
  it('сохраняет уникальные ключи импорта и совместима со схемой игры', () => {
    const keys = WORLD_LESSONS.map(({ key }) => key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const { key, spec } of WORLD_LESSONS) {
      expect(worldGame.safeParse(spec).success, key).toBe(true);
    }
  });

  it('для каждой темы даёт озвученные карточки, практику и задания посложнее', () => {
    for (const topic of ['money', 'taxes', 'learning', 'technology', 'earth', 'city']) {
      const lesson = WORLD_LESSONS.find(({ key }) => key === topic);
      const challenge = WORLD_LESSONS.find(({ key }) => key === topic + '-challenge');
      expect(lesson?.spec.notes.length ?? 0, topic).toBeGreaterThan(0);
      expect(challenge?.spec.rounds.length ?? 0, topic).toBeGreaterThan(
        lesson?.spec.rounds.length ?? 0,
      );
    }
  });
});

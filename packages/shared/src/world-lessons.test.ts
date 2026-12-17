import { describe, expect, it } from 'vitest';
import { worldGame } from './games';
import { WORLD_LESSONS } from './world-lessons';

describe('библиотека общеобразования', () => {
  it('сохраняет уникальные ключи импорта и совместима со схемой игры', () => {
    const keys = WORLD_LESSONS.map(({ key }) => key);
    expect(new Set(keys).size).toBe(keys.length);
    for (const { key, spec } of WORLD_LESSONS) {
      const parsed = worldGame.safeParse(spec);
      expect(parsed.success, parsed.success ? key : `${key}: ${parsed.error.message}`).toBe(true);
    }
  });

  it('для каждой темы даёт озвученные карточки, практику и задания посложнее', () => {
    const topics = worldGame.shape.topic.options.filter(
      (topic) => topic !== 'riddles' && topic !== 'order' && topic !== 'history',
    );
    for (const topic of topics) {
      const lesson = WORLD_LESSONS.find(({ key }) => key === topic);
      const challenge = WORLD_LESSONS.find(({ key }) => key === topic + '-challenge');
      expect(lesson?.spec.topic, topic).toBe(topic);
      expect(challenge?.spec.topic, topic).toBe(topic);
      expect(lesson?.spec.notes.length ?? 0, topic).toBeGreaterThan(0);
      expect(challenge?.spec.rounds.length ?? 0, topic).toBeGreaterThan(
        lesson?.spec.rounds.length ?? 0,
      );
    }
  });
});

import { describe, expect, it } from 'vitest';
import { WORLD_LESSONS } from '@kidsplus/shared/world-lessons';
import {
  worldNoteScene,
  worldOptionPicture,
  worldRoundForChild,
  worldRoundScene,
} from './worldPictures';

describe('Общеобразование на картинках', () => {
  it.each(WORLD_LESSONS)('иллюстрирует карточки и все варианты в занятии $key', ({ spec }) => {
    for (const note of spec.notes) {
      const scene = worldNoteScene(note);
      expect(scene?.[0], note.title).toBeTruthy();
      expect(scene?.[1], note.title).toBeTruthy();
    }
    for (const stored of spec.rounds) {
      const round = worldRoundForChild(stored);
      const options = round.mode === 'order' ? round.steps : round.options;
      const pictures = options.map((option) => worldOptionPicture(round, option));
      expect(pictures.every(Boolean), round.prompt).toBe(true);
      expect(new Set(pictures).size, round.prompt).toBe(options.length);
    }
  });

  it('оставляет непредусмотренный вариант без чужой картинки', () => {
    const round = WORLD_LESSONS[0]!.spec.rounds[0]!;
    expect(worldOptionPicture(round, 'Другой вариант')).toBeUndefined();
    expect(worldOptionPicture({ ...round, prompt: 'Другой вопрос' }, 'Две монеты')).toBeUndefined();
  });

  it('упрощает встроенное вводное упражнение и сохраняет отредактированные задания', () => {
    const stored = WORLD_LESSONS.find(({ key }) => key === 'banking')!.spec.rounds[0]!;
    const exercise = worldRoundForChild(stored);
    expect(exercise.prompt).toContain('пять монет');
    expect(worldRoundScene(exercise)).toContain('🍎');
    const custom = { ...stored, explanation: 'Другое объяснение' };
    expect(worldRoundForChild(custom)).toBe(custom);
    const challenge = WORLD_LESSONS.find(({ key }) => key === 'banking-challenge')!.spec.rounds[0]!;
    expect(worldRoundForChild(challenge)).toBe(challenge);
  });
});

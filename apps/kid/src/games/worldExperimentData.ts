import type { SpecOf } from './common';

export type WorldExperiment = Extract<SpecOf<'world'>['activity'], 'drops' | 'shadows'>;

type Trial = {
  label: string;
  observation: string;
};

type Experiment = {
  prompt: string;
  test: string;
  summary: string;
  trials: [Trial, Trial];
  resultIndex: number;
};

export const WORLD_EXPERIMENTS: Record<WorldExperiment, Experiment> = {
  drops: {
    prompt:
      'Перед тобой бумажная салфетка и пластиковая крышка. Как думаешь, где вода впитается? Нажми на свою догадку.',
    test: 'Капни одинаково на каждый материал. По очереди нажимай на салфетку и крышку.',
    summary:
      'Салфетка впитала воду. На крышке капля осталась на поверхности. Сравни две картинки. Можно повторить этот опыт со взрослым на подносе.',
    trials: [
      {
        label: 'Бумажная салфетка',
        observation: 'На салфетке капля расплылась. Видишь широкое мокрое пятнышко?',
      },
      {
        label: 'Пластиковая крышка',
        observation: 'На гладкой крышке вода собралась в круглую каплю. Крышка не впитала воду.',
      },
    ],
    resultIndex: 0,
  },
  shadows: {
    prompt:
      'Слева Солнце низко, справа высоко. Где у одного и того же столба будет длиннее тень? Нажми на свою догадку.',
    test: 'Нажми на каждую картинку и посмотри, какая получается тень у столба.',
    summary:
      'При низком Солнце тень длиннее. При высоком Солнце та же фигурка даёт короткую тень. Со взрослым можно сравнить тень одного столба утром и днём.',
    trials: [
      {
        label: 'Солнце низко',
        observation: 'Солнце низко. Тень от столба тянется далеко по земле.',
      },
      {
        label: 'Солнце высоко',
        observation: 'Солнце высоко. Тень стала короче, хотя столб остался таким же.',
      },
    ],
    resultIndex: 0,
  },
};

export const PREDICTION_CONFIRMED = 'Твоя догадка совпала с результатом.';
export const PREDICTION_CHANGED = 'Опыт подсказал другой ответ. Теперь ты знаешь, что получится.';

export function worldExperimentTexts(experiment: WorldExperiment) {
  const { prompt, test, summary, trials } = WORLD_EXPERIMENTS[experiment];
  return [
    prompt,
    test,
    summary,
    PREDICTION_CONFIRMED,
    PREDICTION_CHANGED,
    ...trials.map(({ observation }) => observation),
  ];
}

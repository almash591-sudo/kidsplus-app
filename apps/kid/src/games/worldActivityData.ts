import type { SpecOf } from './common';
import { worldExperimentTexts } from './worldExperimentData';

export type WorldActivity = NonNullable<SpecOf<'world'>['activity']>;

export const BUDGET_TOTAL = 5;

export const BUDGET_ITEMS = [
  { key: 'lunch', title: 'Обед', picture: '🍲', cost: 2 },
  { key: 'saving', title: 'Копилка', picture: '🐷', cost: 2 },
  { key: 'stickers', title: 'Наклейки', picture: '🌟', cost: 1 },
  { key: 'bus', title: 'Билет', picture: '🚌', cost: 1 },
] as const;

export const BUDGET_SPEECH = {
  start:
    'В кошельке пять монет. Две положи на обед, две в копилку и одну на наклейки. Нажимай на плюс, чтобы переложить монету.',
  ready: 'Пять монет разложены. Посмотрим, не изменится ли план.',
  surprise:
    'Понадобился билет домой за одну монету. Обед и копилку оставь как есть. Откуда возьмёшь монету? Минус возвращает монету в кошелёк.',
  empty: 'Кошелёк пуст. Нажми на минус там, откуда хочешь вернуть монету.',
  done: 'Получилось! На обед и билет хватает. В копилке две монеты. Наклейки могут подождать.',
};

type WaterCell = 'river' | 'soil' | 'plant' | 'rock' | 'house' | 'leak';

export const WATER_CELLS: Record<WaterCell, { label: string; picture: string }> = {
  river: { label: 'Река', picture: '🏞️' },
  soil: { label: 'Земля', picture: '' },
  rock: { label: 'Камни', picture: '' },
  plant: { label: 'Станция очистки воды', picture: '🏭' },
  house: { label: 'Дом', picture: '🏠' },
  leak: { label: 'Труба с протечкой', picture: '💧' },
};

export const WATER_COLUMNS = 4;

export const WATER_MAPS: readonly {
  cells: readonly WaterCell[];
  route: readonly number[];
  prompt: string;
  success: string;
}[] = [
  {
    cells: [
      'river',
      'soil',
      'plant',
      'rock',
      'rock',
      'rock',
      'soil',
      'house',
      'rock',
      'rock',
      'soil',
      'rock',
    ],
    route: [0, 1, 2, 6, 7],
    prompt:
      'Проведи воду от реки через станцию к дому. Нажимай на клетку рядом с каплей, чтобы проложить трубу.',
    success: 'Вода дошла через станцию до дома. Из крана потекла вода!',
  },
  {
    cells: [
      'river',
      'rock',
      'soil',
      'rock',
      'soil',
      'leak',
      'plant',
      'rock',
      'rock',
      'rock',
      'soil',
      'house',
    ],
    route: [0, 4, 5, 6, 10, 11],
    prompt:
      'Теперь проведи воду к другому дому. Ищи путь через станцию. На новом участке может протекать труба.',
    success: 'Трубу починили. Вода дошла до станции, а потом до другого дома.',
  },
];

export const WATER_REPAIR = 'Труба протекает. Нажми на гаечный ключ, чтобы её починить.';

export const DETECTIVE_CARDS = [
  {
    label: 'Чат друга',
    picture: '🧒 💬',
    speech: 'Друг переслал сообщение: «Музей закрыт!» Он не написал, на какой день.',
  },
  {
    label: 'Вчерашнее объявление',
    picture: '🏛️ 📋 5',
    speech: 'Объявление музея: пятого числа музей закрыт на уборку.',
  },
  {
    label: 'Сегодняшнее расписание',
    picture: '🏛️ 📅 6',
    speech: 'Расписание музея: шестого числа музей открыт.',
  },
] as const;

export const DETECTIVE_READ =
  'Друг написал, что музей закрыт. Сегодня шестое число. Открой три картинки и послушай, кто и о каком дне говорит.';

export const DETECTIVE_TASKS = [
  {
    prompt: 'Сегодня шестое число. Что ты сообщишь семье?',
    scene: '🏛️ 📅 6',
    options: [
      { label: 'Сегодня музей открыт', picture: '🏛️ 🔓' },
      { label: 'Сегодня музей закрыт', picture: '🏛️ 🔒' },
      { label: 'Музей закрыт навсегда', picture: '🏛️ 🔒 ♾️' },
    ],
    success:
      'Музей был закрыт пятого числа. Сегодня шестое, и в расписании сказано, что он открыт.',
  },
  {
    prompt: 'На седьмое число расписания ещё нет. Что ты скажешь о завтрашнем дне?',
    scene: '🏛️ 📅 7 ❔',
    options: [
      { label: 'Пока не знаем. Можно спросить в музее', picture: '🏛️ ❔' },
      { label: 'Завтра точно открыто', picture: '🏛️ 🔓' },
      { label: 'Завтра точно закрыто', picture: '🏛️ 🔒' },
    ],
    success: 'О завтрашнем дне пока ничего не сказано. Это можно уточнить в музее.',
  },
] as const;

export function worldActivityTexts(activity: WorldActivity): string[] {
  switch (activity) {
    case 'budget':
      return Object.values(BUDGET_SPEECH);
    case 'water':
      return [...WATER_MAPS.flatMap(({ prompt, success }) => [prompt, success]), WATER_REPAIR];
    case 'detective':
      return [
        DETECTIVE_READ,
        ...DETECTIVE_CARDS.map(({ speech }) => speech),
        ...DETECTIVE_TASKS.flatMap(({ prompt, success, options }) => [
          prompt,
          success,
          ...options.map(({ label }) => label),
        ]),
      ];
    case 'drops':
    case 'shadows':
      return worldExperimentTexts(activity);
  }
}

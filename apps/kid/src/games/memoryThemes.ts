import type { SpecOf } from './common';

export type MemoryTheme = NonNullable<SpecOf<'memory'>['theme']>;

type MemoryPair = {
  item: string;
  scene: string;
  explanation: string;
};

type MemoryDeck = {
  title: string;
  hint: string;
  pairsPerGame: number;
  pairs: MemoryPair[];
};

export const CLASSIC_MEMORY_HINT = 'Открывай по две картинки и найди одинаковые!';

// В каждом листе первые два ряда — предметы, следующие два — соответствующие ситуации.
export const MEMORY_THEMES: Record<MemoryTheme, MemoryDeck> = {
  tools: {
    title: 'Инструменты',
    hint: 'Открой две карточки. Найди, какой инструмент подходит к делу.',
    pairsPerGame: 4,
    pairs: [
      {
        item: 'Кисть.',
        scene: 'Табурет покрашен только с одной стороны.',
        explanation: 'Кистью можно докрасить табурет.',
      },
      {
        item: 'Лейка.',
        scene: 'Земля в горшке сухая, листья поникли.',
        explanation: 'Из лейки можно полить землю вокруг растения.',
      },
      {
        item: 'Линейка.',
        scene: 'Две ленты разной длины.',
        explanation: 'Линейкой можно измерить каждую ленту.',
      },
      {
        item: 'Ключ.',
        scene: 'Замок заперт.',
        explanation: 'Подходящим ключом можно открыть замок.',
      },
      {
        item: 'Метла.',
        scene: 'На полу рассыпались обрывки бумаги.',
        explanation: 'Метлой можно смести бумагу с пола.',
      },
      {
        item: 'Лупа.',
        scene: 'На листочке крошечный муравей.',
        explanation: 'Через лупу муравей кажется крупнее, и его легче рассмотреть.',
      },
    ],
  },
  situations: {
    title: 'Что поможет?',
    hint: 'Открой две карточки. Найди предмет, который пригодится в этой ситуации.',
    pairsPerGame: 6,
    pairs: [
      {
        item: 'Фонарик.',
        scene: 'На лестнице темно. Ступеньки плохо видно.',
        explanation: 'Фонарик осветит ступеньки, и будет видно, куда ставить ногу.',
      },
      {
        item: 'Дождевик с капюшоном.',
        scene: 'На улице начался сильный дождь.',
        explanation: 'Дождевик закроет одежду от капель, а капюшон — голову.',
      },
      {
        item: 'Сумка для покупок.',
        scene: 'Хлеб, яблоко и молоко надо донести домой.',
        explanation: 'В сумку можно сложить покупки и нести их вместе.',
      },
      {
        item: 'Кухонная рукавица.',
        scene: 'В духовке горячий противень с булочками.',
        explanation: 'Взрослый наденет кухонную рукавицу, чтобы вынуть горячий противень.',
      },
      {
        item: 'Клейкая лента.',
        scene: 'Рисунок порвался на две части.',
        explanation: 'Клейкая лента поможет соединить две части рисунка.',
      },
      {
        item: 'Велосипедный насос.',
        scene: 'У велосипеда спустилось переднее колесо.',
        explanation: 'Насосом можно накачать шину воздухом, чтобы колесо снова стало упругим.',
      },
    ],
  },
};

export function memoryHint(theme?: MemoryTheme) {
  return theme ? MEMORY_THEMES[theme].hint : CLASSIC_MEMORY_HINT;
}

export function memoryPhrases(theme?: MemoryTheme) {
  if (!theme) return [];
  const deck = MEMORY_THEMES[theme];
  return [
    deck.hint,
    ...deck.pairs.flatMap(({ item, scene, explanation }) => [item, scene, explanation]),
  ];
}

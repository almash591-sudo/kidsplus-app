// Интерактивные игры (п. 5.6 ТЗ): каждый вид — компонент детского приложения + схема параметров.
// Параметры хранятся в БД (interactives.params) и проверяются этой схемой и при записи, и при выдаче.
import { z } from 'zod';
import { BOOK_CODES } from './books';
import { POEM_CODES } from './poems';
import { SONG_IDS } from './songs';
import { SOUND_LETTERS, soundProblem, syllablesIn, unstressed, wordScheme } from './sounds';

const uuid = z.uuid();
const phrase = z.string().trim().min(1).max(200);

/** Картинки раскраски — нарисованы в коде детского приложения. */
export const COLORING_PICTURES = [
  'sun',
  'fish',
  'house',
  'flower',
  'car',
  'butterfly',
  'rocket',
] as const;
export type ColoringPicture = (typeof COLORING_PICTURES)[number];

/** Картинки «Соедини точки» (этап 42) — контуры нарисованы в коде детского приложения. */
export const DOT_PICTURES = ['star', 'house', 'fish', 'heart', 'boat', 'fir', 'rocket'] as const;
export type DotPicture = (typeof DOT_PICTURES)[number];

/** Фигуры «Танграма-малыша» (этап 42): силуэт из простых деталей. */
export const TANGRAM_FIGURES = [
  'house',
  'tree',
  'rocket',
  'car',
  'boat',
  'snowman',
  'fish',
  'castle',
] as const;
export type TangramFigure = (typeof TANGRAM_FIGURES)[number];

/** Буквы для обводки (этап 56): весь алфавит, большие и маленькие — печатные, как пишут в садике. */
const UPPER = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const LOWER = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
type Chars<S extends string> = S extends `${infer C}${infer R}` ? C | Chars<R> : never;
export type TraceLetter = Chars<typeof UPPER | typeof LOWER>;
export const TRACE_LETTERS = [...UPPER, ...LOWER] as readonly TraceLetter[];
/** Алфавит — 33 большие буквы по порядку. */
export const CAPITAL_LETTERS = [...UPPER] as readonly Chars<typeof UPPER>[];
export const isTraceLetter = (s: string): s is TraceLetter =>
  (TRACE_LETTERS as readonly string[]).includes(s);

/** Фигуры, цифры и буквы для обводки по точкам. */
export const TRACE_SHAPES = [
  'line',
  'wave',
  'zigzag',
  'circle',
  'square',
  'triangle',
  'star',
  'heart',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  ...TRACE_LETTERS,
] as const;
export type TraceShape = (typeof TRACE_SHAPES)[number];
/**
 * Ступени обводки (этап 56), как в прописях: по точкам → по бледной линии → только точка начала
 * и образец рядом.
 */
export const TRACE_GUIDES = ['dots', 'line', 'start'] as const;
export type TraceGuide = (typeof TRACE_GUIDES)[number];

export const BALLOON_COLORS = ['red', 'yellow', 'blue', 'green'] as const;
export type BalloonColor = (typeof BALLOON_COLORS)[number];

/** Фигуры сортера — нарисованы в коде детского приложения. */
export const SORTER_SHAPES = [
  'circle',
  'square',
  'triangle',
  'rectangle',
  'star',
  'heart',
  'hexagon',
  'oval',
  'rhombus',
  'cross',
] as const;
export type SorterShape = (typeof SORTER_SHAPES)[number];

/** Сцены «Фонарика» — фон нарисован в коде. */
export const FLASHLIGHT_SCENES = ['room', 'forest', 'sea', 'space'] as const;
export type FlashlightScene = (typeof FLASHLIGHT_SCENES)[number];

/** Закономерности «Продолжи ряд»: буква — картинка. */
export const PATTERNS = ['AB', 'AAB', 'ABB', 'ABC', 'AABB'] as const;
export type Pattern = (typeof PATTERNS)[number];

export const MOLE_SPEEDS = ['slow', 'normal', 'fast'] as const;
export type MoleSpeed = (typeof MOLE_SPEEDS)[number];

/** Слово «Собери слово»: буквы русского или английского алфавита, 2–10. */
const WORD_RE = /^[А-ЯЁA-Z]{2,10}$/u;
/** Слово по слогам: 2–5 слогов заглавными через дефис. */
export const SYLLABLE_WORD_RE = /^[А-ЯЁ]{1,5}(-[А-ЯЁ]{1,5}){1,4}$/u;

/** Ноты от «до» первой октавы до «до» второй — так их поёт ребёнок (сольфеджио). */
export const NOTE_NAMES = ['до', 'ре', 'ми', 'фа', 'соль', 'ля', 'си', 'до'] as const;
/** Режимы пианино: свободная игра, «найди ноту ми», «какая нота прозвучала». */
export const PIANO_MODES = ['free', 'find', 'ear'] as const;
const musicRounds = z.number().int().min(2).max(12);
const keys = z.number().int().min(3).max(8);

// ─── Буквы (этап 15ж) ───
const letter = z.string().regex(/^[А-ЯЁ]$/u, 'одна заглавная буква');
/** Какими показывать буквы (этап 56): большими, маленькими или вперемешку. */
export const LETTER_CASES = ['upper', 'lower', 'mixed'] as const;
export type LetterCase = (typeof LETTER_CASES)[number];
/** Слово заглавными и эмодзи-картинка к нему (рисует сам телефон — файлы не нужны). */
const picWord = z.object({
  emoji: z.string().min(1).max(16),
  word: z.string().regex(/^[А-ЯЁ]{2,10}$/u, 'слово заглавными, 2–10 букв'),
});
const choices = z.number().int().min(2).max(4);
const letterRounds = z.number().int().min(2).max(12);
const plainWord = z.string().regex(/^[А-ЯЁ]{2,10}$/u, 'слово заглавными, 2–10 букв');
/** Слово «Где звук?»: можно отметить ударную гласную знаком ударения (этап 56) — ЛО́ДКА. */
const soundWord = picWord.extend({
  word: z
    .string()
    .regex(/^[А-ЯЁ]+(?:(?<=[АОУЫЭИЯЁЮЕ])\u0301[А-ЯЁ]*)?$/u, 'слово заглавными, ударение — одно')
    .refine((w) => /^[А-ЯЁ]{2,10}$/u.test(unstressed(w)), 'слово заглавными, 2–10 букв'),
});
/** Эмодзи-картинка из одной или нескольких эмодзи («🍄🍄🍄»). */
const emojis = z.string().min(1).max(24);

// ─── Счёт (этап 49) ───
/** «Соседи числа»: пропуск в середине ряда, число перед и число после. */
export const NEIGHBOR_MODES = ['gap', 'before', 'after'] as const;
export type NeighborMode = (typeof NEIGHBOR_MODES)[number];
/** Задача: условие читает совёнок (числа — словами), на экране a предметов и ещё b (или b уходят). */
const wordProblem = z
  .object({
    text: phrase,
    emoji: z.string().min(1).max(8),
    a: z.number().int().min(1).max(10),
    op: z.enum(['plus', 'minus']),
    b: z.number().int().min(1).max(10),
  })
  .refine((p) => (p.op === 'plus' ? p.a + p.b <= 10 : p.a >= p.b), {
    message: 'ответ от 0 до 10',
  });
export type WordProblem = z.infer<typeof wordProblem>;
/** Ответ задачи. */
export const problemAnswer = (p: Pick<WordProblem, 'a' | 'op' | 'b'>) =>
  p.op === 'plus' ? p.a + p.b : p.a - p.b;

/** Картинки «Найди отличия» (этап 43). */
export const DIFF_SCENES = ['meadow', 'forest', 'sea', 'space'] as const;
export type DiffScene = (typeof DIFF_SCENES)[number];

/** Цвета «Смешай краски» (этап 57): что можно получить из красок в тюбиках. */
export const PAINT_TARGETS = ['orange', 'green', 'purple', 'pink', 'lightblue', 'brown'] as const;
export type PaintTarget = (typeof PAINT_TARGETS)[number];
/** Задания «Весов» (этап 57): какая чаша тяжелее, уравновесь, сложи два груза. */
export const SCALES_TASKS = ['compare', 'balance', 'sum'] as const;
export type ScalesTask = (typeof SCALES_TASKS)[number];
/** Задания «Шестерёнок» (этап 57): собери цепочку, в какую сторону закрутится. */
export const GEARS_TASKS = ['build', 'direction'] as const;
export type GearsTask = (typeof GEARS_TASKS)[number];
/** Как задания «Шестерёнок» называются в кабинете. */
export const GEARS_TASK_LABELS: Record<GearsTask, string> = {
  build: 'Собери цепочку',
  direction: 'В какую сторону',
};
/** Погода в «Одень мишку» (этап 58): дождь, снег, жаркое солнце, осенний ветер. */
export const DRESS_WEATHERS = ['rain', 'snow', 'sun', 'wind'] as const;
export type DressWeather = (typeof DRESS_WEATHERS)[number];
/** Как погода называется в кабинете. */
export const DRESS_WEATHER_LABELS: Record<DressWeather, string> = {
  rain: 'Дождь',
  snow: 'Снег',
  sun: 'Жара',
  wind: 'Ветер',
};
/** Задания «Одень мишку»: одень по погоде, что не так (мишка оделся сам и ошибся). */
export const DRESS_TASKS = ['dress', 'odd'] as const;
export type DressTask = (typeof DRESS_TASKS)[number];
/** Как задания «Одень мишку» называются в кабинете. */
export const DRESS_TASK_LABELS: Record<DressTask, string> = {
  dress: 'Одень по погоде',
  odd: 'Что не так?',
};
/** Фигуры «Сложи фигуру» (этап 58): все — из семи деталей танграма. */
export const FIGURE_SHAPES = ['house', 'fish', 'cat', 'boat'] as const;
export type FigureShape = (typeof FIGURE_SHAPES)[number];
/** Как фигуры называются в кабинете. */
export const FIGURE_SHAPE_LABELS: Record<FigureShape, string> = {
  house: 'Домик',
  fish: 'Рыбка',
  cat: 'Кошка',
  boat: 'Кораблик',
};
/** Задания «Шарика» (этап 59): докатить до лунки, собрать числа или буквы слова по порядку. */
export const MARBLE_TASKS = ['hole', 'count', 'word'] as const;
export type MarbleTask = (typeof MARBLE_TASKS)[number];
/** Как задания «Шарика» называются в кабинете. */
export const MARBLE_TASK_LABELS: Record<MarbleTask, string> = {
  hole: 'Докати до лунки',
  count: 'Собери числа по порядку',
  word: 'Собери слово',
};
/** Задания «Пузырей» (этап 59): лопать все, только одного цвета, только с нужной цифрой. */
export const BUBBLES_TASKS = ['all', 'color', 'digit'] as const;
export type BubblesTask = (typeof BUBBLES_TASKS)[number];
/** Как задания «Пузырей» называются в кабинете. */
export const BUBBLES_TASK_LABELS: Record<BubblesTask, string> = {
  all: 'Лопай все',
  color: 'Только нужного цвета',
  digit: 'Только с нужной цифрой',
};
/** Задания «Пряток» (этап 59): найти всех, найти названного, сказать, кто где. */
export const SEEK_TASKS = ['all', 'who', 'where'] as const;
export type SeekTask = (typeof SEEK_TASKS)[number];
/** Как задания «Пряток» называются в кабинете. */
export const SEEK_TASK_LABELS: Record<SeekTask, string> = {
  all: 'Найди всех зверят',
  who: 'Найди названного',
  where: 'Кто наверху, внизу, справа',
};
/** Задания «Робота» (этап 58): составить программу до батарейки, найти ошибку в готовой. */
export const BOT_TASKS = ['go', 'fix'] as const;
export type BotTask = (typeof BOT_TASKS)[number];
/** Как задания «Робота» называются в кабинете. */
export const BOT_TASK_LABELS: Record<BotTask, string> = {
  go: 'Составь программу',
  fix: 'Найди ошибку в программе',
};
/** Задания «Часов с кукушкой» (этап 58): который час, покажи время стрелками, режим дня. */
export const CUCKOO_TASKS = ['read', 'set', 'day'] as const;
export type CuckooTask = (typeof CUCKOO_TASKS)[number];
/** Как задания «Часов с кукушкой» называются в кабинете. */
export const CUCKOO_TASK_LABELS: Record<CuckooTask, string> = {
  read: 'Который час?',
  set: 'Покажи время стрелками',
  day: 'Режим дня',
};
/** Как задания «Весов» называются в кабинете. */
export const SCALES_TASK_LABELS: Record<ScalesTask, string> = {
  compare: 'Какая тяжелее',
  balance: 'Уравновесь',
  sum: 'Сложи два груза',
};
/** Краски в тюбиках. */
export const PAINT_TUBES = ['red', 'yellow', 'blue', 'white'] as const;
export type PaintTube = (typeof PAINT_TUBES)[number];
/** Из чего получается цвет — поровну каждой краски. */
export const PAINT_RECIPES: Record<PaintTarget, readonly PaintTube[]> = {
  orange: ['red', 'yellow'],
  green: ['yellow', 'blue'],
  purple: ['red', 'blue'],
  pink: ['red', 'white'],
  lightblue: ['blue', 'white'],
  brown: ['red', 'yellow', 'blue'],
};

const worldTopic = z.enum([
  'money',
  'taxes',
  'learning',
  'technology',
  'earth',
  'city',
  'banking',
  'production',
  'energy',
  'networks',
  'maps',
  'weather',
  'materials',
  'history',
  'news',
  'riddles',
  'order',
]);
export const WORLD_TOPIC_ICONS: Record<z.infer<typeof worldTopic>, GameKind> = {
  money: 'shop',
  taxes: 'scales',
  learning: 'book',
  technology: 'gears',
  earth: 'rocket',
  city: 'train',
  banking: 'scales',
  production: 'builder',
  energy: 'flashlight',
  networks: 'bot',
  maps: 'maze',
  weather: 'dress',
  materials: 'shapes',
  history: 'book',
  news: 'book',
  riddles: 'riddle',
  order: 'puzzle',
};

const worldText = z.string().trim().min(1).max(280);
const worldOptions = (min: number, max: number) =>
  z
    .array(z.string().trim().min(1).max(90))
    .min(min)
    .max(max)
    .refine(
      (items) => new Set(items.map((item) => item.toLowerCase())).size === items.length,
      'варианты должны различаться',
    );

export const worldGame = z.object({
  kind: z.literal('world'),
  topic: worldTopic,
  heading: z.string().trim().min(1).max(80),
  activity: z.enum(['budget', 'water', 'detective', 'drops', 'shadows']).optional(),
  notes: z.array(z.object({ title: z.string().trim().min(1).max(50), text: worldText })).max(4),
  rounds: z
    .array(
      z.discriminatedUnion('mode', [
        z.object({
          mode: z.literal('choose'),
          prompt: worldText,
          options: worldOptions(2, 4),
          explanation: worldText,
          hint: worldText.optional(),
        }),
        z.object({
          mode: z.literal('order'),
          prompt: worldText,
          steps: worldOptions(3, 6),
          explanation: worldText,
          hint: worldText.optional(),
        }),
      ]),
    )
    .min(1)
    .max(12),
});

export const gameSpec = z.discriminatedUnion('kind', [
  worldGame,
  /** Рисовалка: кисть, цвета, наклейки. */
  z.object({
    kind: z.literal('drawing'),
    stickerIds: z.array(uuid).max(12).default([]),
  }),
  /** Раскраска: касание области заливает её выбранным цветом. tasks — «Раскрась крышу красным». */
  z.object({
    kind: z.literal('coloring'),
    picture: z.enum(COLORING_PICTURES),
    tasks: z.boolean().default(false),
  }),
  /** Разложи предметы: перетащить каждый в свою корзину. */
  z
    .object({
      kind: z.literal('sorting'),
      prompt: phrase,
      bins: z
        .array(z.object({ imageId: uuid, name: phrase }))
        .min(1)
        .max(3),
      items: z
        .array(z.object({ imageId: uuid, bin: z.number().int().min(0) }))
        .min(2)
        .max(12),
    })
    .refine((g) => g.items.every((i) => i.bin < g.bins.length), {
      message: 'предмет ссылается на несуществующую корзину',
    }),
  /** Найди пару: карточки рубашкой вверх. */
  z.object({
    kind: z.literal('memory'),
    imageIds: z.array(uuid).min(2).max(10),
    theme: z.enum(['tools', 'situations']).optional(),
  }),
  /** Пазл: картинка режется на cols × rows частей. */
  z.object({
    kind: z.literal('puzzle'),
    imageIds: z.array(uuid).min(1).max(5),
    cols: z.number().int().min(1).max(6),
    rows: z.number().int().min(1).max(6),
    preview: z.boolean().optional(),
  }),
  /** Обведи пальцем по точкам; guides — ступени, каждую фигуру обводим на каждой по очереди. */
  z
    .object({
      kind: z.literal('tracing'),
      shapes: z.array(z.enum(TRACE_SHAPES)).min(1).max(12),
      /** Нет — по точкам, как до этапа 56. */
      guides: z
        .array(z.enum(TRACE_GUIDES))
        .min(1)
        .max(3)
        .refine((g) => new Set(g).size === g.length, 'ступени не повторяются')
        .optional(),
    })
    .refine((g) => g.shapes.length * (g.guides?.length ?? 1) <= 12, {
      message: 'не больше 12 обводок за игру',
      path: ['guides'],
    }),
  /** Лопни шарики; target — лопать только шарики этого цвета, letters — только с буквой find. */
  z
    .object({
      kind: z.literal('balloons'),
      count: z.number().int().min(3).max(20),
      target: z.enum(BALLOON_COLORS).nullable().default(null),
      /** Буквы на шариках (этап 56); lower — и маленькие тоже. */
      letters: z
        .object({
          find: letter,
          others: z.array(letter).min(1).max(5),
          lower: z.boolean(),
        })
        .refine((l) => !l.others.includes(l.find), 'буква для поиска — не среди других')
        .optional(),
    })
    .refine((g) => !(g.letters && g.target), 'шарики — или по цвету, или по букве'),
  /** Посчитай предметы и нажми цифру. */
  z.object({
    kind: z.literal('counting'),
    max: z.number().int().min(2).max(10),
    rounds: z.number().int().min(1).max(10),
    imageIds: z.array(uuid).min(1).max(10),
  }),
  /** Лабиринт: провести героя пальцем к цели; лабиринт size × size, каждый раунд новый. */
  z.object({
    kind: z.literal('maze'),
    heroId: uuid,
    goalId: uuid,
    size: z.number().int().min(3).max(11),
    rounds: z.number().int().min(1).max(5),
  }),
  /** Найди тень: перетащить картинку на её силуэт; perRound силуэтов за раз. */
  z.object({
    kind: z.literal('shadows'),
    imageIds: z.array(uuid).min(2).max(12),
    perRound: z.number().int().min(2).max(4),
  }),
  /** Фонарик: в темноте водить лучом и найти спрятанные предметы; name звучит при находке. */
  z.object({
    kind: z.literal('flashlight'),
    scene: z.enum(FLASHLIGHT_SCENES),
    items: z
      .array(z.object({ imageId: uuid, name: phrase.nullable().default(null) }))
      .min(1)
      .max(8),
  }),
  /** Кроты: зверьки выглядывают из норок; target — ловить только этого (номер картинки). */
  z
    .object({
      kind: z.literal('moles'),
      imageIds: z.array(uuid).min(1).max(4),
      target: z.number().int().min(0).nullable().default(null),
      /** Задание вслух, например «Лови только зайчиков!». */
      prompt: phrase.nullable().default(null),
      count: z.number().int().min(3).max(20),
      speed: z.enum(MOLE_SPEEDS).default('normal'),
    })
    .refine((g) => g.target === null || g.target < g.imageIds.length, {
      message: 'цель ссылается на несуществующую картинку',
    }),
  /** Повтори мелодию: колокольчики играют, ребёнок повторяет; мелодия растёт от start до goal. */
  z
    .object({
      kind: z.literal('melody'),
      bells: z.number().int().min(3).max(5),
      start: z.number().int().min(1).max(4),
      goal: z.number().int().min(2).max(8),
    })
    .refine((g) => g.goal >= g.start, { message: 'длина мелодии меньше начальной' }),
  /** Сортер: перетащить фигуры в отверстия; rotate — фигуры повёрнуты, касание поворачивает. */
  z.object({
    kind: z.literal('shapes'),
    shapes: z.array(z.enum(SORTER_SHAPES)).min(2).max(8),
    rotate: z.boolean().default(false),
  }),
  /** Что лишнее: в каждом раунде 3–4 картинки, одна лишняя; explain звучит после ответа. */
  z.object({
    kind: z.literal('odd'),
    rounds: z
      .array(
        z
          .object({
            imageIds: z.array(uuid).min(3).max(4),
            odd: z.number().int().min(0),
            explain: phrase.nullable().default(null),
          })
          .refine((r) => r.odd < r.imageIds.length, { message: 'лишняя — вне списка' }),
      )
      .min(1)
      .max(10),
  }),
  /** Продолжи ряд: ряд по закономерности, ребёнок выбирает, что дальше. */
  z
    .object({
      kind: z.literal('pattern'),
      imageIds: z.array(uuid).min(2).max(6),
      patterns: z.array(z.enum(PATTERNS)).min(1).max(PATTERNS.length),
      rounds: z.number().int().min(1).max(10),
    })
    .refine((g) => g.imageIds.length >= 3 || !g.patterns.includes('ABC'), {
      message: 'для ряда ABC нужно 3 картинки',
    }),
  /** Где больше / меньше: две группы предметов или два числа. */
  z
    .object({
      kind: z.literal('compare'),
      mode: z.enum(['objects', 'numbers']),
      ask: z.enum(['more', 'less', 'mixed']),
      max: z.number().int().min(2).max(10),
      rounds: z.number().int().min(1).max(10),
      imageIds: z.array(uuid).max(10).default([]),
    })
    .refine((g) => g.mode === 'numbers' || g.imageIds.length > 0, {
      message: 'выберите, что сравнивать',
    }),
  /** Сложи и вычти: предметы прилетают и улетают, ребёнок выбирает ответ. */
  z.object({
    kind: z.literal('arithmetic'),
    ops: z
      .array(z.enum(['plus', 'minus']))
      .min(1)
      .max(2),
    max: z.number().int().min(2).max(20),
    rounds: z.number().int().min(1).max(10),
    imageIds: z.array(uuid).min(1).max(10),
    mental: z.boolean().optional(),
  }),
  /** По размеру: одна картинка в count размерах — расставить от маленького к большому. */
  z.object({
    kind: z.literal('size'),
    imageIds: z.array(uuid).min(1).max(5),
    count: z.number().int().min(3).max(5),
  }),
  /** По порядку: картинки разложить в правильном порядке (жизненный цикл, времена года). */
  z.object({
    kind: z.literal('sequence'),
    rounds: z
      .array(z.object({ prompt: phrase, imageIds: z.array(uuid).min(2).max(6) }))
      .min(1)
      .max(8),
  }),
  /** Собери слово: буквы перетащить в слово под картинкой; extra — лишние буквы. */
  z.object({
    kind: z.literal('word'),
    lang: z.enum(['ru', 'en']),
    words: z
      .array(
        z.object({
          imageId: uuid,
          word: z.string().trim().toUpperCase().regex(WORD_RE, 'только буквы, 2–10'),
        }),
      )
      .min(1)
      .max(10),
    extra: z.number().int().min(0).max(3).default(0),
  }),
  // ─── Музыка (этап 14б): звуки синтезирует телефон, картинки не нужны ───
  /** Высоко — низко: звучит нота, ребёнок выбирает птичку (высоко) или мишку (низко). gap — полутонов между ними. */
  z.object({
    kind: z.literal('pitch'),
    gap: z.number().int().min(12).max(36),
    rounds: musicRounds,
  }),
  /** Громко — тихо: слон или мышка. */
  z.object({ kind: z.literal('loudness'), rounds: musicRounds }),
  /** Быстро — медленно: зайчик или черепаха. */
  z.object({ kind: z.literal('tempo'), rounds: musicRounds }),
  /** Долго — коротко: паровоз «ту-у-у» или цыплёнок «пик». */
  z.object({ kind: z.literal('duration'), rounds: musicRounds }),
  /** Вверх или вниз: мелодия из notes нот идёт по лесенке вверх или вниз. */
  z.object({
    kind: z.literal('direction'),
    notes: z.number().int().min(3).max(5),
    rounds: musicRounds,
  }),
  /** Сколько звуков: барабан ударил несколько раз — выбрать число (до max). */
  z.object({ kind: z.literal('beats'), max: z.number().int().min(2).max(6), rounds: musicRounds }),
  /** Повтори ритм на барабане; timing — проверять и длительности («та» и «ти-ти»), а не только число. */
  z.object({
    kind: z.literal('rhythm'),
    beats: z.number().int().min(2).max(6),
    timing: z.boolean().default(false),
    rounds: musicRounds,
  }),
  /** Пианино с цветными клавишами до-ре-ми (keys клавиш от «до»). */
  z.object({
    kind: z.literal('piano'),
    mode: z.enum(PIANO_MODES),
    keys,
    rounds: musicRounds,
  }),
  /** Нотный стан: где живёт нота — выбрать её название. */
  z.object({ kind: z.literal('staff'), keys, rounds: musicRounds }),
  /** Сыграй песенку: светится нужная клавиша — ребёнок играет знакомую мелодию (по песенке на раунд). */
  z.object({ kind: z.literal('song'), songs: z.array(z.enum(SONG_IDS)).min(1).max(4) }),
  /** «Замри!»: под музыку танцуем, музыка стихла — замираем. */
  z.object({ kind: z.literal('freeze'), rounds: z.number().int().min(2).max(8) }),
  /** Звериный оркестр: у каждого зверька свой инструмент; дирижёр зовёт сыграть того, кто светится. */
  z.object({
    kind: z.literal('orchestra'),
    players: z.number().int().min(3).max(6),
    rounds: z.number().int().min(2).max(8),
  }),
  // ─── Буквы ───
  /** Найди букву: звучит буква — ребёнок выбирает её среди choices. */
  z
    .object({
      kind: z.literal('letter'),
      letters: z.array(letter).min(2).max(33),
      choices,
      rounds: letterRounds,
      /** Нет — большими, как до этапа 56. */
      letterCase: z.enum(LETTER_CASES).optional(),
      /** Какие буквы спрашивать (этап 56, «Буквы из садика»), остальные — только на кнопках; нет — все. */
      ask: z.array(letter).min(1).max(33).optional(),
    })
    .refine((g) => !g.ask || g.ask.every((l) => g.letters.includes(l)), {
      message: 'спрашивать можно только буквы из списка',
      path: ['ask'],
    }),
  /** Найди слог: звучит слог («ма») — выбрать написанный. */
  z.object({
    kind: z.literal('syllable'),
    syllables: z
      .array(z.string().regex(/^[А-ЯЁ]{2,3}$/u))
      .min(2)
      .max(60),
    choices,
    rounds: letterRounds,
  }),
  /** С какой буквы начинается слово: картинка и слово голосом — выбрать первую букву. */
  z.object({
    kind: z.literal('firstLetter'),
    words: z.array(picWord).min(2).max(30),
    choices,
    rounds: letterRounds,
  }),
  /** Прочитай слово: написано слово — найти его картинку. */
  z.object({
    kind: z.literal('readWord'),
    words: z.array(picWord).min(2).max(30),
    choices,
    rounds: letterRounds,
  }),
  // ─── Буквы: звуки и чтение (этап 49) ───
  /** Сколько слогов: картинка и слово голосом — выбрать, сколько раз хлопнуть (1–4). */
  z.object({
    kind: z.literal('syllableCount'),
    words: z
      .array(
        picWord.refine((w) => syllablesIn(w.word) >= 1 && syllablesIn(w.word) <= 4, {
          message: 'в слове 1–4 слога',
        }),
      )
      .min(2)
      .max(30),
    choices,
    rounds: letterRounds,
  }),
  /** Где звук: в начале, в середине или в конце слова; слова — где буква и звук совпадают. */
  z
    .object({
      kind: z.literal('soundPlace'),
      sound: z.enum(SOUND_LETTERS),
      words: z.array(soundWord).min(2).max(30),
      rounds: letterRounds,
    })
    .superRefine((g, ctx) =>
      g.words.forEach((w, i) => {
        const problem = soundProblem(w.word, g.sound);
        if (problem)
          ctx.addIssue({ code: 'custom', path: ['words', i], message: `${w.word}: ${problem}` });
      }),
    ),
  /** Звуковая схема: картинка и слово голосом — выбрать схему из красных и синих фишек. */
  z.object({
    kind: z.literal('wordScheme'),
    words: z
      .array(
        picWord.refine((w) => (wordScheme(w.word)?.length ?? 9) <= 6, {
          message: 'до 6 букв, без мягких звуков и букв Е, Ё, Ю, Я, Й, Ь, Ч, Щ',
        }),
      )
      .min(2)
      .max(30),
    choices,
    rounds: letterRounds,
  }),
  /** Какое слово: картинка — выбрать её слово среди похожих (СОК, СОН, СОМ). */
  z.object({
    kind: z.literal('pickWord'),
    items: z
      .array(
        z
          .object({
            emoji: z.string().min(1).max(16),
            word: plainWord,
            similar: z.array(plainWord).min(1).max(3),
          })
          .refine((i) => !i.similar.includes(i.word), { message: 'похожее слово — само слово' }),
      )
      .min(2)
      .max(40),
    choices,
    rounds: letterRounds,
  }),
  /** Прочитай фразу: «ДВА ГРИБА» — выбрать картинку среди похожих (🍄🍄 или 🍄🍄🍄). */
  z.object({
    kind: z.literal('readPhrase'),
    items: z
      .array(
        z
          .object({
            text: z
              .string()
              .max(32)
              .regex(/^[А-ЯЁ]{1,10}( [А-ЯЁ]{1,10}){1,3}$/u, 'фраза заглавными, 2–4 слова'),
            emoji: emojis,
            similar: z.array(emojis).min(1).max(3),
          })
          .refine((i) => !i.similar.includes(i.emoji), { message: 'похожая картинка — сам ответ' }),
      )
      .min(2)
      .max(40),
    choices,
    rounds: letterRounds,
  }),
  // ─── Счёт: подготовка к школе (этап 49) ───
  /** Домик числа: на крыше число, в одном окошке его часть — найти другую (состав числа). */
  z.object({
    kind: z.literal('numberHouse'),
    numbers: z.array(z.number().int().min(2).max(10)).min(1).max(9),
    /** В окошках точки, как на кубике, — можно посчитать. */
    dots: z.boolean().default(true),
    choices,
    rounds: letterRounds,
  }),
  /** Соседи числа: пропуск в ряду (12 ▢ 14), число перед и после — в пределах from…to. */
  z
    .object({
      kind: z.literal('numberNeighbors'),
      from: z.number().int().min(1).max(18),
      to: z.number().int().min(2).max(20),
      modes: z
        .array(z.enum(NEIGHBOR_MODES))
        .min(1)
        .max(3)
        .refine((m) => new Set(m).size === m.length, { message: 'режимы не повторяются' }),
      choices,
      rounds: letterRounds,
    })
    .refine((g) => g.to - g.from >= 2, { message: 'нужно хотя бы три числа подряд' }),
  /** Больше, меньше, равно: между двумя числами до max поставить знак. */
  z.object({
    kind: z.literal('compareSign'),
    max: z.number().int().min(3).max(20),
    /** Бывают одинаковые числа — нужен знак «=». */
    equal: z.boolean().default(true),
    /** Под числами точки (только до 10) — можно посчитать. */
    dots: z.boolean().default(false),
    rounds: letterRounds,
  }),
  /** Задачи: совёнок читает условие, на экране — предметы; ответ от 0 до 10. */
  z.object({
    kind: z.literal('wordProblem'),
    problems: z.array(wordProblem).min(1).max(20),
    /** Показывать предметы; без них — только запись «3 + 2 = ?». */
    scene: z.boolean().default(true),
    choices,
    rounds: letterRounds,
  }),
  // ─── Счёт и логика (этап 34) ───
  /** Который час: звучит время — найти часы со стрелками; half — и «половина пятого». */
  z.object({
    kind: z.literal('clock'),
    half: z.boolean().default(false),
    choices: z.number().int().min(2).max(4).default(3),
    rounds: z.number().int().min(2).max(10),
  }),
  /** Магазин: купить товар — положить монетки на нужную сумму (до max); coins — какие монеты есть. */
  z.object({
    kind: z.literal('shop'),
    imageIds: z.array(uuid).min(1).max(10),
    max: z.number().int().min(2).max(20),
    coins: z
      .array(z.union([z.literal(1), z.literal(2), z.literal(5), z.literal(10)]))
      .min(1)
      .max(4)
      .default([1]),
    rounds: z.number().int().min(2).max(8),
  }),
  /** Совёнок-робот: стрелками составить путь по клеткам size × size до цели; rocks — с камнями. */
  z.object({
    kind: z.literal('robot'),
    size: z.number().int().min(3).max(6),
    steps: z.number().int().min(2).max(8),
    rocks: z.boolean().default(false),
    rounds: z.number().int().min(1).max(6),
  }),
  // ─── Посложнее, с управлением (этап 36) ───
  /**
   * Космос по порядку: ракета облетает планеты по порядку — цифры (через step) или буквы
   * (SPACE_LETTERS); reverse — с конца.
   */
  z.object({
    kind: z.literal('space'),
    order: z.enum(['numbers', 'letters']).default('numbers'),
    count: z.number().int().min(3).max(10),
    step: z.union([z.literal(1), z.literal(2)]).default(1),
    reverse: z.boolean().default(false),
    rounds: z.number().int().min(1).max(5),
  }),
  /**
   * Рыбалка: крючок ведут пальцем и отпускают у нужной рыбки — с цифрой (до max), с буквой
   * (первые max из FISHING_LETTERS) или с ответом примера (сумма до max).
   */
  z.object({
    kind: z.literal('fishing'),
    mode: z.enum(['numbers', 'letters', 'sums']).default('numbers'),
    max: z.number().int().min(3).max(10),
    fish: z.number().int().min(3).max(6),
    speed: z.enum(['slow', 'normal', 'fast']).default('slow'),
    rounds: z.number().int().min(2).max(10),
  }),
  /**
   * Совёнок летит: держи палец — совёнок поднимается, отпустил — плавно снижается. Собрать
   * stars звёздочек (их считают вслух), тучки облетать; проиграть нельзя.
   */
  z.object({
    kind: z.literal('flight'),
    stars: z.number().int().min(5).max(20),
    clouds: z.enum(['none', 'few', 'many']).default('few'),
    speed: z.enum(['slow', 'normal', 'fast']).default('slow'),
  }),
  /**
   * Строитель: построить башню из height деталей как на образце; детали — первые blocks из
   * BUILDER_BLOCKS; hide — образец прячется, башню строят по памяти (подсмотреть можно).
   */
  z.object({
    kind: z.literal('builder'),
    height: z.number().int().min(2).max(6),
    blocks: z.number().int().min(3).max(5),
    hide: z.boolean().default(false),
    rounds: z.number().int().min(1).max(5),
  }),
  // ─── Чтение и логика (этап 41) ───
  /**
   * Собери слово из слогов: картинка и слово «МА-ШИ-НА» — слоги поставить по порядку; extra —
   * лишние слоги.
   */
  z.object({
    kind: z.literal('syllableWord'),
    words: z
      .array(
        z.object({
          imageId: uuid,
          word: z
            .string()
            .trim()
            .toUpperCase()
            .regex(SYLLABLE_WORD_RE, 'слоги через дефис: МА-ШИ-НА'),
        }),
      )
      .min(1)
      .max(10),
    extra: z.number().int().min(0).max(2).default(0),
  }),
  /**
   * Загадки: совёнок читает загадку — выбрать отгадку среди choices картинок (остальные —
   * отгадки других загадок); после ответа — «Это ёжик!».
   */
  z.object({
    kind: z.literal('riddle'),
    riddles: z
      .array(
        z.object({
          text: z.string().trim().min(1).max(300),
          /** Отгадка именительным падежом: «ёжик». */
          name: z.string().trim().min(1).max(60),
          imageId: uuid,
        }),
      )
      .min(2)
      .max(12),
    choices: z.number().int().min(2).max(4).default(3),
    rounds: z.number().int().min(1).max(12),
  }),
  /**
   * Судоку-малыш: поле size × size из картинок, в каждой строке и столбце каждая — по разу;
   * blanks пустых клеток заполнить (решение всегда одно).
   */
  z
    .object({
      kind: z.literal('sudoku'),
      imageIds: z.array(uuid).min(3).max(4),
      size: z.union([z.literal(3), z.literal(4)]).default(3),
      blanks: z.number().int().min(1).max(12),
      rounds: z.number().int().min(1).max(5),
    })
    .refine((g) => g.size <= new Set(g.imageIds).size, {
      message: 'картинок должно быть не меньше, чем клеток в строке',
    }),
  /**
   * Соедини точки: нажимать на точки 1, 2, 3… — получается картинка. hint — следующая точка
   * мигает.
   */
  z.object({
    kind: z.literal('dots'),
    pictures: z.array(z.enum(DOT_PICTURES)).min(1).max(10),
    hint: z.boolean().default(true),
  }),
  /**
   * Танграм-малыш: перетащить детали в силуэт фигуры. outline — внутри силуэта видны контуры
   * каждой детали (проще); без них — только общий силуэт.
   */
  z.object({
    kind: z.literal('tangram'),
    figures: z.array(z.enum(TANGRAM_FIGURES)).min(1).max(10),
    outline: z.boolean().default(true),
  }),
  /**
   * Раскраска по цифрам: у каждой области — цифра, у краски — та же цифра. hint — области
   * чуть подкрашены своим цветом.
   */
  z.object({
    kind: z.literal('colorNumbers'),
    pictures: z.array(z.enum(COLORING_PICTURES)).min(1).max(10),
    hint: z.boolean().default(true),
  }),
  // ─── Зрелищные игры (этап 43) ───
  /**
   * Подводное плавание: ребёнок ведёт пальцем батискаф с совёнком и ловит рыбок по заданию —
   * colors «поймай три жёлтые рыбки», numbers «рыбку с цифрой пять», mixed — по очереди. Рыбки с
   * цифрами — от 1 до max; медузы (jellies) только отталкивают; speed — как быстро плывёт море.
   */
  z.object({
    kind: z.literal('dive'),
    task: z.enum(['colors', 'numbers', 'mixed']).default('colors'),
    max: z.number().int().min(3).max(10),
    jellies: z.enum(['none', 'few', 'many']).default('few'),
    speed: z.enum(['slow', 'normal', 'fast']).default('slow'),
    rounds: z.number().int().min(2).max(8),
  }),
  /**
   * Ракета: собери и лети. Сначала собрать ракету из parts деталей по цветному чертежу (memory —
   * чертёж прячется, собирать по памяти), потом rounds полётов: ракета ведётся пальцем к планете
   * с ответом — цифрой (numbers), суммой (sums, ответ до max) или буквой (letters — первые max из
   * FISHING_LETTERS). Камни-астероиды (asteroids) только отталкивают.
   */
  z.object({
    kind: z.literal('rocket'),
    parts: z.number().int().min(3).max(5),
    memory: z.boolean().default(false),
    quiz: z.enum(['numbers', 'sums', 'letters']).default('numbers'),
    max: z.number().int().min(3).max(10),
    asteroids: z.enum(['none', 'few', 'many']).default('few'),
    rounds: z.number().int().min(1).max(5),
  }),
  /**
   * Гонки (этап 43): машинка с совёнком едет по дороге (псевдо-3D), ребёнок ведёт её пальцем и
   * проезжает в ворота с ответом — цвет (colors), цифра (numbers, до max) или буква (letters —
   * первые max из FISHING_LETTERS); gates — ворот за гонку. Верные ворота — рывок вперёд и
   * обгон соперника (rivals), не те — машинка притормаживает. Конусы (cones) только мешают.
   */
  z.object({
    kind: z.literal('race'),
    quiz: z.enum(['colors', 'numbers', 'letters']).default('colors'),
    max: z.number().int().min(3).max(10),
    gates: z.number().int().min(3).max(10),
    rivals: z.boolean().default(true),
    cones: z.enum(['none', 'few', 'many']).default('few'),
    speed: z.enum(['slow', 'normal', 'fast']).default('slow'),
  }),
  /**
   * Найди отличия (этап 43): две почти одинаковые живые картинки (полянка, лес, море, космос) —
   * ребёнок нажимает, где по-другому: чего-то нет, другой цвет, другая картинка, смотрит в другую
   * сторону, больше. count — отличий на картинке, rounds — картинок за игру; hint — если долго
   * не находит, лупа подсказывает, где искать.
   */
  z.object({
    kind: z.literal('differences'),
    scenes: z
      .array(z.enum(DIFF_SCENES))
      .min(1)
      .max(DIFF_SCENES.length)
      .default([...DIFF_SCENES]),
    count: z.number().int().min(2).max(7),
    rounds: z.number().int().min(1).max(4),
    hint: z.boolean().default(true),
  }),
  /**
   * Смешай краски (этап 57): ребёнок капает из тюбиков в баночку и получает цвет предмета —
   * оранжевую тыкву, зелёную лягушку. colors — какие цвета получать; tubes — какие тюбики на
   * столе: только нужные (needed), красный, жёлтый, синий (primary, белый — если нужен) или все
   * четыре (all). guess — сначала угадать, что получится. rounds — предметов за игру.
   */
  z.object({
    kind: z.literal('paints'),
    colors: z
      .array(z.enum(PAINT_TARGETS))
      .min(1)
      .max(PAINT_TARGETS.length)
      .default(['orange', 'green', 'purple']),
    tubes: z.enum(['needed', 'primary', 'all']).default('needed'),
    guess: z.boolean().default(false),
    rounds: z.number().int().min(2).max(8),
  }),
  /**
   * Поезд (этап 57): поезд выезжает из туннеля и едет по полям к станции. На платформе ждут
   * зверята с билетами — ребёнок сажает каждого в вагон с тем же номером (tickets); или вагон
   * потерялся, и его надо найти среди трёх на запасном пути (missing); mixed — по очереди. look —
   * как показан номер: точки на билете и на вагоне (dots), цифры там и там (digits), на билете
   * точки, на вагоне цифра (count). max — самый большой номер, wagons — вагонов, rounds — станций.
   */
  z.object({
    kind: z.literal('train'),
    task: z.enum(['tickets', 'missing', 'mixed']).default('tickets'),
    look: z.enum(['dots', 'digits', 'count']).default('dots'),
    max: z.number().int().min(2).max(10).default(3),
    wagons: z.number().int().min(2).max(5).default(3),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Весы (этап 57): старинные весы на прилавке, чаши качаются на цепочках. Какая чаша тяжелее
   * (compare): весы стоят на подставках, ребёнок нажимает на тяжёлую чашу — подставки уходят,
   * весы качаются. Уравновесь (balance): слева груз, ребёнок кладёт на правую чашу кубики или
   * гирьки, пока стрелка не встанет посередине. Сложи (sum): слева два груза, справа — одна гиря
   * из трёх, сколько это вместе. tasks — какие задания (по очереди). look — как показан вес:
   * кубики (cubes), гири с точками (dots) или с цифрами (digits). max — самый большой вес.
   */
  z.object({
    kind: z.literal('scales'),
    tasks: z.array(z.enum(SCALES_TASKS)).min(1).max(SCALES_TASKS.length).default(['compare']),
    look: z.enum(['cubes', 'dots', 'digits']).default('cubes'),
    max: z.number().int().min(3).max(10).default(5),
    rounds: z.number().int().min(2).max(8),
  }),
  /**
   * Шестерёнки (этап 57): в мастерской игрушек ручка крутит цепочку шестерёнок, а последняя —
   * мельницу, колесо обозрения или вертушку. Собери цепочку (build): на пустые гвоздики ставятся
   * шестерёнки из коробки, пока зубчики не сцепятся от ручки до машины, — и ребёнок крутит ручку.
   * В какую сторону (direction): цепочка собрана, ручка показывает, куда крутится, — куда
   * повернётся машина? tasks — какие задания (по очереди). gaps — сколько шестерёнок поставить
   * (в «какую сторону» — сколько их между ручкой и машиной). sizes — шестерёнки разного размера:
   * подобрать подходящую.
   */
  z.object({
    kind: z.literal('gears'),
    tasks: z.array(z.enum(GEARS_TASKS)).min(1).max(GEARS_TASKS.length).default(['build']),
    gaps: z.number().int().min(1).max(4).default(2),
    sizes: z.boolean().default(false),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Одень мишку (этап 58): за окном погода — дождь, снег, жара или ветер, мишка собирается гулять.
   * Одень по погоде (dress): из шкафа на мишку — подходящие вещи (неподходящая не надевается,
   * мишка мотает головой: «В шубе жарко!»). Что не так (odd): мишка оделся сам, одна вещь
   * не по погоде — снять её и надеть подходящую. weathers — какая бывает погода (по очереди).
   * items — сколько вещей надеть: 1 — одну главную (зонтик от дождя), 4 — всё, что нужно.
   * tasks — какие задания (по очереди).
   */
  z.object({
    kind: z.literal('dress'),
    weathers: z
      .array(z.enum(DRESS_WEATHERS))
      .min(1)
      .max(DRESS_WEATHERS.length)
      .default([...DRESS_WEATHERS]),
    items: z.number().int().min(1).max(4).default(1),
    tasks: z.array(z.enum(DRESS_TASKS)).min(1).max(DRESS_TASKS.length).default(['dress']),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Сложи фигуру (этап 58): настоящий танграм из семи деталей — по тёмному силуэту собрать домик,
   * рыбку, кошку или кораблик. Деталь тянут пальцем, на своём месте она защёлкивается; собранная
   * фигура оживает (рыбка уплывает). figures — какие фигуры (по очереди). pieces — сколько деталей
   * собрать, остальные уже стоят. outlines — у каждого места свой контур (без них — только
   * силуэт). turn — детали лежат повёрнутыми, повернуть — нажать на деталь.
   */
  z.object({
    kind: z.literal('figure'),
    figures: z
      .array(z.enum(FIGURE_SHAPES))
      .min(1)
      .max(FIGURE_SHAPES.length)
      .default([...FIGURE_SHAPES]),
    pieces: z.number().int().min(2).max(7).default(2),
    outlines: z.boolean().default(true),
    turn: z.boolean().default(false),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Робот и батарейка (этап 58): робот на клетчатом коврике должен доехать до батарейки. Ребёнок
   * выкладывает стрелки-команды в ленту и жмёт «Пуск»; робот едет по шагам, упёрся — спотыкается и
   * возвращается. steps — сколько шагов до батарейки, turns — сколько поворотов в пути, blocks —
   * на коврике коробки и игрушки, их объезжать. tasks: go — составить программу самому, fix —
   * робот уже составил программу с одной ошибкой: найти неправильную стрелку и заменить.
   */
  z.object({
    kind: z.literal('bot'),
    tasks: z.array(z.enum(BOT_TASKS)).min(1).max(BOT_TASKS.length).default(['go']),
    steps: z.number().int().min(1).max(8).default(2),
    turns: z.number().int().min(0).max(3).default(0),
    blocks: z.boolean().default(false),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Катись, шарик (этап 59): ребёнок наклоняет телефон, и шарик катится по деревянной дощечке.
   * Гироскоп, а если датчика нет или он не отвечает — пальцем. tasks: hole — докатить до лунки с
   * флажком, count — собрать числа по порядку, word — буквы слова по порядку. walls — сколько
   * перегородок на дощечке, pits — ямки: шарик падает и возвращается на старт.
   */
  z.object({
    kind: z.literal('marble'),
    tasks: z.array(z.enum(MARBLE_TASKS)).min(1).max(MARBLE_TASKS.length).default(['hole']),
    walls: z.number().int().min(0).max(4).default(0),
    pits: z.boolean().default(false),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Волшебные пузыри (этап 59): ребёнок видит себя на передней камере, как в зеркале, и лопает
   * пузыри взмахом руки. Кадры остаются только в памяти телефона. Нет камеры или не разрешили —
   * лопаем пальцем. tasks: all — любые пузыри, color — только названного цвета, digit — только с
   * названной цифрой. goal — сколько пузырей лопнуть за раунд, fast — плывут быстрее.
   */
  z.object({
    kind: z.literal('bubbles'),
    tasks: z.array(z.enum(BUBBLES_TASKS)).min(1).max(BUBBLES_TASKS.length).default(['all']),
    goal: z.number().int().min(3).max(12).default(5),
    fast: z.boolean().default(false),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Прятки в комнате (этап 59): задняя камера показывает комнату, глиняные зверята спрятаны вокруг
   * ребёнка, он поворачивается вместе с телефоном и наводит кружок на укрытие. Кадры нигде не
   * читаются и остаются только в памяти телефона. Нет датчика — двигаем комнату пальцем, нет камеры —
   * вместо неё нарисованная комната. tasks: all — найти всех, who — найти названного, where — «Кто
   * прячется наверху?». animals — сколько зверят за раунд, wide — прячутся и за спиной.
   */
  z.object({
    kind: z.literal('seek'),
    tasks: z.array(z.enum(SEEK_TASKS)).min(1).max(SEEK_TASKS.length).default(['all']),
    animals: z.number().int().min(2).max(5).default(3),
    wide: z.boolean().default(false),
    rounds: z.number().int().min(2).max(6),
  }),
  /**
   * Часы с кукушкой (этап 58): большие часы с маятником, на верный ответ из домика выскакивает
   * кукушка и кукует столько раз, который час. tasks: read — «Который час?», нажать цифру, куда
   * смотрит маленькая стрелка (целые часы); set — «Покажи три часа»: поставить стрелки пальцем;
   * day — режим дня: «В восемь часов утра мишка завтракает» — поставить время, на карточке мишка.
   * half — ещё и половины («половина четвёртого»): тогда двигается и большая стрелка.
   */
  z.object({
    kind: z.literal('cuckoo'),
    tasks: z.array(z.enum(CUCKOO_TASKS)).min(1).max(CUCKOO_TASKS.length).default(['read']),
    half: z.boolean().default(false),
    rounds: z.number().int().min(2).max(8),
  }),
  /**
   * Стих или сказка (этап 45) из встроенной библиотеки: послушать под глиняные картинки, повторять
   * за голосом по частям (repeat), «Договори словечко» (blanks) и вопросы по смыслу (questions) —
   * choices вариантов-картинок. Выученную часть телефон помнит: в следующий раз учим следующую.
   */
  z.object({
    kind: z.literal('poem'),
    poem: z.enum(POEM_CODES),
    repeat: z.boolean().default(true),
    blanks: z.boolean().default(true),
    questions: z.boolean().default(true),
    choices: z.number().int().min(2).max(4).default(3),
  }),
  /**
   * Книжка (этап 52) из встроенной библиотеки: страница — глиняная картинка и 1–3 предложения,
   * голос читает и подсвечивает то, что звучит. autoTurn — страницы листаются сами, иначе ребёнок
   * нажимает «дальше». Длинная — по главе в день, телефон помнит закладку. questions — вопросы
   * в конце главы, choices вариантов-картинок. readSelf — «Прочитай сам» для старших.
   */
  z.object({
    kind: z.literal('book'),
    book: z.enum(BOOK_CODES),
    autoTurn: z.boolean().default(false),
    questions: z.boolean().default(true),
    choices: z.number().int().min(2).max(4).default(3),
    /** «Прочитай сам»: перед страницей её слово крупно по слогам (у книжек со словами). */
    readSelf: z.boolean().default(false),
  }),
]);

/** Цвета рыбок «Подводного плавания» (этап 43). */
export const DIVE_FISH = ['red', 'yellow', 'blue', 'green', 'purple', 'orange'] as const;
export type DiveFish = (typeof DIVE_FISH)[number];

/** Детали ракеты снизу вверх (этап 43): при parts = 3 — корпус, крылья, нос; 4 — ещё окошко; 5 — двигатель. */
export const ROCKET_PARTS = ['body', 'fins', 'nose', 'window', 'engine'] as const;
export type RocketPart = (typeof ROCKET_PARTS)[number];
/** Цвета деталей ракеты. */
export const ROCKET_COLORS = ['red', 'blue', 'yellow', 'green', 'purple'] as const;
export type RocketColor = (typeof ROCKET_COLORS)[number];
/** Цвета ворот «Гонок». */
export const RACE_COLORS = ['red', 'yellow', 'blue', 'green', 'purple', 'orange'] as const;
export type RaceColor = (typeof RACE_COLORS)[number];

/** Детали «Строителя»: кубик, брусок, крыша, арка, цилиндр. */
export const BUILDER_BLOCKS = ['cube', 'bar', 'roof', 'arch', 'drum'] as const;
export type BuilderBlock = (typeof BUILDER_BLOCKS)[number];

/** Буквы «Космоса по порядку» — начало алфавита (без Ё и Й: их трудно назвать по порядку). */
export const SPACE_LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'] as const;
/** Буквы «Рыбалки» — те, что учат первыми. */
export const FISHING_LETTERS = [
  'А',
  'О',
  'У',
  'И',
  'М',
  'П',
  'Т',
  'К',
  'С',
  'Л',
  'Н',
  'Д',
] as const;
export type GameSpec = z.infer<typeof gameSpec>;
export type GameKind = GameSpec['kind'];

export const gameIconPath = (kind: GameKind) =>
  `/games/icon-${kind === 'world' ? 'riddle' : kind}.webp`;

export const GAME_KINDS: Record<GameKind, string> = {
  world: 'Общеобразование',
  drawing: 'Рисовалка',
  coloring: 'Раскраска',
  sorting: 'Разложи по местам',
  memory: 'Найди пару',
  puzzle: 'Пазл',
  tracing: 'Обведи по точкам',
  balloons: 'Лопни шарики',
  counting: 'Посчитай',
  maze: 'Лабиринт',
  shadows: 'Найди тень',
  flashlight: 'Фонарик',
  moles: 'Поймай зверька',
  melody: 'Повтори мелодию',
  shapes: 'Сортер фигур',
  odd: 'Что лишнее?',
  pattern: 'Продолжи ряд',
  compare: 'Где больше?',
  arithmetic: 'Сложи и вычти',
  size: 'По размеру',
  sequence: 'По порядку',
  word: 'Собери слово',
  pitch: 'Высоко — низко',
  loudness: 'Громко — тихо',
  tempo: 'Быстро — медленно',
  duration: 'Долго — коротко',
  direction: 'Вверх или вниз',
  beats: 'Сколько звуков',
  rhythm: 'Повтори ритм',
  piano: 'Пианино: ноты',
  staff: 'Нотный стан',
  song: 'Сыграй песенку',
  freeze: 'Замри!',
  orchestra: 'Звериный оркестр',
  letter: 'Найди букву',
  syllable: 'Найди слог',
  firstLetter: 'С какой буквы?',
  readWord: 'Прочитай слово',
  syllableCount: 'Сколько слогов?',
  soundPlace: 'Где звук?',
  wordScheme: 'Звуковая схема',
  pickWord: 'Какое слово?',
  readPhrase: 'Прочитай фразу',
  numberHouse: 'Домик числа',
  numberNeighbors: 'Соседи числа',
  compareSign: 'Больше, меньше, равно',
  wordProblem: 'Задачи',
  clock: 'Который час?',
  shop: 'Магазин',
  robot: 'Совёнок-робот',
  space: 'Космос по порядку',
  fishing: 'Рыбалка',
  flight: 'Совёнок летит',
  builder: 'Строитель',
  syllableWord: 'Слово из слогов',
  riddle: 'Загадки',
  sudoku: 'Судоку-малыш',
  dots: 'Соедини точки',
  tangram: 'Танграм-малыш',
  colorNumbers: 'Раскраска по цифрам',
  dive: 'Подводное плавание',
  rocket: 'Ракета: собери и лети',
  race: 'Гонки',
  differences: 'Найди отличия',
  paints: 'Смешай краски',
  train: 'Поезд',
  scales: 'Весы',
  gears: 'Шестерёнки',
  dress: 'Одень мишку',
  figure: 'Сложи фигуру',
  bot: 'Робот и батарейка',
  marble: 'Катись, шарик',
  bubbles: 'Волшебные пузыри',
  seek: 'Прятки в комнате',
  cuckoo: 'Часы с кукушкой',
  poem: 'Стих или сказка',
  book: 'Книжка',
};

/** id картинок в параметрах игры — для проверки, что они есть и готовы. */
export function gameImageIds(g: GameSpec): string[] {
  switch (g.kind) {
    case 'drawing':
      return g.stickerIds;
    case 'sorting':
      return [...g.bins.map((b) => b.imageId), ...g.items.map((i) => i.imageId)];
    case 'memory':
    case 'puzzle':
    case 'counting':
    case 'shadows':
    case 'moles':
    case 'pattern':
    case 'compare':
    case 'arithmetic':
    case 'size':
    case 'shop':
    case 'sudoku':
      return g.imageIds;
    case 'syllableWord':
    case 'riddle':
      return (g.kind === 'riddle' ? g.riddles : g.words).map((w) => w.imageId);
    case 'maze':
      return [g.heroId, g.goalId];
    case 'flashlight':
    case 'word':
      return (g.kind === 'flashlight' ? g.items : g.words).map((i) => i.imageId);
    case 'odd':
    case 'sequence':
      return g.rounds.flatMap((r) => r.imageIds);
    case 'coloring':
    case 'clock':
    case 'robot':
    case 'space':
    case 'fishing':
    case 'flight':
    case 'builder':
    case 'tracing':
    case 'balloons':
    case 'melody':
    case 'shapes':
    case 'pitch':
    case 'loudness':
    case 'tempo':
    case 'duration':
    case 'direction':
    case 'beats':
    case 'rhythm':
    case 'piano':
    case 'staff':
    case 'song':
    case 'freeze':
    case 'orchestra':
    case 'letter':
    case 'syllable':
    case 'firstLetter':
    case 'readWord':
    case 'syllableCount':
    case 'soundPlace':
    case 'wordScheme':
    case 'pickWord':
    case 'readPhrase':
    case 'numberHouse':
    case 'numberNeighbors':
    case 'compareSign':
    case 'wordProblem':
    case 'dots':
    case 'tangram':
    case 'colorNumbers':
    case 'dive':
    case 'rocket':
    case 'race':
    case 'differences':
    case 'paints':
    case 'train':
    case 'scales':
    case 'gears':
    case 'dress':
    case 'figure':
    case 'bot':
    case 'cuckoo':
    case 'marble':
    case 'bubbles':
    case 'seek':
    case 'poem':
    case 'book':
    case 'world':
      return [];
  }
}

// Уровни сложности игр (этап 34): у каждого ребёнка для каждого вида игры свой уровень. Две игры
// подряд без ошибок — уровень выше, много ошибок — ниже. Уровень 1 — игра как её настроил родитель;
// выше — те же картинки, но больше счёт, крупнее пазл, длиннее мелодия (в пределах схемы игры).
import type { GameKind, GameSpec } from './games';
import {
  BUBBLES_TASKS,
  SEEK_TASKS,
  DRESS_TASKS,
  GEARS_TASKS,
  isTraceLetter,
  PAINT_TARGETS,
  PATTERNS,
  SCALES_TASKS,
  TRACE_GUIDES,
  type DressTask,
  type GearsTask,
  type PaintTarget,
  type ScalesTask,
} from './games';

const BASE_MAX_LEVEL = 4;
export const MAX_LEVEL = 6;
const EXTENDED_GAMES: readonly GameKind[] = [
  'puzzle',
  'maze',
  'arithmetic',
  'shop',
  'bot',
  'memory',
];
export const gameMaxLevel = (kind: GameKind) =>
  EXTENDED_GAMES.includes(kind) ? MAX_LEVEL : BASE_MAX_LEVEL;
/** Без ошибок столько раз подряд — уровень выше. */
export const LEVEL_UP_CLEAN = 2;
/** Столько ошибок и больше за игру — уровень ниже. */
export const LEVEL_DOWN_MISTAKES = 4;

/** С какого уровня начинать: с 5 лет — со второго. */
export const startLevel = (ageYears: number) => (ageYears >= 5 ? 2 : 1);

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Параметры игры на уровне `level` (1 — как задал родитель). */
export function specAtLevel(spec: GameSpec, level: number): GameSpec {
  const effective = clamp(Math.round(level), 1, gameMaxLevel(spec.kind));
  const up = Math.min(effective, BASE_MAX_LEVEL) - 1;
  const extra = effective - BASE_MAX_LEVEL;
  if (!up) return spec;
  switch (spec.kind) {
    case 'counting':
      return {
        ...spec,
        max: clamp(spec.max + 2 * up, 2, 10),
        rounds: clamp(spec.rounds + up, 1, 10),
      };
    case 'arithmetic':
      return {
        ...spec,
        max: Math.max(spec.max, extra > 0 ? 10 + 5 * extra : clamp(spec.max + 2 * up, 2, 10)),
        ...(extra >= 2 ? { mental: true } : {}),
        ops: up >= 2 ? ['plus', 'minus'] : spec.ops,
        rounds: clamp(spec.rounds + up, 1, 10),
      };
    case 'compare':
      return {
        ...spec,
        max: clamp(spec.max + 2 * up, 2, 10),
        ask: up >= 2 ? 'mixed' : spec.ask,
        rounds: clamp(spec.rounds + up, 1, 10),
      };
    case 'puzzle':
      return {
        ...spec,
        cols: Math.max(spec.cols, extra > 0 ? 4 + extra : clamp(spec.cols + up, 1, 4)),
        rows: Math.max(spec.rows, extra > 0 ? 4 + extra : clamp(spec.rows + up, 1, 4)),
        ...(extra >= 2 ? { preview: false } : {}),
      };
    case 'memory':
      return extra > 0 ? { ...spec, theme: extra === 1 ? 'tools' : 'situations' } : spec;
    case 'maze':
      return {
        ...spec,
        size: Math.max(spec.size, extra > 0 ? 9 + extra : clamp(spec.size + up, 3, 9)),
        rounds: clamp(spec.rounds + up, 1, 5),
      };
    case 'balloons':
      // С буквами (этап 56) — со второго шага и маленькие; без букв — только один цвет.
      return spec.letters
        ? {
            ...spec,
            count: clamp(spec.count + 3 * up, 3, 20),
            letters: { ...spec.letters, lower: true },
          }
        : { ...spec, count: clamp(spec.count + 3 * up, 3, 20), target: spec.target ?? 'red' };
    case 'tracing': {
      // Буквы (этап 56): каждый шаг — ступенью выше (по точкам → по линии → сама). Фигуры и
      // цифры — как есть: их обводят малыши.
      if (!spec.shapes.some(isTraceLetter)) return spec;
      const guides = (spec.guides ?? ['dots']).map(
        (g) => TRACE_GUIDES[clamp(TRACE_GUIDES.indexOf(g) + up, 0, TRACE_GUIDES.length - 1)]!,
      );
      return { ...spec, guides: [...new Set(guides)] };
    }
    case 'moles':
      return {
        ...spec,
        count: clamp(spec.count + 3 * up, 3, 20),
        speed: up >= 2 ? 'fast' : spec.speed === 'slow' ? 'normal' : spec.speed,
      };
    case 'pattern': {
      const harder = PATTERNS.filter((p) => p !== 'ABC' || spec.imageIds.length >= 3);
      return {
        ...spec,
        patterns: up >= 2 ? [...harder] : spec.patterns,
        rounds: clamp(spec.rounds + up, 1, 10),
      };
    }
    case 'shapes':
      return { ...spec, rotate: true };
    case 'shadows':
      return {
        ...spec,
        perRound: clamp(spec.perRound + up, 2, Math.min(4, spec.imageIds.length)),
      };
    case 'size':
      return { ...spec, count: clamp(spec.count + up, 3, 5) };
    case 'melody':
      return {
        ...spec,
        bells: clamp(spec.bells + up, 3, 5),
        goal: clamp(spec.goal + up, Math.max(2, spec.start), 8),
      };
    case 'word':
      return { ...spec, extra: clamp(spec.extra + up, 0, 3) };
    case 'pitch':
      return { ...spec, gap: clamp(spec.gap - 6 * up, 12, 36) };
    case 'direction':
      return { ...spec, notes: clamp(spec.notes + up, 3, 5) };
    case 'beats':
      return { ...spec, max: clamp(spec.max + up, 2, 6) };
    case 'rhythm':
      return { ...spec, beats: clamp(spec.beats + up, 2, 6), timing: up >= 2 || spec.timing };
    case 'piano':
    case 'staff':
      return { ...spec, keys: clamp(spec.keys + up, 3, 8) };
    case 'orchestra':
      return { ...spec, players: clamp(spec.players + up, 3, 6) };
    case 'letter':
    case 'syllable':
    case 'firstLetter':
    case 'readWord':
    case 'syllableCount':
    case 'wordScheme':
    case 'pickWord':
    case 'readPhrase':
      return {
        ...spec,
        choices: clamp(spec.choices + up, 2, 4),
        rounds: clamp(spec.rounds + 2 * up, 2, 12),
      };
    // «Где звук?»: мест всегда три — растёт только число раундов.
    case 'soundPlace':
      return { ...spec, rounds: clamp(spec.rounds + 2 * up, 2, 12) };
    // Счёт (этап 49): больше вариантов и раундов; со второго шага — без точек и все виды соседей.
    case 'numberHouse':
      return {
        ...spec,
        dots: spec.dots && up < 2,
        choices: clamp(spec.choices + up, 2, 4),
        rounds: clamp(spec.rounds + up, 2, 12),
      };
    case 'numberNeighbors':
      return {
        ...spec,
        modes: up >= 2 ? ['gap', 'before', 'after'] : spec.modes,
        choices: clamp(spec.choices + up, 2, 4),
        rounds: clamp(spec.rounds + up, 2, 12),
      };
    case 'compareSign':
      return {
        ...spec,
        max: clamp(spec.max + 3 * up, 3, 20),
        equal: true,
        dots: spec.dots && up < 2,
        rounds: clamp(spec.rounds + up, 2, 12),
      };
    // Задачи: со второго шага — без предметов, только запись «3 + 2 = ?».
    case 'wordProblem':
      return {
        ...spec,
        scene: spec.scene && up < 2,
        choices: clamp(spec.choices + up, 2, 4),
        rounds: clamp(spec.rounds + up, 2, 12),
      };
    case 'clock':
      return {
        ...spec,
        half: true,
        choices: clamp(spec.choices + up - 1, 2, 4),
        rounds: clamp(spec.rounds + up, 2, 10),
      };
    case 'shop': {
      const coins = new Set(spec.coins);
      coins.add(2);
      if (up >= 2) coins.add(5);
      if (extra >= 2) coins.add(10);
      return {
        ...spec,
        max: Math.max(spec.max, extra > 0 ? 10 + 5 * extra : clamp(spec.max + 2 * up, 2, 10)),
        coins: [...coins].sort((a, b) => a - b),
        rounds: clamp(spec.rounds + up, 2, 8),
      };
    }
    case 'rocket': {
      // Больше деталей, ответы до большего, больше камней, со второго шага — по памяти.
      const asteroids = ['none', 'few', 'many'] as const;
      return {
        ...spec,
        parts: clamp(spec.parts + up, 3, 5),
        memory: up >= 2 || spec.memory,
        max: clamp(spec.max + 2 * up, 3, 10),
        asteroids: asteroids[clamp(asteroids.indexOf(spec.asteroids) + up, 0, 2)]!,
        rounds: clamp(spec.rounds + up, 1, 5),
      };
    }
    case 'race': {
      // Ответы до большего, ворот и конусов больше, с третьего шага — быстрее.
      const cones = ['none', 'few', 'many'] as const;
      const speeds = ['slow', 'normal', 'fast'] as const;
      return {
        ...spec,
        max: clamp(spec.max + 2 * up, 3, 10),
        gates: clamp(spec.gates + up, 3, 10),
        cones: cones[clamp(cones.indexOf(spec.cones) + up, 0, 2)]!,
        speed: speeds[clamp(speeds.indexOf(spec.speed) + Math.max(0, up - 1), 0, 2)]!,
      };
    }
    case 'differences':
      // Больше отличий, со второго шага — без лупы, с третьего — больше картинок.
      return {
        ...spec,
        count: clamp(spec.count + up, 2, 7),
        hint: spec.hint && up < 1,
        rounds: clamp(spec.rounds + Math.max(0, up - 1), 1, 4),
      };
    case 'paints': {
      // Тюбики: все три основных → со второго шага ещё и оттенки с белым и «угадай» → с третьего
      // — все четыре тюбика и коричневый из трёх красок.
      const tubes = ['needed', 'primary', 'all'] as const;
      const colors = new Set(spec.colors);
      if (up >= 2) ['pink', 'lightblue'].forEach((c) => colors.add(c as PaintTarget));
      if (up >= 3) colors.add('brown');
      return {
        ...spec,
        tubes: tubes[Math.max(tubes.indexOf(spec.tubes), up >= 3 ? 2 : 1)]!,
        colors: PAINT_TARGETS.filter((c) => colors.has(c)),
        guess: up >= 2 || spec.guess,
        rounds: clamp(spec.rounds + up, 2, 8),
      };
    }
    case 'train': {
      // Номер: точки → цифры → «посчитай точки на билете и найди цифру»; номера больше и вагонов
      // больше; со второго шага — и «потерялся вагон», с третьего — номера до десяти.
      const looks = ['dots', 'digits', 'count'] as const;
      return {
        ...spec,
        look: looks[clamp(looks.indexOf(spec.look) + up, 0, 2)]!,
        max: up >= 3 ? 10 : clamp(spec.max + 2 * up, 2, 10),
        wagons: clamp(spec.wagons + up, 2, 5),
        task: up >= 2 && spec.task === 'tickets' ? 'mixed' : spec.task,
      };
    }
    case 'scales': {
      // Вес: кубики → гири с точками → с цифрами; со второго шага — и «уравновесь», с третьего —
      // «сложи два груза», с четвёртого — веса до десяти.
      const looks = ['cubes', 'dots', 'digits'] as const;
      const tasks = new Set<ScalesTask>(spec.tasks);
      if (up >= 1) tasks.add('balance');
      if (up >= 2) tasks.add('sum');
      return {
        ...spec,
        look: looks[clamp(looks.indexOf(spec.look) + up, 0, 2)]!,
        tasks: SCALES_TASKS.filter((t) => tasks.has(t)),
        max: up >= 3 ? 10 : clamp(spec.max + up, 3, 10),
      };
    }
    case 'gears': {
      // Со второго шага — шестерёнкой больше, с третьего — разного размера, с четвёртого — ещё
      // одна и «в какую сторону».
      const tasks = new Set<GearsTask>(spec.tasks);
      if (up >= 3) tasks.add('direction');
      return {
        ...spec,
        tasks: GEARS_TASKS.filter((t) => tasks.has(t)),
        gaps: clamp(spec.gaps + (up >= 1 ? 1 : 0) + (up >= 3 ? 1 : 0), 1, 4),
        sizes: spec.sizes || up >= 2,
      };
    }
    case 'dress': {
      // Со второго шага — вещью больше, с третьего — всё по погоде, с четвёртого — и «Что не так?».
      const tasks = new Set<DressTask>(spec.tasks);
      if (up >= 3) tasks.add('odd');
      return {
        ...spec,
        tasks: DRESS_TASKS.filter((t) => tasks.has(t)),
        items: clamp(spec.items + (up >= 1 ? 1 : 0) + (up >= 2 ? 2 : 0), 1, 4),
      };
    }
    case 'figure':
      // Со второго шага — ещё две детали и повёрнутыми, с третьего — все семь, с четвёртого —
      // только силуэт, без контуров.
      return {
        ...spec,
        pieces: up >= 2 ? 7 : clamp(spec.pieces + (up >= 1 ? 2 : 0), 2, 7),
        turn: spec.turn || up >= 1,
        outlines: spec.outlines && up < 3,
      };
    case 'marble':
      // Со второго шага — перегородка, с третьего — ещё одна и ямки, с четвёртого — ещё и числа
      // по порядку.
      return {
        ...spec,
        walls: clamp(spec.walls + (up >= 1 ? 1 : 0) + (up >= 2 ? 1 : 0), 0, 4),
        pits: spec.pits || up >= 2,
        tasks: up >= 3 && !spec.tasks.includes('count') ? [...spec.tasks, 'count'] : spec.tasks,
      };
    case 'bubbles':
      // Со второго шага — пузырей больше, с третьего — только нужного цвета, с четвёртого — ещё и
      // с цифрой, и плывут быстрее.
      return {
        ...spec,
        goal: clamp(spec.goal + (up >= 1 ? 2 : 0), 3, 12),
        fast: spec.fast || up >= 3,
        tasks: BUBBLES_TASKS.filter(
          (t) => spec.tasks.includes(t) || (t === 'color' && up >= 2) || (t === 'digit' && up >= 3),
        ),
      };
    case 'seek':
      // Со второго шага — зверят больше, с третьего — названного по имени, с четвёртого — «кто где»
      // и за спиной.
      return {
        ...spec,
        animals: clamp(spec.animals + (up >= 1 ? 1 : 0), 2, 5),
        wide: spec.wide || up >= 3,
        tasks: SEEK_TASKS.filter(
          (t) => spec.tasks.includes(t) || (t === 'who' && up >= 2) || (t === 'where' && up >= 3),
        ),
      };
    case 'bot':
      // Со второго шага — поворот и путь длиннее, с третьего — коробки на пути, с четвёртого —
      // ещё и «Найди ошибку в программе».
      return {
        ...spec,
        steps: Math.max(
          clamp(spec.steps + up - (up >= 3 ? 1 : 0), 1, 8),
          extra > 0 ? 6 + extra : 1,
        ),
        turns: Math.max(spec.turns, 1 + Math.max(0, extra)),
        blocks: spec.blocks || up >= 2,
        tasks: up >= 3 && !spec.tasks.includes('fix') ? [...spec.tasks, 'fix'] : spec.tasks,
      };
    case 'cuckoo': {
      // Целые часы → «покажи три часа» стрелками → половины → режим дня.
      const tasks = [...spec.tasks];
      if (up >= 1 && !tasks.includes('set')) tasks.push('set');
      if (up >= 3 && !tasks.includes('day')) tasks.push('day');
      return { ...spec, tasks, half: spec.half || up >= 2 };
    }
    case 'poem':
      // Больше вариантов в «Договори» и вопросах.
      return { ...spec, choices: clamp(spec.choices + up, 2, 4) };
    case 'robot':
      return {
        ...spec,
        size: clamp(spec.size + up, 3, 6),
        steps: clamp(spec.steps + up, 2, 8),
        rocks: up >= 2 || spec.rocks,
      };
    case 'space':
      // Больше планет → через одну (цифры) → с конца.
      return {
        ...spec,
        count: clamp(spec.count + 2 * up, 3, 10),
        step: up >= 2 ? 2 : spec.step,
        reverse: up >= 3 || spec.reverse,
      };
    case 'fishing': {
      const speeds = ['slow', 'normal', 'fast'] as const;
      return {
        ...spec,
        max: clamp(spec.max + 2 * up, 3, 10),
        fish: clamp(spec.fish + up, 3, 6),
        speed: speeds[clamp(speeds.indexOf(spec.speed) + up, 0, 2)]!,
        rounds: clamp(spec.rounds + up, 2, 10),
      };
    }
    case 'flight': {
      // Больше звёзд → больше тучек → быстрее.
      const clouds = ['none', 'few', 'many'] as const;
      const speeds = ['slow', 'normal', 'fast'] as const;
      return {
        ...spec,
        stars: clamp(spec.stars + 3 * up, 5, 20),
        clouds: clouds[clamp(clouds.indexOf(spec.clouds) + up, 0, 2)]!,
        speed: speeds[clamp(speeds.indexOf(spec.speed) + Math.max(0, up - 1), 0, 2)]!,
      };
    }
    case 'builder':
      // Выше башня, больше разных деталей, со второго шага — по памяти.
      return {
        ...spec,
        height: clamp(spec.height + up, 2, 6),
        blocks: clamp(spec.blocks + up, 3, 5),
        hide: up >= 2 || spec.hide,
      };
    case 'syllableWord':
      return { ...spec, extra: clamp(spec.extra + up, 0, 2) };
    case 'riddle':
      return {
        ...spec,
        choices: clamp(spec.choices + up, 2, 4),
        rounds: clamp(spec.rounds + up, 1, 12),
      };
    case 'sudoku': {
      // Поле 4 × 4 (если картинок 4) и больше пустых клеток.
      const size = up >= 1 && new Set(spec.imageIds).size >= 4 ? 4 : spec.size;
      return {
        ...spec,
        size,
        blanks: clamp(spec.blanks + 2 * up, 1, size === 4 ? 12 : 6),
      };
    }
    // Этап 42: со второго шага без подсказок.
    case 'dots':
    case 'colorNumbers':
      return { ...spec, hint: spec.hint && up < 1 };
    case 'tangram':
      return { ...spec, outline: spec.outline && up < 1 };
    case 'dive': {
      // Цифры до большего, медуз больше, море быстрее, со второго шага — цвета и цифры вперемешку.
      const jellies = ['none', 'few', 'many'] as const;
      const speeds = ['slow', 'normal', 'fast'] as const;
      return {
        ...spec,
        max: clamp(spec.max + 2 * up, 3, 10),
        jellies: jellies[clamp(jellies.indexOf(spec.jellies) + up, 0, 2)]!,
        speed: speeds[clamp(speeds.indexOf(spec.speed) + Math.max(0, up - 1), 0, 2)]!,
        task: up >= 2 ? 'mixed' : spec.task,
        rounds: clamp(spec.rounds + up, 2, 8),
      };
    }
    default:
      // Раскраска, рисовалка, сортировка, фонарик, «лишнее», «по порядку», песенки — как есть.
      return spec;
  }
}

/** Прохождение игры: вид, ошибки (у старых записей ошибок нет — не учитываются). */
export interface GamePlay {
  kind: GameKind;
  mistakes: number | null;
  at: Date;
  /** Прохождение записано клиентом с уровнями 5–6. */
  extended?: boolean;
  /** Уровень, на котором ребёнок повторно открыл пройденную игру. */
  reviewLevel?: number;
}

/** Уровни ребёнка по видам игр — по прохождениям по порядку времени. */
export function gameLevels(plays: GamePlay[], start: number): Partial<Record<GameKind, number>> {
  const out: Partial<Record<GameKind, number>> = {};
  const clean: Partial<Record<GameKind, number>> = {};
  for (const p of [...plays].sort((a, b) => a.at.getTime() - b.at.getTime())) {
    if (p.mistakes === null) continue;
    const level = out[p.kind] ?? start;
    const ceiling = p.extended ? gameMaxLevel(p.kind) : BASE_MAX_LEVEL;
    if (level > ceiling) continue;
    // Повтор засчитывается, если это попытка освоить следующий из новых уровней.
    if (
      p.reviewLevel !== undefined &&
      (level < BASE_MAX_LEVEL || p.reviewLevel !== level + 1 || p.reviewLevel > ceiling)
    )
      continue;
    if (p.mistakes === 0) {
      if (level === ceiling) {
        clean[p.kind] = 0;
        out[p.kind] = level;
        continue;
      }
      const n = (clean[p.kind] ?? 0) + 1;
      if (n >= LEVEL_UP_CLEAN) {
        out[p.kind] = level + 1;
        clean[p.kind] = 0;
      } else {
        out[p.kind] = level;
        clean[p.kind] = n;
      }
    } else {
      clean[p.kind] = 0;
      const down = p.reviewLevel === undefined && p.mistakes >= LEVEL_DOWN_MISTAKES;
      out[p.kind] = down ? Math.max(1, level - 1) : level;
    }
  }
  return out;
}

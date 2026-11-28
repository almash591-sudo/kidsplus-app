import type { KidPhrases } from '@kidsplus/shared/api';
import type { GameKind, GameSpec } from '@kidsplus/shared/games';
import { gameMaxLevel, MAX_LEVEL, specAtLevel } from '@kidsplus/shared/levels';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from 'react';
import { sendEvent } from '../api';
import { stopAudio } from '../audio';
import { markDone, markTried } from '../progress';
import { Celebrate } from '../Celebrate';
import { Balloons } from './Balloons';
import { Coloring } from './Coloring';
import {
  ask,
  gameLock,
  gameMistakes,
  gameReport,
  repeatCurrentTask,
  say,
  setTask,
  type GameProps,
} from './common';
import { Bubbles } from './Bubbles';
import { Seek } from './Seek';
import { Clock } from './Clock';
import { Counting } from './Counting';
import { Robot } from './Robot';
import { Space } from './Space';
import { Fishing } from './Fishing';
import { Flight } from './Flight';
import { Builder } from './Builder';
import { Shop } from './Shop';
import { Drawing } from './Drawing';
import { Memory } from './Memory';
import { Puzzle } from './Puzzle';
import { Sorting } from './Sorting';
import { Tracing } from './Tracing';
import { Arithmetic } from './Arithmetic';
import { Compare } from './Compare';
import { Flashlight } from './Flashlight';
import { trail } from './juice';
import { Mascot } from './Mascot';
import { Maze } from './Maze';
import { Melody } from './Melody';
import { Moles } from './Moles';
import { Odd } from './Odd';
import { Pattern } from './Pattern';
import { Sequence } from './Sequence';
import { Shadows } from './Shadows';
import { Shapes } from './Shapes';
import { Size } from './Size';
import { RiddleGame } from './Riddle';
import { WorldGame } from './World';
import { Sudoku } from './Sudoku';
import { ColorNumbers } from './ColorNumbers';
import { Differences } from './Differences';
import { Paints } from './Paints';
import { Scales } from './Scales';
import { Gears } from './Gears';
import { Dress } from './Dress';
import { Figure } from './Figure';
import { Bot } from './Bot';
import { Marble } from './Marble';
import { Cuckoo } from './Cuckoo';
import { Train } from './Train';
import { Dive } from './Dive';
import { Race } from './Race';
import { Rocket } from './Rocket';
import { Dots } from './Dots';
import { Book } from './Book';
import { Poem } from './Poem';
import { Tangram } from './Tangram';
import { SyllableWord, Word } from './Word';
import { Beats } from './music/Beats';
import { CountGame } from './count/CountGame';
import { LetterGame } from './letters/LetterGame';
import { MusicChoice } from './music/Choice';
import { Piano } from './music/Piano';
import { Rhythm } from './music/Rhythm';
import { Staff } from './music/Staff';
import { Song } from './music/Song';
import { Freeze } from './music/Freeze';
import { Orchestra } from './music/Orchestra';
import './games.css';
import './games-more.css';
import './games-older.css';
import { GAME_INTRO } from '../phrases';
import { memoryHint } from './memoryThemes';
import { IdleHint } from '../ui/IdleHint';
import { fromPayload, useVisit, type From } from '../visit';
import { Icon } from '../ui/icons';

/** Глиняный фон экрана игры (этап 35) — по разделу; у игр со своей сценой фон свой. */
type Backdrop = 'games' | 'music' | 'letters' | 'math' | 'cosmos';
const BACKDROPS: [Backdrop, GameKind[]][] = [
  [
    'music',
    [
      'melody',
      'pitch',
      'loudness',
      'tempo',
      'duration',
      'direction',
      'beats',
      'rhythm',
      'piano',
      'staff',
      'song',
      'freeze',
      'orchestra',
    ],
  ],
  [
    'letters',
    [
      'word',
      'syllableWord',
      'letter',
      'syllable',
      'firstLetter',
      'readWord',
      'syllableCount',
      'soundPlace',
      'wordScheme',
      'pickWord',
      'readPhrase',
      'tracing',
    ],
  ],
  [
    'math',
    [
      'counting',
      'arithmetic',
      'compare',
      'size',
      'clock',
      'shop',
      'pattern',
      'numberHouse',
      'numberNeighbors',
      'compareSign',
      'wordProblem',
    ],
  ],
  ['cosmos', ['space']],
];
const OWN_SCENE: GameKind[] = [
  'flashlight',
  'balloons',
  'moles',
  'drawing',
  'coloring',
  'fishing',
  'flight',
  'builder',
  'dive',
  'rocket',
  'race',
  'differences',
  'paints',
  'train',
  'scales',
  'gears',
  'dress',
  'figure',
  'bot',
  'cuckoo',
  'marble',
  'bubbles',
  'seek',
  'poem',
  'book',
];
export const backdropOf = (kind: GameKind): Backdrop | undefined =>
  OWN_SCENE.includes(kind)
    ? undefined
    : (BACKDROPS.find(([, kinds]) => kinds.includes(kind))?.[0] ?? 'games');

/** Игры, где совёнок — герой на поле. */
const OWL_INSIDE: readonly GameKind[] = [
  // В мастерской совёнок сидит рядом с наглядным заданием.
  'coloring',
  'drawing',
  'robot',
  'sorting',
  'space',
  'fishing',
  'flight',
  'builder',
  'dive',
  'rocket',
  'race',
  'differences',
  // Шарик (этап 59): дощечка занимает весь экран, совёнку негде сидеть.
  'marble',
  // Пузыри (этап 59): на экране сам ребёнок.
  'bubbles',
  // Прятки (этап 59): на экране настоящая комната.
  'seek',
  // Загадки (этап 41): совёнок загадывает посреди экрана.
  'riddle',
  'world',
  // Стих (этап 45): совёнок читает и слушает ребёнка.
  'poem',
  // Книжка (этап 52): совёнок спрашивает в конце, на страницах — только сцена.
  'book',
];

/** Игры без своего задания: как играть — звучит при входе. */
const SILENT: readonly GameKind[] = ['drawing', 'puzzle'];

/** Плагины игр: вид → компонент (параметры проверены схемой gameSpec на сервере). */
const GAMES: { [K in GameKind]: ComponentType<GameProps<K>> } = {
  drawing: Drawing,
  coloring: Coloring,
  sorting: Sorting,
  memory: Memory,
  puzzle: Puzzle,
  tracing: Tracing,
  balloons: Balloons,
  counting: Counting,
  maze: Maze,
  shadows: Shadows,
  flashlight: Flashlight,
  moles: Moles,
  melody: Melody,
  shapes: Shapes,
  odd: Odd,
  pattern: Pattern,
  compare: Compare,
  arithmetic: Arithmetic,
  size: Size,
  sequence: Sequence,
  word: Word,
  pitch: MusicChoice as ComponentType<GameProps<'pitch'>>,
  loudness: MusicChoice as ComponentType<GameProps<'loudness'>>,
  tempo: MusicChoice as ComponentType<GameProps<'tempo'>>,
  duration: MusicChoice as ComponentType<GameProps<'duration'>>,
  direction: MusicChoice as ComponentType<GameProps<'direction'>>,
  beats: Beats,
  rhythm: Rhythm,
  piano: Piano,
  staff: Staff,
  song: Song,
  freeze: Freeze,
  orchestra: Orchestra,
  letter: LetterGame as ComponentType<GameProps<'letter'>>,
  syllable: LetterGame as ComponentType<GameProps<'syllable'>>,
  firstLetter: LetterGame as ComponentType<GameProps<'firstLetter'>>,
  readWord: LetterGame as ComponentType<GameProps<'readWord'>>,
  syllableCount: LetterGame as ComponentType<GameProps<'syllableCount'>>,
  soundPlace: LetterGame as ComponentType<GameProps<'soundPlace'>>,
  wordScheme: LetterGame as ComponentType<GameProps<'wordScheme'>>,
  pickWord: LetterGame as ComponentType<GameProps<'pickWord'>>,
  readPhrase: LetterGame as ComponentType<GameProps<'readPhrase'>>,
  numberHouse: CountGame as ComponentType<GameProps<'numberHouse'>>,
  numberNeighbors: CountGame as ComponentType<GameProps<'numberNeighbors'>>,
  compareSign: CountGame as ComponentType<GameProps<'compareSign'>>,
  wordProblem: CountGame as ComponentType<GameProps<'wordProblem'>>,
  clock: Clock,
  shop: Shop,
  robot: Robot,
  space: Space,
  fishing: Fishing,
  flight: Flight,
  builder: Builder,
  syllableWord: SyllableWord,
  riddle: RiddleGame,
  world: WorldGame,
  sudoku: Sudoku,
  dots: Dots,
  tangram: Tangram,
  colorNumbers: ColorNumbers,
  dive: Dive,
  rocket: Rocket,
  race: Race,
  differences: Differences,
  paints: Paints,
  train: Train,
  scales: Scales,
  gears: Gears,
  dress: Dress,
  figure: Figure,
  bot: Bot,
  marble: Marble,
  bubbles: Bubbles,
  seek: Seek,
  cuckoo: Cuckoo,
  poem: Poem,
  book: Book,
};

/** Экран игры: сама игра, кнопка «домой», в конце — звёздочка и следующий пункт. */
export function GameScreen(props: {
  id: string;
  spec: GameSpec;
  phrases: KidPhrases;
  /** Уровень сложности ребёнка для этого вида игры (этап 34); нет — как задал родитель. */
  level?: number | undefined;
  /** Урок «Сегодня» или сам выбрал (этап 44). */
  from?: From;
  /** Повтор пройденного «посложнее» (этап 55). */
  review?: boolean;
  onDone: () => void;
  onExit: () => void;
}) {
  const { id, onDone } = props;
  const level = props.level ?? 1;
  const spec = useMemo(() => specAtLevel(props.spec, level), [props.spec, level]);
  const [finished, setFinished] = useState(false);
  const active = useRef(true);
  const completed = useRef(false);
  const Game = GAMES[spec.kind] as ComponentType<GameProps<GameKind>>;
  const about = {
    kind: spec.kind,
    level,
    ...(gameMaxLevel(spec.kind) === MAX_LEVEL ? { extendedLevels: true } : {}),
    ...fromPayload(props.from),
    ...(props.review ? { review: true } : {}),
  };
  const seconds = useVisit(() =>
    sendEvent({ type: 'interactive_start', interactiveId: id, payload: about }),
  );

  useEffect(() => {
    active.current = true;
    gameMistakes.reset();
    gameReport.take();
    return () => {
      active.current = false;
      stopAudio();
      gameLock.reset();
    };
  }, []);
  // После ошибки касания на миг закрыты, при «тыканье наугад» — пауза с совёнком (этап 30).
  const lock = useSyncExternalStore(gameLock.subscribe, gameLock.get);

  // Как играть — для игр без своего задания (игры с заданием говорят его сами).
  useEffect(() => {
    if (spec.kind === 'memory') void ask(memoryHint(spec.theme));
    else if (SILENT.includes(spec.kind) || (spec.kind === 'coloring' && !spec.tasks))
      void say(GAME_INTRO[spec.kind]);
    return () => setTask(null);
  }, [spec]);

  /** «Ушко» и подсказка при бездействии: повторить задание, а нет его — как играть. */
  const remind = () => {
    if (!repeatCurrentTask()) void say(GAME_INTRO[spec.kind]);
  };

  return (
    <div
      className={`game-screen fairy-game-screen${lock === 'none' ? '' : ` kp-${lock}`}`}
      data-testid="game"
      data-lock={lock}
      data-kind={spec.kind}
      data-bg={backdropOf(spec.kind)}
      data-level={level}
      // След пальца — в любой игре, пока палец на экране.
      onPointerMoveCapture={(e) => e.buttons && trail(e.clientX, e.clientY)}
    >
      {finished ? (
        <Celebrate testId="game-finished" onDone={onDone} />
      ) : (
        <Game
          spec={spec}
          phrases={props.phrases}
          onFinish={() => {
            // Older games can resolve speech/timers after exit. Never finish a closed game,
            // and never emit a second completion when two gestures arrive together.
            if (!active.current || completed.current) return;
            completed.current = true;
            sendEvent({
              type: 'interactive_complete',
              interactiveId: id,
              payload: {
                ...about,
                ...gameReport.take(),
                mistakes: gameMistakes.get(),
                seconds: seconds(),
              },
            });
            markDone(id);
            setFinished(true);
          }}
        />
      )}
      {lock === 'think' && (
        <div className="game-think" data-testid="game-think" aria-hidden="true">
          <img src="/owl/point.webp" alt="" draggable={false} />
        </div>
      )}
      {/* Где совёнок сам в игре (робот, ракета, лодка), второй в углу путал бы. */}
      {!finished &&
        !OWL_INSIDE.includes(spec.kind) &&
        !['memory', 'puzzle'].includes(spec.kind) && <Mascot room />}
      {!finished && <IdleHint onIdle={remind} first={6000} />}
      {!finished &&
        !['coloring', 'drawing', 'sorting', 'memory', 'puzzle', 'world'].includes(spec.kind) && (
          <button
            type="button"
            className="corner-button ear"
            aria-label="Повторить задание"
            onClick={remind}
            data-testid="ear"
          >
            <Icon name="ear" size={32} />
          </button>
        )}
      <button
        type="button"
        className="corner-button home"
        aria-label="Домой"
        onClick={() => {
          active.current = false;
          // Ушёл, не пройдя, — дорожка уроков это запомнит и не будет звать сюда без конца.
          if (!finished) {
            markTried(id);
            sendEvent({
              type: 'interactive_exit',
              interactiveId: id,
              payload: { ...about, seconds: seconds() },
            });
          }
          props.onExit();
        }}
        data-testid="go-home"
      >
        <Icon name="home" size={34} stroke={2.6} />
      </button>
    </div>
  );
}

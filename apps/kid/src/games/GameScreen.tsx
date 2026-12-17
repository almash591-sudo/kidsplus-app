import type { KidPhrases } from '@kidsplus/shared/api';
import type { GameKind, GameSpec } from '@kidsplus/shared/games';
import { gameMaxLevel, MAX_LEVEL, specAtLevel } from '@kidsplus/shared/levels';
import {
  lazy,
  Suspense,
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
import { trail } from './juice';
import { Mascot } from './Mascot';
import './games.css';
import './games-more.css';
import './games-older.css';
import { GAME_INTRO } from '../phrases';
import { memoryHint } from './memoryThemes';
import { IdleHint } from '../ui/IdleHint';
import { fromPayload, useVisit, type From } from '../visit';
import { Icon } from '../ui/icons';

function lazyGame(loader: () => Promise<unknown>): ComponentType<GameProps<GameKind>> {
  return lazy(() =>
    loader().then((c) => ({ default: c as ComponentType<GameProps<GameKind>> })),
  ) as unknown as ComponentType<GameProps<GameKind>>;
}

const LazyMusicChoice = lazyGame(() =>
  import('./music/Choice').then((m) => m.MusicChoice as ComponentType<never>),
);
const LazyLetterGame = lazyGame(() =>
  import('./letters/LetterGame').then((m) => m.LetterGame as ComponentType<never>),
);
const LazyCountGame = lazyGame(() =>
  import('./count/CountGame').then((m) => m.CountGame as ComponentType<never>),
);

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

/** Плагины игр: вид → ленивый компонент (разбивает бандл, ускоряет первый старт на телефоне). */
const GAMES: Record<GameKind, ComponentType<GameProps<GameKind>>> = {
  drawing: lazyGame(() => import('./Drawing').then((m) => m.Drawing as ComponentType<never>)),
  coloring: lazyGame(() => import('./Coloring').then((m) => m.Coloring as ComponentType<never>)),
  sorting: lazyGame(() => import('./Sorting').then((m) => m.Sorting as ComponentType<never>)),
  memory: lazyGame(() => import('./Memory').then((m) => m.Memory as ComponentType<never>)),
  puzzle: lazyGame(() => import('./Puzzle').then((m) => m.Puzzle as ComponentType<never>)),
  tracing: lazyGame(() => import('./Tracing').then((m) => m.Tracing as ComponentType<never>)),
  balloons: lazyGame(() => import('./Balloons').then((m) => m.Balloons as ComponentType<never>)),
  counting: lazyGame(() => import('./Counting').then((m) => m.Counting as ComponentType<never>)),
  maze: lazyGame(() => import('./Maze').then((m) => m.Maze as ComponentType<never>)),
  shadows: lazyGame(() => import('./Shadows').then((m) => m.Shadows as ComponentType<never>)),
  flashlight: lazyGame(() =>
    import('./Flashlight').then((m) => m.Flashlight as ComponentType<never>),
  ),
  moles: lazyGame(() => import('./Moles').then((m) => m.Moles as ComponentType<never>)),
  melody: lazyGame(() => import('./Melody').then((m) => m.Melody as ComponentType<never>)),
  shapes: lazyGame(() => import('./Shapes').then((m) => m.Shapes as ComponentType<never>)),
  odd: lazyGame(() => import('./Odd').then((m) => m.Odd as ComponentType<never>)),
  pattern: lazyGame(() => import('./Pattern').then((m) => m.Pattern as ComponentType<never>)),
  compare: lazyGame(() => import('./Compare').then((m) => m.Compare as ComponentType<never>)),
  arithmetic: lazyGame(() =>
    import('./Arithmetic').then((m) => m.Arithmetic as ComponentType<never>),
  ),
  size: lazyGame(() => import('./Size').then((m) => m.Size as ComponentType<never>)),
  sequence: lazyGame(() => import('./Sequence').then((m) => m.Sequence as ComponentType<never>)),
  word: lazyGame(() => import('./Word').then((m) => m.Word as ComponentType<never>)),
  pitch: LazyMusicChoice,
  loudness: LazyMusicChoice,
  tempo: LazyMusicChoice,
  duration: LazyMusicChoice,
  direction: LazyMusicChoice,
  beats: lazyGame(() => import('./music/Beats').then((m) => m.Beats as ComponentType<never>)),
  rhythm: lazyGame(() => import('./music/Rhythm').then((m) => m.Rhythm as ComponentType<never>)),
  piano: lazyGame(() => import('./music/Piano').then((m) => m.Piano as ComponentType<never>)),
  staff: lazyGame(() => import('./music/Staff').then((m) => m.Staff as ComponentType<never>)),
  song: lazyGame(() => import('./music/Song').then((m) => m.Song as ComponentType<never>)),
  freeze: lazyGame(() => import('./music/Freeze').then((m) => m.Freeze as ComponentType<never>)),
  orchestra: lazyGame(() =>
    import('./music/Orchestra').then((m) => m.Orchestra as ComponentType<never>),
  ),
  letter: LazyLetterGame,
  syllable: LazyLetterGame,
  firstLetter: LazyLetterGame,
  readWord: LazyLetterGame,
  syllableCount: LazyLetterGame,
  soundPlace: LazyLetterGame,
  wordScheme: LazyLetterGame,
  pickWord: LazyLetterGame,
  readPhrase: LazyLetterGame,
  numberHouse: LazyCountGame,
  numberNeighbors: LazyCountGame,
  compareSign: LazyCountGame,
  wordProblem: LazyCountGame,
  clock: lazyGame(() => import('./Clock').then((m) => m.Clock as ComponentType<never>)),
  shop: lazyGame(() => import('./Shop').then((m) => m.Shop as ComponentType<never>)),
  robot: lazyGame(() => import('./Robot').then((m) => m.Robot as ComponentType<never>)),
  space: lazyGame(() => import('./Space').then((m) => m.Space as ComponentType<never>)),
  fishing: lazyGame(() => import('./Fishing').then((m) => m.Fishing as ComponentType<never>)),
  flight: lazyGame(() => import('./Flight').then((m) => m.Flight as ComponentType<never>)),
  builder: lazyGame(() => import('./Builder').then((m) => m.Builder as ComponentType<never>)),
  syllableWord: lazyGame(() =>
    import('./Word').then((m) => m.SyllableWord as ComponentType<never>),
  ),
  riddle: lazyGame(() => import('./Riddle').then((m) => m.RiddleGame as ComponentType<never>)),
  world: lazyGame(() => import('./World').then((m) => m.WorldGame as ComponentType<never>)),
  sudoku: lazyGame(() => import('./Sudoku').then((m) => m.Sudoku as ComponentType<never>)),
  dots: lazyGame(() => import('./Dots').then((m) => m.Dots as ComponentType<never>)),
  tangram: lazyGame(() => import('./Tangram').then((m) => m.Tangram as ComponentType<never>)),
  colorNumbers: lazyGame(() =>
    import('./ColorNumbers').then((m) => m.ColorNumbers as ComponentType<never>),
  ),
  dive: lazyGame(() => import('./Dive').then((m) => m.Dive as ComponentType<never>)),
  rocket: lazyGame(() => import('./Rocket').then((m) => m.Rocket as ComponentType<never>)),
  race: lazyGame(() => import('./Race').then((m) => m.Race as ComponentType<never>)),
  differences: lazyGame(() =>
    import('./Differences').then((m) => m.Differences as ComponentType<never>),
  ),
  paints: lazyGame(() => import('./Paints').then((m) => m.Paints as ComponentType<never>)),
  train: lazyGame(() => import('./Train').then((m) => m.Train as ComponentType<never>)),
  scales: lazyGame(() => import('./Scales').then((m) => m.Scales as ComponentType<never>)),
  gears: lazyGame(() => import('./Gears').then((m) => m.Gears as ComponentType<never>)),
  dress: lazyGame(() => import('./Dress').then((m) => m.Dress as ComponentType<never>)),
  figure: lazyGame(() => import('./Figure').then((m) => m.Figure as ComponentType<never>)),
  bot: lazyGame(() => import('./Bot').then((m) => m.Bot as ComponentType<never>)),
  marble: lazyGame(() => import('./Marble').then((m) => m.Marble as ComponentType<never>)),
  bubbles: lazyGame(() => import('./Bubbles').then((m) => m.Bubbles as ComponentType<never>)),
  seek: lazyGame(() => import('./Seek').then((m) => m.Seek as ComponentType<never>)),
  cuckoo: lazyGame(() => import('./Cuckoo').then((m) => m.Cuckoo as ComponentType<never>)),
  poem: lazyGame(() => import('./Poem').then((m) => m.Poem as ComponentType<never>)),
  book: lazyGame(() => import('./Book').then((m) => m.Book as ComponentType<never>)),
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
    <Suspense fallback={<div className="screen center" data-testid="game-loading" />}>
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
    </Suspense>
  );
}

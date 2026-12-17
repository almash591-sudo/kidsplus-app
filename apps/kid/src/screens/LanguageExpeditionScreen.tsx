import type { Speech } from '@kidsplus/shared/api';
import { useEffect, useMemo, useRef, useState } from 'react';
import { playSequence, stopAudio } from '../audio';
import { fx } from '../fx';
import { Icon } from '../ui/icons';
import {
  LANGUAGE_TRACKS,
  LANGUAGE_TOPICS,
  loadLanguagePack,
  type LanguagePack,
  type LanguagePhrase,
  type LanguageTrackId,
  type LanguageTopic,
  type LanguageWord,
} from './languageExpeditionData';
import './language-expedition.css';

type AdventureLanguage = 'en' | 'zh';
type Phase = 'language' | 'topic' | 'playing' | 'finished';
type Choice = { id: string; emoji: string };
type WordRound = { kind: 'word'; key: string; target: LanguageWord; choices: Choice[] };
type PhraseRound = { kind: 'phrase'; key: string; target: LanguagePhrase; choices: Choice[] };
type Round = WordRound | PhraseRound;

interface CardStat {
  seen: number;
  correct: number;
  wrong: number;
  last: number;
}

interface AdventureProgress {
  migrationVersion: number;
  track: LanguageTrackId;
  levels: Record<AdventureLanguage, number>;
  cards: Record<string, CardStat>;
  recent: string[];
  stars: number;
}

const STORAGE_KEY = 'kidsplus-language-expedition-v1';
const PROGRESS_MIGRATION_VERSION = 35;
const MAX_LANGUAGE_LEVEL = LANGUAGE_TRACKS[2].maxLevel;
const DEFAULT_PROGRESS: AdventureProgress = {
  migrationVersion: PROGRESS_MIGRATION_VERSION,
  track: 'preschool',
  levels: { en: 1, zh: 1 },
  cards: {},
  recent: [],
  stars: 0,
};
const SESSION_SIZE = 8;
const languageSpeech = (text: string, lang: AdventureLanguage): Speech => ({
  text,
  lang,
  audioUrl: null,
});
const russianSpeech = (text: string): Speech => ({ text, lang: 'ru', audioUrl: null });
const shuffle = <T,>(items: readonly T[]): T[] => {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
};
const cardKey = (language: AdventureLanguage, kind: 'word' | 'phrase', id: string) =>
  `${language}:${kind}:${id}`;

function migrateLevel(level: number | undefined, migrationVersion: number) {
  if (level !== undefined && level >= 76 && migrationVersion < PROGRESS_MIGRATION_VERSION)
    return MAX_LANGUAGE_LEVEL;
  if (
    level !== undefined &&
    level >= 18 &&
    level <= 74 &&
    level % 2 === 0 &&
    migrationVersion < (level - 14) / 2
  )
    return MAX_LANGUAGE_LEVEL;
  if (migrationVersion < 29 && level === 72) return 74;
  if (migrationVersion < 28 && level === 70) return 72;
  if (migrationVersion < 27 && level === 68) return 70;
  if (migrationVersion < 26 && level === 66) return 67;
  if (migrationVersion < 25 && level === 64) return 65;
  if (migrationVersion < 24 && level === 62) return 63;
  if (migrationVersion < 23 && level === 60) return 61;
  if (migrationVersion < 22 && level === 58) return 59;
  if (migrationVersion < 21 && level === 56) return 57;
  if (migrationVersion < 20 && level === 54) return 55;
  if (migrationVersion < 19 && level === 52) return 53;
  if (migrationVersion < 18 && level === 50) return 51;
  if (migrationVersion < 17 && level === 48) return 49;
  if (migrationVersion < 16 && level === 46) return 47;
  if (migrationVersion < 15 && level === 44) return 45;
  if (migrationVersion < 14 && level === 42) return 43;
  if (migrationVersion < 13 && level === 40) return 41;
  if (migrationVersion < 12 && level === 38) return 39;
  if (migrationVersion < 11 && level === 36) return 37;
  if (migrationVersion < 10 && level === 34) return 35;
  if (migrationVersion < 9 && level === 32) return 33;
  if (migrationVersion < 8 && level === 30) return 31;
  if (migrationVersion < 7 && level === 28) return 29;
  if (migrationVersion < 6 && level === 26) return 27;
  if (migrationVersion < 5 && level === 24) return 25;
  if (migrationVersion < 4 && level === 22) return 23;
  if (migrationVersion < 3 && level === 20) return 21;
  if (migrationVersion < 2 && level === 18) return 19;
  if (migrationVersion < 2 && level === 11) return 12;
  if (migrationVersion < 2 && level === 9) return 10;
  if (migrationVersion < 2 && level === 7) return 8;
  if (migrationVersion < 2 && (level === 5 || level === 6)) return 7;
  if (migrationVersion < 2 && level === 3) return 4;
  return Math.max(1, Math.min(MAX_LANGUAGE_LEVEL, level ?? 1));
}

function trackForLevel(level: number): LanguageTrackId {
  if (level >= 39) return 'older';
  if (level >= 13) return 'junior';
  return 'preschool';
}

function trackRange(track: LanguageTrackId) {
  return LANGUAGE_TRACKS.find((item) => item.id === track)!;
}

function clampLevel(level: number, track: LanguageTrackId) {
  const { minLevel, maxLevel } = trackRange(track);
  return Math.max(minLevel, Math.min(maxLevel, level));
}

function readProgress(): AdventureProgress {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? 'null',
    ) as Partial<AdventureProgress> | null;
    if (!stored) return DEFAULT_PROGRESS;
    const storedMigrationVersion = stored.migrationVersion ?? 0;
    const levels = {
      // Children who mastered the previous final step meet new phrases immediately.
      en: migrateLevel(stored.levels?.en, storedMigrationVersion),
      zh: migrateLevel(stored.levels?.zh, storedMigrationVersion),
    };
    const inferredTrack = trackForLevel(Math.max(levels.en, levels.zh));
    const savedTrack = LANGUAGE_TRACKS.some((item) => item.id === stored.track)
      ? (stored.track as LanguageTrackId)
      : 'preschool';
    const trackOrder: Record<LanguageTrackId, number> = {
      preschool: 0,
      junior: 1,
      older: 2,
    };
    const track = trackOrder[inferredTrack] > trackOrder[savedTrack] ? inferredTrack : savedTrack;
    return {
      migrationVersion: PROGRESS_MIGRATION_VERSION,
      track,
      levels: {
        en: clampLevel(levels.en, track),
        zh: clampLevel(levels.zh, track),
      },
      cards: stored.cards ?? {},
      recent: stored.recent ?? [],
      stars: stored.stars ?? 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function saveProgress(progress: AdventureProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // The expedition remains playable when browser storage is disabled or full.
  }
}

function weightedSample<T>(
  pool: readonly T[],
  count: number,
  keyOf: (item: T) => string,
  progress: AdventureProgress,
): T[] {
  const remaining = [...pool];
  const selected: T[] = [];
  while (selected.length < count && remaining.length) {
    const weights = remaining.map((item) => {
      const key = keyOf(item);
      const stat = progress.cards[key];
      const recentPenalty = progress.recent.includes(key) ? 0.22 : 1;
      const overdue = stat?.last && Date.now() - stat.last > 7 * 24 * 60 * 60 * 1000 ? 0.8 : 0;
      return Math.max(
        0.18,
        (1.3 + (stat?.wrong ?? 0) * 1.7 - (stat?.correct ?? 0) * 0.22 + overdue) * recentPenalty,
      );
    });
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    let choice = Math.random() * total;
    let index = 0;
    for (; index < weights.length - 1; index++) {
      choice -= weights[index]!;
      if (choice <= 0) break;
    }
    selected.push(remaining.splice(index, 1)[0]!);
  }
  return selected;
}

function makeChoices(
  target: LanguageWord | LanguagePhrase,
  pool: readonly (LanguageWord | LanguagePhrase)[],
  count: number,
): Choice[] {
  const targetEmoji = 'emoji' in target ? target.emoji : target.scene;
  const seen = new Set([targetEmoji]);
  const decoys: Choice[] = [];
  for (const item of shuffle(pool)) {
    const emoji = 'emoji' in item ? item.emoji : item.scene;
    if (item.id === target.id || seen.has(emoji)) continue;
    seen.add(emoji);
    decoys.push({ id: item.id, emoji });
    if (decoys.length === count - 1) break;
  }
  return shuffle([{ id: target.id, emoji: targetEmoji }, ...decoys]);
}

function makeSession(
  pack: LanguagePack,
  topic: LanguageTopic,
  language: AdventureLanguage,
  level: number,
  progress: AdventureProgress,
): Round[] {
  const choiceCount = level === 1 ? 3 : level === 2 ? 4 : 5;
  const availableWords = pack.words.filter((word) => (word.minLevel ?? 1) <= level);
  const wordPool =
    topic === 'mix' ? availableWords : availableWords.filter((word) => word.topic === topic);
  const fallbackWordPool = pack.fallbackWords.filter(
    (word) => topic === 'mix' || word.topic === topic,
  );
  const wordChoicePool =
    new Set(wordPool.map((word) => word.emoji)).size < choiceCount
      ? [...wordPool, ...fallbackWordPool]
      : wordPool;
  const availablePhrases = pack.phrases.filter((phrase) => (phrase.minLevel ?? 2) <= level);
  const phraseChoicePool =
    new Set(availablePhrases.map((phrase) => phrase.scene)).size < choiceCount
      ? [...availablePhrases, ...pack.fallbackPhrases]
      : availablePhrases;
  const phrasePool =
    topic === 'mix'
      ? availablePhrases
      : availablePhrases.filter((phrase) => phrase.topic === topic);
  const desiredPhraseCount = level === 1 ? 0 : level === 2 ? 2 : level >= 5 ? 5 : 3;
  const phraseCount = Math.min(desiredPhraseCount, phrasePool.length);
  const wordCount = SESSION_SIZE - phraseCount;
  const freshAdvancedWords = wordPool
    .filter((word) => word.minLevel && !progress.cards[cardKey(language, 'word', word.id)]?.last)
    .sort((a, b) => (b.minLevel ?? 0) - (a.minLevel ?? 0));
  const featuredWords = freshAdvancedWords.slice(0, wordCount);
  const featuredWordIds = new Set(featuredWords.map((word) => word.id));
  const pendingAdvancedWordIds = new Set(freshAdvancedWords.map((word) => word.id));
  const familiarWords = wordPool.filter(
    (word) => !featuredWordIds.has(word.id) && !pendingAdvancedWordIds.has(word.id),
  );
  const words = [
    ...featuredWords,
    ...weightedSample(
      familiarWords,
      wordCount - featuredWords.length,
      (word) => cardKey(language, 'word', word.id),
      progress,
    ),
  ];
  // Newly introduced stories go first. If there are more fresh stories than this session can hold,
  // leave the rest for the next expedition instead of mixing them behind familiar cards.
  const freshAdvanced = phrasePool
    .filter(
      (phrase) => phrase.minLevel && !progress.cards[cardKey(language, 'phrase', phrase.id)]?.last,
    )
    .sort((a, b) => (b.minLevel ?? 0) - (a.minLevel ?? 0));
  const featuredPhrases = freshAdvanced.slice(0, phraseCount);
  const featuredIds = new Set(featuredPhrases.map((phrase) => phrase.id));
  const pendingAdvancedIds = new Set(freshAdvanced.map((phrase) => phrase.id));
  const familiarPhrases = phrasePool.filter(
    (phrase) => !featuredIds.has(phrase.id) && !pendingAdvancedIds.has(phrase.id),
  );
  const phrases = [
    ...featuredPhrases,
    ...weightedSample(
      familiarPhrases,
      phraseCount - featuredPhrases.length,
      (phrase) => cardKey(language, 'phrase', phrase.id),
      progress,
    ),
  ];
  const rounds: Round[] = [
    ...featuredPhrases.map((target) => ({
      kind: 'phrase' as const,
      key: cardKey(language, 'phrase', target.id),
      target,
      choices: makeChoices(target, phraseChoicePool, choiceCount),
    })),
    ...featuredWords.map((target) => ({
      kind: 'word' as const,
      key: cardKey(language, 'word', target.id),
      target,
      choices: makeChoices(target, wordChoicePool, choiceCount),
    })),
  ];
  const remainingPhrases = phrases.slice(featuredPhrases.length);
  const remainingWords = words.slice(featuredWords.length);
  for (let i = 0; i < Math.max(remainingWords.length, remainingPhrases.length); i++) {
    const word = remainingWords[i];
    if (word)
      rounds.push({
        kind: 'word',
        key: cardKey(language, 'word', word.id),
        target: word,
        choices: makeChoices(word, wordChoicePool, choiceCount),
      });
    const phrase = remainingPhrases[i];
    if (phrase)
      rounds.push({
        kind: 'phrase',
        key: cardKey(language, 'phrase', phrase.id),
        target: phrase,
        choices: makeChoices(phrase, phraseChoicePool, choiceCount),
      });
  }
  return rounds.slice(0, SESSION_SIZE);
}

function targetSpeech(round: Round, language: AdventureLanguage): Speech {
  return languageSpeech(language === 'en' ? round.target.en : round.target.zh, language);
}

function promptSpeech(round: Round, language: AdventureLanguage): Speech[] {
  const instruction =
    round.kind === 'word' ? 'Послушай слово и найди картинку.' : 'Послушай фразу и найди картинку.';
  return [russianSpeech(instruction), targetSpeech(round, language)];
}

function targetMeaning(round: Round, language: AdventureLanguage) {
  const targetText = language === 'en' ? round.target.en : round.target.zh;
  const pinyin = language === 'zh' ? round.target.pinyin : '';
  return { targetText, pinyin, translation: round.target.ru };
}

export function LanguageExpeditionScreen({ onExit }: { onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>('language');
  const [language, setLanguage] = useState<AdventureLanguage>('en');
  const [topic, setTopic] = useState<LanguageTopic>('mix');
  const [progress, setProgress] = useState(readProgress);
  const [languagePack, setLanguagePack] = useState<LanguagePack | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const [packRequest, setPackRequest] = useState(0);
  const [showWords, setShowWords] = useState(false);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [index, setIndex] = useState(0);
  const [wrong, setWrong] = useState<ReadonlySet<string>>(new Set());
  const [mistakesThisRound, setMistakesThisRound] = useState(0);
  const [firstTryCount, setFirstTryCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const [levelAtStart, setLevelAtStart] = useState(1);
  const [result, setResult] = useState<{ nextLevel: number; score: number } | null>(null);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentRoundKey = useRef<string | null>(null);
  const advanceRef = useRef<() => void>(() => undefined);
  const round = rounds[index];
  const activeTopic = LANGUAGE_TOPICS.find((item) => item.id === topic)!;
  const progressLevel = progress.levels[language];
  const selectedTrack = trackRange(progress.track);
  const packReady = languagePack?.track === progress.track;

  useEffect(() => {
    if (phase !== 'topic') return;
    let active = true;
    void loadLanguagePack(progress.track)
      .then((pack) => {
        if (active) setLanguagePack(pack);
      })
      .catch(() => {
        if (active) setPackError('Не удалось загрузить слова. Проверьте соединение и повторите.');
      });
    return () => {
      active = false;
    };
  }, [packRequest, phase, progress.track]);

  useEffect(
    () => () => {
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
      stopAudio();
    },
    [],
  );
  useEffect(() => {
    currentRoundKey.current = round?.key ?? null;
  }, [round]);

  const commitProgress = (update: (previous: AdventureProgress) => AdventureProgress) => {
    setProgress((previous) => {
      const next = update(previous);
      saveProgress(next);
      return next;
    });
  };

  const selectTrack = (track: LanguageTrackId) => {
    setPackError(null);
    commitProgress((previous) => ({
      ...previous,
      track,
      levels: {
        en: clampLevel(previous.levels.en, track),
        zh: clampLevel(previous.levels.zh, track),
      },
    }));
  };

  const begin = (selectedTopic: LanguageTopic) => {
    if (!languagePack || languagePack.track !== progress.track) return;
    const level = clampLevel(progress.levels[language], progress.track);
    const session = makeSession(languagePack, selectedTopic, language, level, progress);
    const firstRound = session[0];
    if (firstRound) void playSequence(promptSpeech(firstRound, language));
    const recent = [...session.map((item) => item.key), ...progress.recent].slice(0, 40);
    commitProgress((previous) => ({ ...previous, recent }));
    setTopic(selectedTopic);
    setRounds(session);
    setLevelAtStart(level);
    setIndex(0);
    setFirstTryCount(0);
    setMistakesThisRound(0);
    setWrong(new Set());
    setSolved(false);
    setPhase('playing');
  };

  const updateCard = (key: string, resultType: 'correct' | 'wrong') => {
    commitProgress((previous) => {
      const before = previous.cards[key] ?? { seen: 0, correct: 0, wrong: 0, last: 0 };
      return {
        ...previous,
        cards: {
          ...previous.cards,
          [key]: {
            seen: before.seen + (resultType === 'correct' ? 1 : 0),
            correct: before.correct + (resultType === 'correct' ? 1 : 0),
            wrong: before.wrong + (resultType === 'wrong' ? 1 : 0),
            last: Date.now(),
          },
        },
      };
    });
  };

  const speakTarget = () => {
    if (round) void playSequence([targetSpeech(round, language)]);
  };

  const choose = (choice: Choice) => {
    if (!round || solved || wrong.has(choice.id)) return;
    if (choice.id !== round.target.id) {
      fx.wrong();
      setWrong((previous) => new Set(previous).add(choice.id));
      setMistakesThisRound((previous) => previous + 1);
      updateCard(round.key, 'wrong');
      void playSequence([russianSpeech('Почти! Послушай ещё раз.'), targetSpeech(round, language)]);
      return;
    }
    fx.success();
    setSolved(true);
    if (mistakesThisRound === 0) setFirstTryCount((previous) => previous + 1);
    updateCard(round.key, 'correct');
    const meaning = targetMeaning(round, language);
    const answeredRoundKey = round.key;
    void playSequence([targetSpeech(round, language), russianSpeech(meaning.translation)]).then(
      () => {
        if (currentRoundKey.current !== answeredRoundKey) return;
        autoAdvanceTimer.current = setTimeout(() => {
          if (currentRoundKey.current === answeredRoundKey) advanceRef.current();
        }, 850);
      },
    );
  };

  const advance = () => {
    if (!round || !solved) return;
    if (autoAdvanceTimer.current) {
      clearTimeout(autoAdvanceTimer.current);
      autoAdvanceTimer.current = null;
    }
    if (index + 1 < rounds.length) {
      const nextRound = rounds[index + 1];
      if (nextRound) void playSequence(promptSpeech(nextRound, language));
      setIndex((previous) => previous + 1);
      setWrong(new Set());
      setMistakesThisRound(0);
      setSolved(false);
      return;
    }
    const nextLevel = clampLevel(
      firstTryCount >= 7 ? levelAtStart + 1 : firstTryCount <= 3 ? levelAtStart - 1 : levelAtStart,
      progress.track,
    );
    commitProgress((previous) => ({
      ...previous,
      levels: { ...previous.levels, [language]: nextLevel },
      stars: previous.stars + firstTryCount,
    }));
    setResult({ nextLevel, score: firstTryCount });
    setPhase('finished');
    fx.sparkle();
    void playSequence([
      russianSpeech('Приключение завершено!'),
      russianSpeech(`${firstTryCount} из ${rounds.length} заданий получилось с первой попытки.`),
      ...(nextLevel > levelAtStart ? [russianSpeech('Открылась новая ступень!')] : []),
    ]);
  };
  useEffect(() => {
    advanceRef.current = advance;
  });

  const pickLanguage = (next: AdventureLanguage) => {
    setLanguage(next);
    setPhase('topic');
    void playSequence([
      russianSpeech(
        next === 'en'
          ? 'Выбирай тему для английского приключения.'
          : 'Выбирай тему для китайского приключения.',
      ),
    ]);
  };

  const shownProgress = useMemo(
    () => (rounds.length ? `${index + 1} из ${rounds.length}` : ''),
    [index, rounds.length],
  );

  return (
    <main
      className="screen language-expedition"
      data-testid="language-expedition"
      data-phase={phase}
    >
      <header className="language-expedition-header">
        <button
          type="button"
          className="language-back"
          aria-label="Выйти из приключения"
          onClick={onExit}
        >
          <Icon name="home" size={28} />
        </button>
        <div>
          <strong>Языковое приключение</strong>
          <span>{progress.stars} звёзд собрано</span>
        </div>
        <span className="language-header-star" aria-hidden="true">
          ⭐
        </span>
      </header>

      {phase === 'language' && (
        <section className="language-start" aria-labelledby="language-start-title">
          <img className="language-guide" src="/playroom/owl-wave.webp" alt="" />
          <h1 id="language-start-title">Куда отправимся?</h1>
          <p>Слушай, смотри и выбирай. Читать не обязательно.</p>
          <div className="language-choice-grid">
            <button type="button" className="language-choice" onClick={() => pickLanguage('en')}>
              <img src="/playroom/book-english.webp" alt="" />
              <span>Английский</span>
              <b lang="en">Let's go!</b>
            </button>
            <button type="button" className="language-choice" onClick={() => pickLanguage('zh')}>
              <img src="/playroom/book-chinese.webp" alt="" />
              <span>Китайский</span>
              <b lang="zh">出发！</b>
            </button>
          </div>
        </section>
      )}

      {phase === 'topic' && (
        <section className="language-topic-picker" aria-labelledby="language-topic-title">
          <div className="language-picker-intro">
            <img
              src={`/playroom/book-${language === 'en' ? 'english' : 'chinese'}-open.webp`}
              alt=""
            />
            <div>
              <p>{language === 'en' ? 'Английский' : 'Китайский'}</p>
              <h1 id="language-topic-title">Выбери мир</h1>
              <span>
                Ступень {progressLevel} из {selectedTrack.maxLevel} ·{' '}
                {progressLevel >= 4
                  ? 'новые истории идут первыми'
                  : 'задания станут сложнее по твоим ответам'}
              </span>
            </div>
          </div>
          <div className="language-track-picker" role="group" aria-label="Возрастная группа">
            {LANGUAGE_TRACKS.map((track) => (
              <button
                type="button"
                key={track.id}
                className="language-track-option"
                aria-pressed={progress.track === track.id}
                onClick={() => selectTrack(track.id)}
              >
                <span aria-hidden="true">{track.emoji}</span>
                <strong>{track.title}</strong>
                <small>
                  Уровни {track.minLevel}–{track.maxLevel}
                </small>
              </button>
            ))}
          </div>
          {!packReady && (
            <div className="language-pack-status" role={packError ? 'alert' : 'status'}>
              {packError ?? 'Загружаем слова…'}
              {packError && (
                <button
                  type="button"
                  onClick={() => {
                    setPackError(null);
                    setPackRequest((value) => value + 1);
                  }}
                >
                  Повторить
                </button>
              )}
            </div>
          )}
          <button
            type="button"
            className="language-word-toggle"
            aria-pressed={showWords}
            onClick={() => setShowWords((value) => !value)}
          >
            {showWords ? 'Слова показываются' : 'Играть без чтения'}
          </button>
          <div className="language-topic-grid">
            {LANGUAGE_TOPICS.map((item) => (
              <button
                type="button"
                key={item.id}
                className="language-topic"
                disabled={!packReady}
                onClick={() => {
                  fx.tap();
                  begin(item.id);
                }}
              >
                <span aria-hidden="true">{item.emoji}</span>
                <b>{item.title}</b>
              </button>
            ))}
          </div>
        </section>
      )}

      {phase === 'playing' && round && (
        <section className="language-game" aria-label="Задание">
          <div className="language-game-top">
            <span className="language-topic-chip">
              {activeTopic.emoji} {activeTopic.title}
            </span>
            <span className="language-level-chip">Ступень {levelAtStart}</span>
            <span className="language-progress-text">{shownProgress}</span>
          </div>
          <div className="language-prompt-card">
            <img src="/playroom/owl.webp" alt="" />
            <div>
              <h1>{round.kind === 'word' ? 'Найди слово' : 'Пойми фразу'}</h1>
              <p>
                {round.kind === 'word' ? 'Послушай и коснись картинки' : 'Послушай целую фразу'}
              </p>
            </div>
            <button
              type="button"
              className="language-listen"
              aria-label="Повторить задание"
              onClick={speakTarget}
            >
              <Icon name="ear" size={28} />
            </button>
          </div>
          <div className={`language-options count-${round.choices.length}`}>
            {round.choices.map((choice) => {
              const isCorrect = choice.id === round.target.id;
              return (
                <button
                  type="button"
                  key={choice.id}
                  className={`language-option${wrong.has(choice.id) ? ' is-wrong' : ''}${solved && isCorrect ? ' is-correct' : ''}`}
                  disabled={solved || wrong.has(choice.id)}
                  onClick={() => choose(choice)}
                  aria-label="Картинка"
                >
                  <span>{choice.emoji}</span>
                </button>
              );
            })}
          </div>
          {solved && (
            <div className="language-answer" role="status">
              <div>
                {showWords && (
                  <>
                    <strong lang={language}>{targetMeaning(round, language).targetText}</strong>
                    {language === 'zh' && (
                      <span className="language-pinyin">
                        {targetMeaning(round, language).pinyin}
                      </span>
                    )}
                  </>
                )}
                <span>{targetMeaning(round, language).translation}</span>
              </div>
              <button type="button" className="language-next" onClick={advance}>
                {index + 1 === rounds.length ? 'Завершить' : 'Дальше'}
                <Icon name="next" size={24} />
              </button>
            </div>
          )}
        </section>
      )}

      {phase === 'finished' && result && (
        <section className="language-finish" aria-labelledby="language-finish-title">
          <img src="/playroom/owl-wave.webp" alt="" />
          <div className="language-treasure" aria-hidden="true">
            🏆
          </div>
          <h1 id="language-finish-title">Приключение пройдено!</h1>
          <p>
            С первой попытки:{' '}
            <b>
              {result.score} из {SESSION_SIZE}
            </b>
          </p>
          <p>
            Твоя ступень:{' '}
            <b>
              {result.nextLevel} из {selectedTrack.maxLevel}
            </b>
          </p>
          <div className="language-finish-actions">
            <button type="button" className="language-next" onClick={() => setPhase('topic')}>
              Ещё экспедиция <Icon name="next" size={24} />
            </button>
            <button type="button" className="language-home" onClick={onExit}>
              В комнату <Icon name="home" size={24} />
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

import type { Game } from '@kidsplus/shared/api';
import {
  BOT_TASK_LABELS,
  BUBBLES_TASK_LABELS,
  SEEK_TASK_LABELS,
  MARBLE_TASK_LABELS,
  CUCKOO_TASK_LABELS,
  DRESS_WEATHER_LABELS,
  FIGURE_SHAPE_LABELS,
  gameIconPath,
  GAME_KINDS,
  GEARS_TASK_LABELS,
  SCALES_TASK_LABELS,
  type GameKind,
  type GameSpec,
} from '@kidsplus/shared/games';
import { bookOf } from '@kidsplus/shared/books';
import { poemOf } from '@kidsplus/shared/poems';
import { SONGS } from '@kidsplus/shared/songs';
import {
  ActionIcon,
  Alert,
  Button,
  Card,
  Group,
  Menu,
  Modal,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { useMutation } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { api } from '../api';
import { BulkBar, BulkFilters, KidPills, SelectMark, useBulk } from '../components/Bulk';
import { GameEditor } from '../components/GameEditor';
import { modals } from '../lib/modals';
import { SUBJECT_LABELS as GAME_CATEGORY_LABELS } from '../lib/subjects';
import { CATEGORY_LABELS } from './DecksPage';
import { keys, queryClient, useGames } from '../queries';

/** Короткое описание параметров игры для родителя. */
export const PIANO_MODE_LABELS = {
  free: 'свободная игра',
  find: 'найди ноту',
  ear: 'узнай на слух',
} as const;

/** Какими показывать буквы в «Найди букву» (этап 56). */
const LETTER_CASE_NOTES = { upper: '', lower: ' · маленькие', mixed: ' · большие и маленькие' };

export function gameSummary(spec: GameSpec): string {
  switch (spec.kind) {
    case 'world':
      return spec.activity
        ? 'Игра в несколько шагов · вопрос в конце'
        : `${spec.notes.length ? `Карточек ${spec.notes.length} · ` : ''}Заданий ${spec.rounds.length}`;
    case 'drawing':
      return spec.stickerIds.length ? `наклеек: ${spec.stickerIds.length}` : 'кисть и краски';
    case 'coloring':
      return spec.tasks ? 'с заданиями «раскрась … цветом»' : 'свободная';
    case 'sorting':
      return `«${spec.prompt}» · предметов: ${spec.items.length}`;
    case 'memory':
      return `пар: ${spec.imageIds.length}`;
    case 'puzzle':
      return `${spec.cols}×${spec.rows}, картинок: ${spec.imageIds.length}`;
    case 'tracing': {
      const what = spec.shapes.length > 6 ? `${spec.shapes.length} фигур` : spec.shapes.join(', ');
      const guides = spec.guides ?? ['dots'];
      return guides.join() === 'dots' ? what : `${what} · ступеней: ${guides.length}`;
    }
    case 'balloons':
      if (spec.letters)
        return `шариков: ${spec.count} · с буквой ${spec.letters.find}${spec.letters.lower ? ' (и маленькой)' : ''}`;
      return `шариков: ${spec.count}${spec.target ? ' · только одного цвета' : ''}`;
    case 'counting':
      return `до ${spec.max} · раундов: ${spec.rounds}`;
    case 'maze':
      return `${spec.size}×${spec.size} · лабиринтов: ${spec.rounds}`;
    case 'shadows':
      return `картинок: ${spec.imageIds.length}, по ${spec.perRound} за раз`;
    case 'flashlight':
      return `спрятано: ${spec.items.length}`;
    case 'moles':
      return `поймать: ${spec.count}${spec.target !== null ? ' · только одного' : ''}`;
    case 'melody':
      return `колокольчиков: ${spec.bells} · мелодия до ${spec.goal} нот`;
    case 'shapes':
      return `фигур: ${spec.shapes.length}${spec.rotate ? ' · с поворотом' : ''}`;
    case 'odd':
    case 'sequence':
      return `раундов: ${spec.rounds.length}`;
    case 'pattern':
      return `${spec.patterns.join(', ')} · раундов: ${spec.rounds}`;
    case 'compare':
      return `${spec.mode === 'numbers' ? 'числа' : 'предметы'} до ${spec.max} · раундов: ${spec.rounds}`;
    case 'arithmetic':
      return `${spec.ops.map((o) => (o === 'plus' ? '+' : '−')).join(' ')} до ${spec.max} · раундов: ${spec.rounds}`;
    case 'size':
      return `по ${spec.count} размера · картинок: ${spec.imageIds.length}`;
    case 'word':
      return spec.words.map((w) => w.word).join(', ');
    case 'pitch':
      return `разница ${spec.gap} полутонов · раундов: ${spec.rounds}`;
    case 'loudness':
    case 'tempo':
    case 'duration':
      return `раундов: ${spec.rounds}`;
    case 'direction':
      return `мелодия из ${spec.notes} нот · раундов: ${spec.rounds}`;
    case 'beats':
      return `до ${spec.max} ударов · раундов: ${spec.rounds}`;
    case 'rhythm':
      return `${spec.beats} ударов${spec.timing ? ' · «та» и «ти-ти»' : ''} · раундов: ${spec.rounds}`;
    case 'piano':
      return `${PIANO_MODE_LABELS[spec.mode]} · нот: ${spec.keys}`;
    case 'staff':
      return `нот: ${spec.keys} · раундов: ${spec.rounds}`;
    case 'song':
      return spec.songs.map((s) => `«${SONGS[s].title}»`).join(', ');
    case 'freeze':
      return `раундов: ${spec.rounds}`;
    case 'orchestra':
      return `зверят: ${spec.players} · раундов: ${spec.rounds}`;
    case 'letter':
      return `${spec.ask ? `ищем ${spec.ask.join(' ')} среди ` : ''}${spec.letters.join(' ')}${LETTER_CASE_NOTES[spec.letterCase ?? 'upper']} · раундов: ${spec.rounds}`;
    case 'syllable':
      return `${spec.syllables.join(', ')} · раундов: ${spec.rounds}`;
    case 'firstLetter':
    case 'readWord':
    case 'syllableCount':
    case 'wordScheme':
      return `${spec.words.map((w) => w.word.toLowerCase()).join(', ')} · раундов: ${spec.rounds}`;
    case 'soundPlace':
      return `звук ${spec.sound}: ${spec.words.map((w) => w.word.toLowerCase()).join(', ')} · раундов: ${spec.rounds}`;
    case 'pickWord':
      return `${spec.items.map((i) => i.word.toLowerCase()).join(', ')} · раундов: ${spec.rounds}`;
    case 'readPhrase':
      return `${spec.items.map((i) => i.text.toLowerCase()).join(', ')} · раундов: ${spec.rounds}`;
    case 'numberHouse':
      return `состав чисел ${spec.numbers.join(', ')} · раундов: ${spec.rounds}`;
    case 'numberNeighbors':
      return `числа ${spec.from}–${spec.to} · раундов: ${spec.rounds}`;
    case 'compareSign':
      return `числа до ${spec.max}${spec.equal ? ' · и «=»' : ''} · раундов: ${spec.rounds}`;
    case 'wordProblem':
      return `задач: ${spec.problems.length} · раундов: ${spec.rounds}`;
    case 'clock':
      return `${spec.half ? 'часы и половины' : 'целые часы'} · раундов: ${spec.rounds}`;
    case 'shop':
      return `цены до ${spec.max} · монетки ${spec.coins.join(', ')} · покупок: ${spec.rounds}`;
    case 'robot':
      return `поле ${spec.size}×${spec.size}, шагов ${spec.steps}${spec.rocks ? ' · с камнями' : ''}`;
    case 'space':
      return `${spec.order === 'letters' ? 'буквы' : spec.step === 2 ? 'цифры через одну' : 'цифры'}, планет: ${spec.count}${spec.reverse ? ' · с конца' : ''} · раундов: ${spec.rounds}`;
    case 'fishing':
      return `${spec.mode === 'letters' ? `буквы (${spec.max})` : spec.mode === 'sums' ? `примеры до ${spec.max}` : `цифры до ${spec.max}`} · рыбок: ${spec.fish} · раундов: ${spec.rounds}`;
    case 'dive':
      return `${{ colors: 'цвета и счёт', numbers: 'цифры до ' + spec.max, mixed: 'цвета и цифры до ' + spec.max }[spec.task]} · заданий: ${spec.rounds}`;
    case 'rocket':
      return `деталей: ${spec.parts}${spec.memory ? ' · по памяти' : ''} · ${{ numbers: 'цифры', sums: 'сложение', letters: 'буквы' }[spec.quiz]} до ${spec.max} · полётов: ${spec.rounds}`;
    case 'poem': {
      const steps = [
        spec.repeat && poemOf(spec.poem).learn.length && 'учим наизусть',
        spec.blanks && '«Договори словечко»',
        spec.questions && 'вопросы',
      ].filter(Boolean);
      return `«${poemOf(spec.poem).title}»${steps.length ? ` · ${steps.join(', ')}` : ' · только послушать'}`;
    }
    case 'book': {
      const b = bookOf(spec.book);
      const chapters = b.chapters.length > 1 ? ` · ${b.chapters.length} глав, по главе в день` : '';
      return `«${b.title}»${chapters} · ${spec.autoTurn ? 'листается сама' : 'листает ребёнок'}${spec.questions ? ' · вопросы' : ''}${spec.readSelf ? ' · прочитай сам' : ''}`;
    }
    case 'paints':
      return `цветов: ${spec.colors.length} · ${{ needed: 'нужные тюбики', primary: 'три тюбика', all: 'четыре тюбика' }[spec.tubes]}${spec.guess ? ' · что получится?' : ''} · предметов: ${spec.rounds}`;
    case 'train':
      return `${{ tickets: 'по билетам', missing: 'потерялся вагон', mixed: 'билеты и потерялся вагон' }[spec.task]} · ${{ dots: 'точки', digits: 'цифры', count: 'посчитать точки' }[spec.look]} до ${Math.max(spec.max, spec.wagons)} · вагонов: ${spec.wagons} · станций: ${spec.rounds}`;
    case 'scales':
      return `${spec.tasks.map((t) => SCALES_TASK_LABELS[t].toLowerCase()).join(', ')} · ${{ cubes: 'кубики', dots: 'точки', digits: 'цифры' }[spec.look]} до ${spec.max} · заданий: ${spec.rounds}`;
    case 'gears':
      return `${spec.tasks.map((t) => GEARS_TASK_LABELS[t].toLowerCase()).join(', ')} · шестерёнок: ${spec.gaps}${spec.sizes ? ' разного размера' : ''} · машин: ${spec.rounds}`;
    case 'dress':
      return `${spec.weathers.map((w) => DRESS_WEATHER_LABELS[w].toLowerCase()).join(', ')} · ${spec.tasks.includes('odd') ? (spec.tasks.includes('dress') ? 'одеть и «что не так?»' : '«что не так?»') : 'одеть'} · вещей: ${spec.items} · заданий: ${spec.rounds}`;
    case 'figure':
      return `${spec.figures.map((f) => FIGURE_SHAPE_LABELS[f].toLowerCase()).join(', ')} · деталей: ${spec.pieces}${spec.turn ? ' · повёрнутые' : ''}${spec.outlines ? '' : ' · только силуэт'} · фигур: ${spec.rounds}`;
    case 'cuckoo':
      return `${spec.tasks.map((t) => CUCKOO_TASK_LABELS[t].toLowerCase()).join(', ')}${spec.half ? ' · с половинами' : ''} · раундов: ${spec.rounds}`;
    case 'marble':
      return `${spec.tasks.map((t) => MARBLE_TASK_LABELS[t].toLowerCase()).join(', ')}${spec.walls ? ` · перегородок: ${spec.walls}` : ''}${spec.pits ? ' · с ямками' : ''} · дощечек: ${spec.rounds}`;
    case 'bubbles':
      return `${spec.tasks.map((t) => BUBBLES_TASK_LABELS[t].toLowerCase()).join(', ')} · пузырей: ${spec.goal}${spec.fast ? ' · быстрее' : ''} · раундов: ${spec.rounds}`;
    case 'seek':
      return `${spec.tasks.map((t) => SEEK_TASK_LABELS[t].toLowerCase()).join(', ')} · зверят: ${spec.animals}${spec.wide ? ' · и за спиной' : ''} · раундов: ${spec.rounds}`;
    case 'bot':
      return `${spec.tasks.map((t) => BOT_TASK_LABELS[t].toLowerCase()).join(', ')} · шагов: ${spec.steps}${spec.turns ? ` · поворотов: ${spec.turns}` : ''}${spec.blocks ? ' · с коробками' : ''} · полей: ${spec.rounds}`;
    case 'differences':
      return `отличий: ${spec.count} · картинок: ${spec.rounds}${spec.hint ? ' · с лупой' : ''}`;
    case 'race':
      return `${{ colors: 'цвета', numbers: 'цифры до ' + spec.max, letters: 'буквы (' + spec.max + ')' }[spec.quiz]} · ворот: ${spec.gates}${spec.rivals ? ' · с соперниками' : ''}`;
    case 'flight':
      return `звёздочек: ${spec.stars} · тучки: ${{ none: 'нет', few: 'немного', many: 'много' }[spec.clouds]}`;
    case 'builder':
      return `башня из ${spec.height}, деталей ${spec.blocks}${spec.hide ? ' · по памяти' : ''} · башен: ${spec.rounds}`;
    case 'syllableWord':
      return spec.words.map((w) => w.word.toLowerCase()).join(', ');
    case 'riddle':
      return `загадок: ${spec.riddles.length} (${spec.riddles.map((r) => r.name).join(', ')}) · за игру: ${spec.rounds}`;
    case 'sudoku':
      return `поле ${spec.size}×${spec.size}, пустых ${spec.blanks} · полей: ${spec.rounds}`;
    case 'dots':
    case 'colorNumbers':
      return `картинок: ${spec.pictures.length}${spec.hint ? ' · с подсказкой' : ''}`;
    case 'tangram':
      return `фигур: ${spec.figures.length}${spec.outline ? ' · с контурами деталей' : ''}`;
  }
}

/** Глиняный значок игры — тот же, что у ребёнка на плитке (этап 35). */
function GameIcon({ kind }: { kind: GameKind }) {
  return <img className="game-icon" src={gameIconPath(kind)} alt="" />;
}

/** Игры (п. 5.6 ТЗ): кому какую показывать. У ребёнка они — в разделе «Игры». */
export function GamesPage() {
  const games = useGames();
  /** Открытый редактор: null — закрыт, 'new' — новая игра. */
  const [editing, setEditing] = useState<Game | 'new' | null>(null);
  // Этап 33: фильтры «есть у / нет у», раздел, выбор многих сразу.
  const withSubject = useMemo(
    () => games.data?.map((g) => ({ ...g, subject: g.category as string })),
    [games.data],
  );
  const b = useBulk(withSubject);

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: keys.games });
    void queryClient.invalidateQueries({ queryKey: ['child-items'] });
  };
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/parent/games/${id}`),
    onSuccess: refresh,
  });
  const addWorld = useMutation({
    mutationFn: () => api.post<{ added: number }>('/parent/games/world-library', {}),
    onSuccess: () => {
      b.setSubject('general');
      refresh();
    },
  });

  return (
    <Stack>
      <h1 className="page-title">Игры</h1>
      <Group gap="xs" wrap="nowrap" align="center">
        <Text size="sm" c="dimmed" style={{ flex: 1 }}>
          Касание имени — показать или скрыть игру у ребёнка.
        </Text>
        <Button radius="xl" onClick={() => setEditing('new')}>
          + Игра
        </Button>
      </Group>
      <Button
        variant="light"
        radius="xl"
        loading={addWorld.isPending}
        onClick={() => addWorld.mutate()}
      >
        Добавить уроки общеобразования
      </Button>
      <Text size="sm" c="dimmed">
        Новые уроки об устройстве мира, безопасности, учёбе, общении и цифровой грамотности появятся
        у детей в начале списка. Уже назначенные материалы сохранят свой порядок после них.
      </Text>
      {addWorld.isSuccess && (
        <Alert color="teal" role="status">
          {addWorld.data.added
            ? `В библиотеку добавлено уроков — ${addWorld.data.added}. `
            : 'Уроки уже в библиотеке. '}
          Новый блок назначен детям и стоит перед прежними материалами.
        </Alert>
      )}
      {addWorld.isError && (
        <Alert color="red" role="alert">
          Не удалось добавить уроки. Попробуйте ещё раз.
        </Alert>
      )}
      {!!games.data?.length && (
        <BulkFilters search bulk={b} subjects={GAME_CATEGORY_LABELS} shown={b.filtered} />
      )}
      <Card padding={0}>
        <Stack gap={0} className="grouped decks">
          {games.data?.length === 0 && (
            <div className="attention-row">
              <Text c="dimmed">Игр пока нет.</Text>
            </div>
          )}
          {b.filtered.map((g) =>
            b.selecting ? (
              <UnstyledButton
                key={g.id}
                className="attention-row"
                onClick={() => b.toggle(g.id)}
                aria-pressed={b.selected.has(g.id)}
                data-testid="select-row"
              >
                <SelectMark checked={b.selected.has(g.id)} />
                <span className="deck-thumb" aria-hidden>
                  <GameIcon kind={g.spec.kind} />
                </span>
                <Stack gap={0} style={{ flex: 1, minWidth: 0 }}>
                  <Text fw={600} truncate>
                    {g.title}
                  </Text>
                  <Text size="xs" c="dimmed" truncate>
                    {GAME_KINDS[g.spec.kind]}
                  </Text>
                </Stack>
              </UnstyledButton>
            ) : (
              <div key={g.id} className="attention-row">
                <span className="deck-thumb" aria-hidden>
                  <GameIcon kind={g.spec.kind} />
                </span>
                <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
                  <UnstyledButton onClick={() => setEditing(g)} style={{ minWidth: 0 }}>
                    <Text fw={600} truncate>
                      {g.title}
                    </Text>
                    <Text size="xs" c="dimmed" truncate>
                      {GAME_KINDS[g.spec.kind]}
                      {g.category !== 'games' ? ` · ${CATEGORY_LABELS[g.category]}` : ''} ·{' '}
                      {gameSummary(g.spec)}
                    </Text>
                  </UnstyledButton>
                  <KidPills kind="interactive" item={g} />
                </Stack>
                <Menu position="bottom-end" withinPortal>
                  <Menu.Target>
                    <ActionIcon variant="subtle" color="gray" aria-label="Действия">
                      ⋯
                    </ActionIcon>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item onClick={() => setEditing(g)}>Изменить</Menu.Item>
                    <Menu.Item
                      color="red"
                      onClick={() =>
                        modals.confirm({
                          title: 'Удалить игру?',
                          message: `«${g.title}» пропадёт у детей.`,
                          confirmLabel: 'Удалить',
                          onConfirm: () => remove.mutate(g.id),
                        })
                      }
                    >
                      Удалить
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </div>
            ),
          )}
        </Stack>
      </Card>
      {b.selecting && <div className="bulk-space" />}
      <BulkBar bulk={b} kind="interactive" />
      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Новая игра' : 'Игра'}
        size="lg"
      >
        {editing !== null && (
          <GameEditor game={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
        )}
      </Modal>
    </Stack>
  );
}

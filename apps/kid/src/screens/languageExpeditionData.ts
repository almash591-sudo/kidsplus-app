export interface LanguageWord {
  id: string;
  topic: Exclude<LanguageTopic, 'mix'>;
  emoji: string;
  ru: string;
  en: string;
  zh: string;
  pinyin: string;
  minLevel?: number;
}

export interface LanguagePhrase {
  id: string;
  topic: Exclude<LanguageTopic, 'mix'>;
  scene: string;
  ru: string;
  en: string;
  zh: string;
  pinyin: string;
  minLevel?: number;
}

export const LANGUAGE_TOPICS = [
  { id: 'mix', title: 'Всё вперемешку', emoji: '🌈' },
  { id: 'animals', title: 'Звери', emoji: '🐾' },
  { id: 'food', title: 'Еда', emoji: '🍎' },
  { id: 'home', title: 'Дом', emoji: '🏠' },
  { id: 'nature', title: 'Природа', emoji: '🌦️' },
  { id: 'city', title: 'Город', emoji: '🚂' },
  { id: 'actions', title: 'Действия', emoji: '🏃' },
  { id: 'space', title: 'Космос и техника', emoji: '🚀' },
  { id: 'school', title: 'Школа и друзья', emoji: '🎒' },
] as const;

export type LanguageTopic = (typeof LANGUAGE_TOPICS)[number]['id'];

export const LANGUAGE_TRACKS = [
  { id: 'preschool', title: 'Малыши 2–6', emoji: '🧸', minLevel: 1, maxLevel: 12 },
  { id: 'junior', title: 'Школа 6–9', emoji: '🎒', minLevel: 13, maxLevel: 38 },
  { id: 'older', title: 'Старшие 9–12', emoji: '🚀', minLevel: 39, maxLevel: 76 },
] as const;

export type LanguageTrackId = (typeof LANGUAGE_TRACKS)[number]['id'];

interface LanguagePackData {
  words: LanguageWord[];
  phrases: LanguagePhrase[];
}

export interface LanguagePack extends LanguagePackData {
  track: LanguageTrackId;
  fallbackWords: readonly LanguageWord[];
  fallbackPhrases: readonly LanguagePhrase[];
}

const languagePackCache = new Map<LanguageTrackId, Promise<LanguagePackData>>();

function fetchLanguagePack(track: LanguageTrackId): Promise<LanguagePackData> {
  const cached = languagePackCache.get(track);
  if (cached) return cached;

  const request = fetch('/language-packs/' + track + '.json')
    .then((response) => {
      if (!response.ok) throw new Error('Could not load language pack: ' + track);
      return response.json() as Promise<LanguagePackData>;
    })
    .catch((error: unknown) => {
      languagePackCache.delete(track);
      throw error;
    });
  languagePackCache.set(track, request);
  return request;
}

export async function loadLanguagePack(track: LanguageTrackId): Promise<LanguagePack> {
  const primary = await fetchLanguagePack(track);
  const fallback = track === 'preschool' ? null : await fetchLanguagePack('preschool');
  return {
    ...primary,
    track,
    fallbackWords: fallback?.words ?? [],
    fallbackPhrases: fallback?.phrases ?? [],
  };
}

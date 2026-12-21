import ENGLISH_TERMS from "./dictionary.json";
import MINIGAME_TERMS from "features/portal/minigame/i18n/dictionaryMinigame.json";
import { MINIGAME_TRANSLATION_NAMESPACE, type TranslationKeys } from "./types";

import britishFlag from "assets/sfts/flags/british_flag.webp";
import usaFlag from "assets/sfts/flags/usa_flag.webp";
import brazilFlag from "assets/sfts/flags/brazil_flag.webp";
import portugalFlag from "assets/sfts/flags/portugal_flag.webp";
import franceFlag from "assets/sfts/flags/france_flag.webp";
import turkeyFlag from "assets/sfts/flags/turkey_flag.webp";
import chinaFlag from "assets/sfts/flags/china_flag.webp";
import russiaFlag from "assets/sfts/flags/russia_flag.webp";
import spainFlag from "assets/sfts/flags/spain_flag.webp";
import italyFlag from "assets/sfts/flags/italy_flag.webp";
import germanFlag from "assets/sfts/flags/germany_flag.webp";
import indonesiaFlag from "assets/sfts/flags/indonesia_flag.webp";
import japaneseFlag from "assets/sfts/flags/japan_flag.webp";
import vietnamFlag from "assets/sfts/flags/vietnam_flag.webp";

export type LanguageCode =
  | "en"
  | "es"
  | "de"
  | "fr"
  | "id"
  | "ja"
  | "pt-BR"
  | "tr"
  | "vi"
  | "zh-CN"
  | "ru"
  | "it";

export type TranslationResource = Partial<Record<TranslationKeys, string>>;

type MinigameTerms = Partial<Record<keyof typeof MINIGAME_TERMS, string>>;

// Minigame terms (src/features/portal/minigame/i18n) use project-agnostic
// keys; they are concatenated with the main dictionary under the fixed
// "minigame." namespace so they never collide with game keys.
// English lives in dictionaryMinigame.json and each other language in its own
// `<language>.json` next to it. `yarn translate` does not cover them; a term a
// language lacks falls back to "en".
const withMinigameTerms = (
  terms: TranslationResource,
  minigameTerms: MinigameTerms,
): TranslationResource => {
  const translation: TranslationResource = { ...terms };

  Object.entries(minigameTerms).forEach(([key, value]) => {
    translation[`${MINIGAME_TRANSLATION_NAMESPACE}.${key}` as TranslationKeys] =
      value;
  });

  return translation;
};

interface LanguageDetails {
  languageName: string;
  languageImage: string[];
  imageAlt: string[]; // Used for the image alt, won't be shown in game
}

export const LANGUAGE_DETAILS: Record<LanguageCode, LanguageDetails> = {
  en: {
    languageName: "English",
    languageImage: [britishFlag, usaFlag],
    imageAlt: ["United Kingdom Flag", "United States of America Flag"],
  },
  de: {
    languageName: "Deutsch",
    languageImage: [germanFlag],
    imageAlt: ["Germany Flag"],
  },
  es: {
    languageName: "Español",
    languageImage: [spainFlag],
    imageAlt: ["Spain Flag"],
  },
  fr: {
    languageName: "Français",
    languageImage: [franceFlag],
    imageAlt: ["France Flag"],
  },
  id: {
    languageName: "Indonesian",
    languageImage: [indonesiaFlag],
    imageAlt: ["Indonesia Flag"],
  },
  it: {
    languageName: "Italiano",
    languageImage: [italyFlag],
    imageAlt: ["Italy Flag"],
  },
  ja: {
    languageName: "日本語",
    languageImage: [japaneseFlag],
    imageAlt: ["Japan Flag"],
  },
  "pt-BR": {
    languageName: "Português",
    languageImage: [brazilFlag, portugalFlag],
    imageAlt: ["Brazil Flag", "Portugual Flag"],
  },
  ru: {
    languageName: "Русский",
    languageImage: [russiaFlag],
    imageAlt: ["Russia Flag"],
  },
  tr: {
    languageName: "Türkçe",
    languageImage: [turkeyFlag],
    imageAlt: ["Turkey Flag"],
  },
  vi: {
    languageName: "Tiếng Việt",
    languageImage: [vietnamFlag],
    imageAlt: ["Vietnam Flag"],
  },
  "zh-CN": {
    languageName: "简体中文",
    languageImage: [chinaFlag],
    imageAlt: ["China Flag"],
  },
};

/**
 * Only English is bundled: it is the fallback for every missing key, and the
 * other locales are ~700 KB of JSON each. Those are code-split and loaded on
 * demand by `lib/i18n` (see `loadLanguage`). Keep these chunks out of the
 * HTML modulepreload list (vite.config.ts `shouldPreload`).
 */
export const resources: Partial<
  Record<LanguageCode, { translation: TranslationResource }>
> = {
  en: { translation: withMinigameTerms(ENGLISH_TERMS, MINIGAME_TERMS) },
};

type LazyLanguageCode = Exclude<LanguageCode, "en">;

const loadTerms = async (
  terms: Promise<{ default: TranslationResource }>,
  minigameTerms: Promise<{ default: MinigameTerms }>,
): Promise<{ default: TranslationResource }> => {
  const [game, minigame] = await Promise.all([terms, minigameTerms]);

  return { default: withMinigameTerms(game.default, minigame.default) };
};

export const LANGUAGE_LOADERS: Record<
  LazyLanguageCode,
  () => Promise<{ default: TranslationResource }>
> = {
  de: () =>
    loadTerms(
      import("./de.json"),
      import("features/portal/minigame/i18n/de.json"),
    ),
  es: () =>
    loadTerms(
      import("./es.json"),
      import("features/portal/minigame/i18n/es.json"),
    ),
  fr: () =>
    loadTerms(
      import("./fr.json"),
      import("features/portal/minigame/i18n/fr.json"),
    ),
  id: () =>
    loadTerms(
      import("./id.json"),
      import("features/portal/minigame/i18n/id.json"),
    ),
  it: () =>
    loadTerms(
      import("./it.json"),
      import("features/portal/minigame/i18n/it.json"),
    ),
  ja: () =>
    loadTerms(
      import("./ja.json"),
      import("features/portal/minigame/i18n/ja.json"),
    ),
  "pt-BR": () =>
    loadTerms(
      import("./pt-BR.json"),
      import("features/portal/minigame/i18n/pt-BR.json"),
    ),
  ru: () =>
    loadTerms(
      import("./ru.json"),
      import("features/portal/minigame/i18n/ru.json"),
    ),
  tr: () =>
    loadTerms(
      import("./tr.json"),
      import("features/portal/minigame/i18n/tr.json"),
    ),
  vi: () =>
    loadTerms(
      import("./vi.json"),
      import("features/portal/minigame/i18n/vi.json"),
    ),
  "zh-CN": () =>
    loadTerms(
      import("./zh-CN.json"),
      import("features/portal/minigame/i18n/zh-CN.json"),
    ),
};

export const isLanguageCode = (value: unknown): value is LanguageCode =>
  typeof value === "string" &&
  Object.prototype.hasOwnProperty.call(LANGUAGE_DETAILS, value);

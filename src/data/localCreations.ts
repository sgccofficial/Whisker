import { EXPERIENCE_TEMPLATES, ExperienceTemplate } from './catalogue';
import { DECK_REGISTRY } from './decks';
import { loadSavedExperience } from './experienceContent';
import {
  getDeckConfigStorageKey,
  getDeckProgressStorageKey,
  loadDeckInstances,
  loadDeckState,
  removeDeckInstance,
} from './deckStorage';
import { QUIZ_REGISTRY } from './quizzes';
import {
  getQuizConfigKey,
  getQuizProgressKey,
  loadQuizConfig,
  loadQuizInstances,
  removeQuizInstance,
} from './quizStorage';
import {
  getLetterConfigKey,
  getLetterProgressKey,
  getOpenWhenConfigKey,
  getOpenWhenProgressKey,
  loadLetterConfig,
  loadLetterInstances,
  loadOpenWhenConfig,
  loadOpenWhenInstances,
  removeLetterInstance,
  removeOpenWhenInstance,
} from './letterStorage';
import {
  getScrapbookConfigKey,
  getScrapbookProgressKey,
  loadScrapbookConfig,
  loadScrapbookInstances,
  removeScrapbookInstance,
} from './scrapbookStorage';
import {
  getGiftBoxConfigKey,
  getGiftBoxProgressKey,
  getReasonsConfigKey,
  getReasonsProgressKey,
  loadGiftBoxConfig,
  loadGiftBoxInstances,
  loadReasonsConfig,
  loadReasonsInstances,
  removeGiftBoxInstance,
  removeReasonsInstance,
} from './surpriseStorage';
import { OCCASION_CARD_DEFAULTS, isOccasionCardId } from './occasionCards';
import {
  getOccasionCardConfigKey,
  getOccasionCardProgressKey,
  loadOccasionCardConfig,
  loadOccasionCardInstances,
  removeOccasionCardInstance,
} from './occasionCardStorage';

const BEST_FRIEND_CARD_STORAGE_KEY = 'whisker_experience_v1';
const LOCAL_CREATION_TITLES_KEY = 'whisker_local_creation_titles_v1';

function loadLocalCreationTitleOverrides(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(LOCAL_CREATION_TITLES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function saveLocalCreationTitleOverrides(map: Record<string, string>): void {
  try {
    window.localStorage.setItem(LOCAL_CREATION_TITLES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota issues
  }
}

export function renameLocalCreation(itemId: string, nextTitle: string): string {
  const cleanTitle = nextTitle.trim().slice(0, 160);
  if (!cleanTitle) {
    throw new Error('Title cannot be empty.');
  }
  const overrides = loadLocalCreationTitleOverrides();
  overrides[itemId] = cleanTitle;
  saveLocalCreationTitleOverrides(overrides);
  return cleanTitle;
}

export interface LocalCreationItem {
  id: string;
  template: ExperienceTemplate;
  title: string;
  subtitle: string;
  metaLabel: string;
  storageKey: string;
  secondaryStorageKey?: string;
  deckStorageId?: string;
  cleanup?: () => void;
}

function hasLocalKey(key: string): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    return Boolean(raw && raw.trim().length > 0);
  } catch {
    return false;
  }
}

/**
 * Reads all experiences currently customized and stored locally on this device
 * across Cards, Decks, Quizzes, Letters, Scrapbooks, and Surprises.
 */
export function loadLocalCreations(): LocalCreationItem[] {
  const items: LocalCreationItem[] = [];

  try {
    // 1. Best Friend Card
    if (hasLocalKey(BEST_FRIEND_CARD_STORAGE_KEY)) {
      const tpl = EXPERIENCE_TEMPLATES.find((t) => t.id === 'best-friend-card');
      if (tpl) {
        const saved = loadSavedExperience();
        const photoCount = saved.photos.filter((p) => Boolean(p.src)).length;
        items.push({
          id: 'local-best-friend-card',
          template: tpl,
          title: saved.envelopeLabel?.trim() || tpl.name,
          subtitle: saved.friendLabel?.trim() || tpl.shortDescription,
          metaLabel: `Card · ${photoCount} ${photoCount === 1 ? 'photo' : 'photos'} · Saved locally`,
          storageKey: BEST_FRIEND_CARD_STORAGE_KEY,
        });
      }
    }

    // 2. Occasion Cards (copies + base drafts)
    for (const inst of loadOccasionCardInstances()) {
      if (!isOccasionCardId(inst.templateId)) continue;
      const tpl = EXPERIENCE_TEMPLATES.find((t) => t.id === inst.templateId);
      const key = getOccasionCardConfigKey(inst.instanceId);
      if (!tpl || !hasLocalKey(key)) continue;
      const saved = loadOccasionCardConfig(inst.templateId, inst.instanceId);
      items.push({
        id: `local-ocard-copy-${inst.instanceId}`,
        template: tpl,
        title: saved.headline.trim() || tpl.name,
        subtitle: saved.eyebrow.trim() || 'Your fresh copy · Local only',
        metaLabel: 'Card copy · Saved locally',
        storageKey: key,
        secondaryStorageKey: getOccasionCardProgressKey(inst.instanceId),
        deckStorageId: inst.instanceId,
        cleanup: () => removeOccasionCardInstance(inst.instanceId),
      });
    }
    for (const cardId of Object.keys(OCCASION_CARD_DEFAULTS)) {
      if (!isOccasionCardId(cardId)) continue;
      const key = getOccasionCardConfigKey(cardId);
      if (!hasLocalKey(key)) continue;
      const tpl = EXPERIENCE_TEMPLATES.find((t) => t.id === cardId);
      if (!tpl) continue;
      const saved = loadOccasionCardConfig(cardId);
      items.push({
        id: `local-ocard-${cardId}`,
        template: tpl,
        title: saved.headline.trim() || tpl.name,
        subtitle: saved.eyebrow.trim() || tpl.shortDescription,
        metaLabel: 'Card · Saved locally',
        storageKey: key,
        secondaryStorageKey: getOccasionCardProgressKey(cardId),
        deckStorageId: cardId,
      });
    }

    // 3. Decks (copies + base drafts)
    for (const instance of loadDeckInstances()) {
      const deck = DECK_REGISTRY[instance.templateDeckId];
      if (!deck) continue;
      const key = getDeckConfigStorageKey(instance.instanceId);
      if (!hasLocalKey(key)) continue;
      const template = EXPERIENCE_TEMPLATES.find((t) => t.id === deck.id);
      if (!template) continue;
      const saved = loadDeckState(deck, instance.instanceId);
      items.push({
        id: `local-deck-copy-${instance.instanceId}`,
        template,
        title: saved.title.trim() || template.name,
        subtitle: saved.recipientNote.trim() || 'Your fresh copy · Local only',
        metaLabel: `Deck copy · ${saved.cards.length} ${saved.cards.length === 1 ? 'card' : 'cards'} · Saved locally`,
        storageKey: key,
        secondaryStorageKey: getDeckProgressStorageKey(instance.instanceId),
        deckStorageId: instance.instanceId,
        cleanup: () => removeDeckInstance(instance.instanceId),
      });
    }
    for (const deck of Object.values(DECK_REGISTRY)) {
      const key = getDeckConfigStorageKey(deck.id);
      if (!hasLocalKey(key)) continue;
      const template = EXPERIENCE_TEMPLATES.find((t) => t.id === deck.id);
      if (!template) continue;
      const saved = loadDeckState(deck);
      items.push({
        id: `local-deck-${deck.id}`,
        template,
        title: saved.title.trim() || template.name,
        subtitle: saved.recipientNote.trim() || deck.subtitle,
        metaLabel: `Deck · ${saved.cards.length} ${saved.cards.length === 1 ? 'card' : 'cards'} · Saved locally`,
        storageKey: key,
        secondaryStorageKey: getDeckProgressStorageKey(deck.id),
        deckStorageId: deck.id,
      });
    }

    // 4. Quizzes (copies + base drafts)
    for (const inst of loadQuizInstances()) {
      const quiz = QUIZ_REGISTRY[inst.templateId];
      const tpl = EXPERIENCE_TEMPLATES.find((t) => t.id === inst.templateId);
      const key = getQuizConfigKey(inst.instanceId);
      if (!quiz || !tpl || !hasLocalKey(key)) continue;
      const saved = loadQuizConfig(quiz, inst.instanceId);
      items.push({
        id: `local-quiz-copy-${inst.instanceId}`,
        template: tpl,
        title: saved.title.trim() || tpl.name,
        subtitle: 'Your fresh copy · Local only',
        metaLabel: `Quiz copy · ${saved.questions.length} questions · Saved locally`,
        storageKey: key,
        secondaryStorageKey: getQuizProgressKey(inst.instanceId),
        deckStorageId: inst.instanceId,
        cleanup: () => removeQuizInstance(inst.instanceId),
      });
    }
    for (const quiz of Object.values(QUIZ_REGISTRY)) {
      const key = getQuizConfigKey(quiz.id);
      if (!hasLocalKey(key)) continue;
      const tpl = EXPERIENCE_TEMPLATES.find((t) => t.id === quiz.id);
      if (!tpl) continue;
      const saved = loadQuizConfig(quiz);
      items.push({
        id: `local-quiz-${quiz.id}`,
        template: tpl,
        title: saved.title.trim() || tpl.name,
        subtitle: saved.subtitle.trim() || tpl.shortDescription,
        metaLabel: `Quiz · ${saved.questions.length} questions · Saved locally`,
        storageKey: key,
        secondaryStorageKey: getQuizProgressKey(quiz.id),
        deckStorageId: quiz.id,
      });
    }

    // 5. Letters (Open When + A Letter for You)
    const openWhenTpl = EXPERIENCE_TEMPLATES.find((t) => t.id === 'open-when');
    if (openWhenTpl) {
      for (const inst of loadOpenWhenInstances()) {
        const key = getOpenWhenConfigKey(inst.instanceId);
        if (!hasLocalKey(key)) continue;
        const saved = loadOpenWhenConfig(inst.instanceId);
        items.push({
          id: `local-ow-copy-${inst.instanceId}`,
          template: openWhenTpl,
          title: saved.title.trim() || openWhenTpl.name,
          subtitle: 'Your fresh copy · Local only',
          metaLabel: `Letters copy · ${saved.envelopes.length} envelopes · Saved locally`,
          storageKey: key,
          secondaryStorageKey: getOpenWhenProgressKey(inst.instanceId),
          deckStorageId: inst.instanceId,
          cleanup: () => removeOpenWhenInstance(inst.instanceId),
        });
      }
      if (hasLocalKey(getOpenWhenConfigKey('open-when'))) {
        const saved = loadOpenWhenConfig('open-when');
        items.push({
          id: 'local-open-when',
          template: openWhenTpl,
          title: saved.title.trim() || openWhenTpl.name,
          subtitle: saved.subtitle.trim() || openWhenTpl.shortDescription,
          metaLabel: `Letters · ${saved.envelopes.length} envelopes · Saved locally`,
          storageKey: getOpenWhenConfigKey('open-when'),
          secondaryStorageKey: getOpenWhenProgressKey('open-when'),
          deckStorageId: 'open-when',
        });
      }
    }

    const letterTpl = EXPERIENCE_TEMPLATES.find((t) => t.id === 'a-letter-for-you');
    if (letterTpl) {
      for (const inst of loadLetterInstances()) {
        const key = getLetterConfigKey(inst.instanceId);
        if (!hasLocalKey(key)) continue;
        const saved = loadLetterConfig(inst.instanceId);
        items.push({
          id: `local-letter-copy-${inst.instanceId}`,
          template: letterTpl,
          title: saved.envelopeLabel.trim() || letterTpl.name,
          subtitle: saved.toLabel.trim() || 'Your fresh copy · Local only',
          metaLabel: 'Letter copy · Saved locally',
          storageKey: key,
          secondaryStorageKey: getLetterProgressKey(inst.instanceId),
          deckStorageId: inst.instanceId,
          cleanup: () => removeLetterInstance(inst.instanceId),
        });
      }
      if (hasLocalKey(getLetterConfigKey('a-letter-for-you'))) {
        const saved = loadLetterConfig('a-letter-for-you');
        items.push({
          id: 'local-letter-for-you',
          template: letterTpl,
          title: saved.envelopeLabel.trim() || letterTpl.name,
          subtitle: saved.toLabel.trim() || letterTpl.shortDescription,
          metaLabel: 'Letter · Saved locally',
          storageKey: getLetterConfigKey('a-letter-for-you'),
          secondaryStorageKey: getLetterProgressKey('a-letter-for-you'),
          deckStorageId: 'a-letter-for-you',
        });
      }
    }

    // 6. Scrapbooks
    const sbTpl = EXPERIENCE_TEMPLATES.find((t) => t.id === 'our-memories');
    if (sbTpl) {
      for (const inst of loadScrapbookInstances()) {
        const key = getScrapbookConfigKey(inst.instanceId);
        if (!hasLocalKey(key)) continue;
        const saved = loadScrapbookConfig(inst.instanceId);
        items.push({
          id: `local-sb-copy-${inst.instanceId}`,
          template: sbTpl,
          title: saved.title.trim() || sbTpl.name,
          subtitle: 'Your fresh copy · Local only',
          metaLabel: `Scrapbook copy · ${saved.pages.length} pages · Saved locally`,
          storageKey: key,
          secondaryStorageKey: getScrapbookProgressKey(inst.instanceId),
          deckStorageId: inst.instanceId,
          cleanup: () => removeScrapbookInstance(inst.instanceId),
        });
      }
      if (hasLocalKey(getScrapbookConfigKey('our-memories'))) {
        const saved = loadScrapbookConfig('our-memories');
        items.push({
          id: 'local-our-memories',
          template: sbTpl,
          title: saved.title.trim() || sbTpl.name,
          subtitle: saved.subtitle.trim() || sbTpl.shortDescription,
          metaLabel: `Scrapbook · ${saved.pages.length} pages · Saved locally`,
          storageKey: getScrapbookConfigKey('our-memories'),
          secondaryStorageKey: getScrapbookProgressKey('our-memories'),
          deckStorageId: 'our-memories',
        });
      }
    }

    // 7. Surprises (Reasons + Gift Box)
    const reasonsTpl = EXPERIENCE_TEMPLATES.find((t) => t.id === 'reasons-why-youre-special');
    if (reasonsTpl) {
      for (const inst of loadReasonsInstances()) {
        const key = getReasonsConfigKey(inst.instanceId);
        if (!hasLocalKey(key)) continue;
        const saved = loadReasonsConfig(inst.instanceId);
        items.push({
          id: `local-rs-copy-${inst.instanceId}`,
          template: reasonsTpl,
          title: saved.title.trim() || reasonsTpl.name,
          subtitle: 'Your fresh copy · Local only',
          metaLabel: `Surprise copy · ${saved.slips.length} slips · Saved locally`,
          storageKey: key,
          secondaryStorageKey: getReasonsProgressKey(inst.instanceId),
          deckStorageId: inst.instanceId,
          cleanup: () => removeReasonsInstance(inst.instanceId),
        });
      }
      if (hasLocalKey(getReasonsConfigKey('reasons-why-youre-special'))) {
        const saved = loadReasonsConfig('reasons-why-youre-special');
        items.push({
          id: 'local-reasons',
          template: reasonsTpl,
          title: saved.title.trim() || reasonsTpl.name,
          subtitle: saved.subtitle.trim() || reasonsTpl.shortDescription,
          metaLabel: `Surprise · ${saved.slips.length} slips · Saved locally`,
          storageKey: getReasonsConfigKey('reasons-why-youre-special'),
          secondaryStorageKey: getReasonsProgressKey('reasons-why-youre-special'),
          deckStorageId: 'reasons-why-youre-special',
        });
      }
    }

    const boxTpl = EXPERIENCE_TEMPLATES.find((t) => t.id === 'mystery-gift-box');
    if (boxTpl) {
      for (const inst of loadGiftBoxInstances()) {
        const key = getGiftBoxConfigKey(inst.instanceId);
        if (!hasLocalKey(key)) continue;
        const saved = loadGiftBoxConfig(inst.instanceId);
        items.push({
          id: `local-gb-copy-${inst.instanceId}`,
          template: boxTpl,
          title: saved.title.trim() || boxTpl.name,
          subtitle: 'Your fresh copy · Local only',
          metaLabel: `Gift box copy · ${saved.layers.length} layers · Saved locally`,
          storageKey: key,
          secondaryStorageKey: getGiftBoxProgressKey(inst.instanceId),
          deckStorageId: inst.instanceId,
          cleanup: () => removeGiftBoxInstance(inst.instanceId),
        });
      }
      if (hasLocalKey(getGiftBoxConfigKey('mystery-gift-box'))) {
        const saved = loadGiftBoxConfig('mystery-gift-box');
        items.push({
          id: 'local-gift-box',
          template: boxTpl,
          title: saved.title.trim() || boxTpl.name,
          subtitle: saved.subtitle.trim() || boxTpl.shortDescription,
          metaLabel: `Gift box · ${saved.layers.length} layers · Saved locally`,
          storageKey: getGiftBoxConfigKey('mystery-gift-box'),
          secondaryStorageKey: getGiftBoxProgressKey('mystery-gift-box'),
          deckStorageId: 'mystery-gift-box',
        });
      }
    }
  } catch {
    // Ignore restricted storage access
  }

  const titleOverrides = loadLocalCreationTitleOverrides();
  return items.map((item) => {
    const override = titleOverrides[item.id]?.trim();
    return override ? { ...item, title: override } : item;
  });
}

/**
 * Clears a locally saved draft or copy from this browser.
 */
export function removeLocalCreation(item: LocalCreationItem): void {
  try {
    window.localStorage.removeItem(item.storageKey);
    if (item.secondaryStorageKey) {
      window.localStorage.removeItem(item.secondaryStorageKey);
    }
    const overrides = loadLocalCreationTitleOverrides();
    if (item.id in overrides) {
      delete overrides[item.id];
      saveLocalCreationTitleOverrides(overrides);
    }
    if (item.cleanup) {
      item.cleanup();
    }
  } catch {
    // Ignore storage removal failure
  }
}

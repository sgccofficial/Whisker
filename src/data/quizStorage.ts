import { TapeTone, isValidTapeTone } from './palettes';
import { QuizQuestion, QuizTemplate } from './quizzes';
import {
  ExperienceInstanceRecord,
  appendInstanceRecord,
  generateInstanceId,
  loadInstanceRegistry,
  removeInstanceRecord,
  safeReadJson,
  safeRemoveKey,
  safeWriteJson,
} from './instanceStorage';

export const QUIZ_INSTANCES_KEY = 'whisker_quiz_instances_v1';

export interface SavedQuizConfig {
  title: string;
  eyebrow: string;
  subtitle: string;
  recipientNote: string;
  completionHeading: string;
  completionMessage: string;
  defaultTone: TapeTone;
  questions: QuizQuestion[];
}

export interface QuizProgress {
  answers: Record<string, number>;
  currentIndex: number;
  completed: boolean;
}

export function getQuizConfigKey(storageId: string): string {
  return `whisker_quiz_cfg_${storageId}`;
}

export function getQuizProgressKey(storageId: string): string {
  return `whisker_quiz_prog_${storageId}`;
}

export function buildDefaultQuizConfig(template: QuizTemplate): SavedQuizConfig {
  return {
    title: template.title,
    eyebrow: template.eyebrow,
    subtitle: template.subtitle,
    recipientNote: template.recipientNote,
    completionHeading: template.completionHeading,
    completionMessage: template.completionMessage,
    defaultTone: template.defaultTone,
    questions: template.questions.map((q) => ({ ...q, options: [...q.options] })),
  };
}

export function loadQuizInstances(): ExperienceInstanceRecord[] {
  return loadInstanceRegistry(QUIZ_INSTANCES_KEY);
}

export function createFreshQuizInstance(template: QuizTemplate): string {
  const instanceId = generateInstanceId('quiz-copy', template.id);
  appendInstanceRecord(QUIZ_INSTANCES_KEY, {
    instanceId,
    templateId: template.id,
    createdAt: Date.now(),
  });
  saveQuizConfig(instanceId, buildDefaultQuizConfig(template));
  saveQuizProgress(instanceId, { answers: {}, currentIndex: 0, completed: false });
  return instanceId;
}

export function removeQuizInstance(instanceId: string): void {
  removeInstanceRecord(QUIZ_INSTANCES_KEY, instanceId);
  safeRemoveKey(getQuizConfigKey(instanceId));
  safeRemoveKey(getQuizProgressKey(instanceId));
}

function sanitizeQuestion(raw: unknown, fallbackTone: TapeTone, idx: number): QuizQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const q = raw as Partial<QuizQuestion>;
  const options = Array.isArray(q.options)
    ? q.options.filter((opt): opt is string => typeof opt === 'string')
    : [];
  const safeOptions = options.length >= 2 ? options : ['Option A', 'Option B'];
  const correctIndex =
    typeof q.correctIndex === 'number' &&
    q.correctIndex >= 0 &&
    q.correctIndex < safeOptions.length
      ? q.correctIndex
      : 0;
  return {
    id: typeof q.id === 'string' && q.id.trim() ? q.id : `q-${idx + 1}`,
    category: typeof q.category === 'string' ? q.category : 'QUESTION',
    prompt: typeof q.prompt === 'string' ? q.prompt : 'Add your question',
    options: safeOptions,
    correctIndex,
    note: typeof q.note === 'string' ? q.note : '',
    tone: isValidTapeTone(q.tone) ? q.tone : fallbackTone,
  };
}

export function loadQuizConfig(
  template: QuizTemplate,
  storageId: string = template.id
): SavedQuizConfig {
  const fallback = buildDefaultQuizConfig(template);
  const parsed = safeReadJson<Partial<SavedQuizConfig>>(getQuizConfigKey(storageId));
  if (!parsed) return fallback;

  const defaultTone = isValidTapeTone(parsed.defaultTone)
    ? parsed.defaultTone
    : fallback.defaultTone;
  const questions = Array.isArray(parsed.questions)
    ? parsed.questions
        .map((q, i) => sanitizeQuestion(q, defaultTone, i))
        .filter((q): q is QuizQuestion => Boolean(q))
    : fallback.questions;

  return {
    title: typeof parsed.title === 'string' ? parsed.title : fallback.title,
    eyebrow: typeof parsed.eyebrow === 'string' ? parsed.eyebrow : fallback.eyebrow,
    subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle : fallback.subtitle,
    recipientNote:
      typeof parsed.recipientNote === 'string' ? parsed.recipientNote : fallback.recipientNote,
    completionHeading:
      typeof parsed.completionHeading === 'string'
        ? parsed.completionHeading
        : fallback.completionHeading,
    completionMessage:
      typeof parsed.completionMessage === 'string'
        ? parsed.completionMessage
        : fallback.completionMessage,
    defaultTone,
    questions: questions.length > 0 ? questions : fallback.questions,
  };
}

export function saveQuizConfig(storageId: string, config: SavedQuizConfig): void {
  safeWriteJson(getQuizConfigKey(storageId), config);
}

export function loadQuizProgress(storageId: string): QuizProgress {
  const parsed = safeReadJson<Partial<QuizProgress>>(getQuizProgressKey(storageId));
  if (!parsed) {
    return { answers: {}, currentIndex: 0, completed: false };
  }
  const answers: Record<string, number> = {};
  if (parsed.answers && typeof parsed.answers === 'object') {
    for (const [k, v] of Object.entries(parsed.answers)) {
      if (typeof v === 'number' && Number.isInteger(v) && v >= 0) {
        answers[k] = v;
      }
    }
  }
  return {
    answers,
    currentIndex:
      typeof parsed.currentIndex === 'number' && parsed.currentIndex >= 0
        ? parsed.currentIndex
        : 0,
    completed: Boolean(parsed.completed),
  };
}

export function saveQuizProgress(storageId: string, progress: QuizProgress): void {
  safeWriteJson(getQuizProgressKey(storageId), progress);
}

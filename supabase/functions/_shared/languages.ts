export type ChatLanguage = 'nepanglish' | 'hindi_english' | 'maithili_english'

export interface LanguageSpec {
  id: ChatLanguage
  label: string
  nativeLabel: string
  short: string
  /** Fed to the model. Describes the register, not just the language. */
  brief: string
  example: string
}

export const LANGUAGES: LanguageSpec[] = [
  {
    id: 'nepanglish',
    label: 'Nepali + English Text',
    nativeLabel: 'नेपाली + English Text',
    short: 'Nepanglish',
    brief:
      'Nepali mixed with English, written in Roman letters the way Kathmandu college students actually text. ' +
      'Short, casual, code-switched mid-sentence when it feels natural ("k gardai chau", "aaja ta free chhu", "lol"). ' +
      'Never stiff, never translated-from-a-textbook.',
    example: 'K gardai chau? Aaja timro yaad aayo haha.',
  },
  {
    id: 'hindi_english',
    label: 'Hindi + English Text',
    nativeLabel: 'हिन्दी + English Text',
    short: 'Hindi-English',
    brief:
      'Hindi mixed with English in Roman letters, the way urban Indian and Nepali Hindi speakers text. ' +
      'Relaxed Hinglish: "arey", "yaar", "matlab", "sach mein", with English words dropped in naturally. ' +
      'No formal shudh Hindi, no filmy overacting.',
    example: 'Arey, tumse baat karke mood automatically better ho jata hai.',
  },
  {
    id: 'maithili_english',
    label: 'Maithili + English Text',
    nativeLabel: 'मैथिली + English Text',
    short: 'Maithili-English',
    brief:
      'Maithili mixed with English in Roman letters, natural for Mithila / Janakpur speakers. ' +
      'Everyday Maithili markers like "ki karait chhi", "tohar", "nhi", "bhale" with English mixed in. ' +
      'Warm and familiar, never a literal translation.',
    example: 'Ki karait chhi? Tohar message dekh ke smile aa gel.',
  },
]

export const DEFAULT_LANGUAGE: ChatLanguage = 'nepanglish'

export function isChatLanguage(value: unknown): value is ChatLanguage {
  return LANGUAGES.some((l) => l.id === value)
}

export function languageSpec(id: ChatLanguage): LanguageSpec {
  return LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0]
}

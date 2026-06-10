import { getItem, setItem } from "../local-storage"
import type { TipFeedback, TipPreferences, TipAction } from "../types"

const FEEDBACK_KEY = "tipFeedbacks"
const PREFERENCES_KEY = "tipPreferences"

const DEFAULT_PREFERENCES: TipPreferences = {
  dismissed: [],
  irrelevant: [],
  lastShown: {}
}

export const TipsRepository = {
  getFeedbacks: (): TipFeedback[] => getItem<TipFeedback[]>(FEEDBACK_KEY, []),
  saveFeedback: (fb: TipFeedback): TipFeedback => {
    const list = TipsRepository.getFeedbacks()
    list.push(fb)
    setItem(FEEDBACK_KEY, list)
    return fb
  },
  getPreferences: (): TipPreferences => getItem<TipPreferences>(PREFERENCES_KEY, DEFAULT_PREFERENCES),
  savePreferences: (prefs: TipPreferences): TipPreferences => {
    setItem(PREFERENCES_KEY, prefs)
    return prefs
  },
  dismissTemporarily: (id: string): void => {
    const prefs = TipsRepository.getPreferences()
    if (!prefs.dismissed.includes(id)) {
      prefs.dismissed.push(id)
    }
    TipsRepository.savePreferences(prefs)
  },
  markIrrelevant: (id: string): void => {
    const prefs = TipsRepository.getPreferences()
    if (!prefs.irrelevant.includes(id)) {
      prefs.irrelevant.push(id)
    }
    TipsRepository.savePreferences(prefs)
  },
  setLastShown: (id: string, ts: number): void => {
    const prefs = TipsRepository.getPreferences()
    prefs.lastShown[id] = ts
    TipsRepository.savePreferences(prefs)
  }
}

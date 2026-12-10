import { CHALLENGE_CARDS, VOUCHER_TEMPLATES } from './challengesAndVouchers'
import { DRAWING_PROMPTS } from './drawingPrompts'
import { SCENARIO_CARDS } from './scenarioCards'
import { SPECTRUM_PROMPTS } from './spectrumPrompts'
import { TELEPATHY_CARDS } from './telepathyCards'
import type {
  ChallengeCard,
  CustomCard,
  DrawingPrompt,
  ScenarioCard,
  SpectrumPrompt,
  TelepathyCard,
  VoucherTemplate,
} from '../types'

export {
  TELEPATHY_CARDS,
  SPECTRUM_PROMPTS,
  DRAWING_PROMPTS,
  SCENARIO_CARDS,
  CHALLENGE_CARDS,
  VOUCHER_TEMPLATES,
}

export function mergeCustomCards(customCards: readonly CustomCard[]) {
  const customTelepathy: TelepathyCard[] = []
  const customSpectrum: SpectrumPrompt[] = []
  const customDrawing: DrawingPrompt[] = []
  const customScenario: ScenarioCard[] = []
  const customChallenge: ChallengeCard[] = []
  const customVoucher: VoucherTemplate[] = []

  for (const item of customCards) {
    if (item.kind === 'telepathy') {
      customTelepathy.push({ ...(item.payload as Omit<TelepathyCard, 'id'>), id: item.id, isCustom: true })
    } else if (item.kind === 'spectrum') {
      customSpectrum.push({ ...(item.payload as Omit<SpectrumPrompt, 'id'>), id: item.id, isCustom: true })
    } else if (item.kind === 'drawing') {
      customDrawing.push({ ...(item.payload as Omit<DrawingPrompt, 'id'>), id: item.id, isCustom: true })
    } else if (item.kind === 'scenario') {
      customScenario.push({ ...(item.payload as Omit<ScenarioCard, 'id'>), id: item.id, isCustom: true })
    } else if (item.kind === 'challenge') {
      customChallenge.push({ ...(item.payload as Omit<ChallengeCard, 'id'>), id: item.id, isCustom: true })
    } else if (item.kind === 'voucher') {
      customVoucher.push({ ...(item.payload as Omit<VoucherTemplate, 'id'>), id: item.id, isCustom: true })
    }
  }

  return {
    telepathy: [...customTelepathy, ...TELEPATHY_CARDS],
    spectrum: [...customSpectrum, ...SPECTRUM_PROMPTS],
    drawing: [...customDrawing, ...DRAWING_PROMPTS],
    scenario: [...customScenario, ...SCENARIO_CARDS],
    challenge: [...customChallenge, ...CHALLENGE_CARDS],
    voucher: [...customVoucher, ...VOUCHER_TEMPLATES],
  }
}

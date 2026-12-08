import type { GameMeta } from '../../types'
import { GameIllustration } from './GameIllustration'
import { ModalFrame } from './ModalFrame'

export function RuleModal({ game, onClose, rotation = 0 }: {
  game: GameMeta
  onClose: () => void
  rotation?: 0 | 180
}) {
  return <ModalFrame titleId="rule-title" rotation={rotation} onClose={onClose}>
    <header className="rule-heading">
      <span className="game-art" data-category={game.category}><GameIllustration id={game.id} /></span>
      <div><p className="minor-label">10 秒规则卡</p><h2 id="rule-title">{game.name}</h2></div>
    </header>
    <ol className="rule-list">{game.ruleCard.rules.map((rule) => <li key={rule}>{rule}</li>)}</ol>
    <p className="rule-tip"><strong>小贴士</strong> {game.ruleCard.tip}</p>
    <p className="rule-victory"><strong>胜负条件</strong> {game.ruleCard.victory}</p>
  </ModalFrame>
}

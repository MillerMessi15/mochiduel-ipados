import type { AIDifficulty, ColorThemeId, LayoutPosture, MascotId, PlayMode } from '../types'

export const mascots: Record<MascotId, string> = {
  bear: '软糖熊', cat: '麻薯猫', rabbit: '奶盖兔',
  shiba: '柴犬团子', chick: '布丁鸡', cloud: '草莓云',
}
export const themes: Record<ColorThemeId, { name: string; shape: string }> = {
  strawberry: { name: '草莓奶昔粉', shape: '★' },
  mint: { name: '薄荷气泡蓝', shape: '●' },
  peach: { name: '蜜桃乌龙橘', shape: '▲' },
  taro: { name: '香芋慕斯紫', shape: '◆' },
  lemon: { name: '奶油柠檬黄', shape: '✿' },
}
export const difficultyLabels: Record<AIDifficulty, string> = {
  easy: '萌新', medium: '进阶', hard: '高手',
}
export const postureLabels: Record<LayoutPosture, string> = {
  'face-to-face': '面对面', 'side-by-side': '并排',
}
export const modeLabels: Record<PlayMode, string> = {
  pvp: '双人对战', ai: '单人 vs AI',
}

import { create } from 'zustand'
import { sampleRecommended, type RecommendedItem } from '../data/recommendedWardrobe'

export interface OwnedItem {
  id: string
  name: string
  category: string
  color?: string
  emoji: string
}

interface WardrobeState {
  ownedItems: OwnedItem[]
  /** 当前展示的推荐单品（刷新后变更） */
  displayedRecommended: RecommendedItem[]
  addItem: (item: Omit<OwnedItem, 'id'>) => void
  removeItem: (id: string) => void
  hasItem: (name: string) => boolean
  getOwnedItemNames: () => Set<string>
  /** 刷新推荐衣橱 - 随机抽取新一批推荐单品 */
  refreshRecommended: () => void
}

const DEFAULT_OWNED: OwnedItem[] = [
  { id: '1', name: '白衬衫', category: '上衣', color: '白色', emoji: '👕' },
  { id: '2', name: '卡其休闲裤', category: '下装', color: '卡其色', emoji: '👖' },
  { id: '3', name: '藏青西装外套', category: '外套', color: '藏青', emoji: '🧥' },
]

export const useWardrobeStore = create<WardrobeState>((set, get) => ({
  ownedItems: DEFAULT_OWNED,
  displayedRecommended: sampleRecommended(12),
  addItem: (item) =>
    set((s) => ({
      ownedItems: [
        ...s.ownedItems,
        { ...item, id: `own-${Date.now()}` },
      ],
    })),
  removeItem: (id) =>
    set((s) => ({
      ownedItems: s.ownedItems.filter((i) => i.id !== id),
    })),
  hasItem: (name) => get().ownedItems.some((i) => i.name === name),
  getOwnedItemNames: () => new Set(get().ownedItems.map((i) => i.name)),
  refreshRecommended: () =>
    set({ displayedRecommended: sampleRecommended(12) }),
}))

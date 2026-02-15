/**
 * ClosetAI 核心类型定义
 */

export type WardrobeCategory = 'top' | 'bottom' | 'outerwear' | 'shoes' | 'accessory'

export interface WardrobeItem {
  id: string
  userId: string
  imageUrl: string
  category: WardrobeCategory
  color?: string
  season?: string
  occasion?: string[]
  createdAt: string
}

export interface OutfitItem {
  itemId: string
  role: 'top' | 'bottom' | 'outerwear' | 'shoes' | 'accessory'
}

export interface Outfit {
  id: string
  userId: string
  items: OutfitItem[]
  occasion: string
  reason?: string
  createdAt: string
}

export type Occasion = 'commute' | 'casual' | 'date' | 'sport' | 'formal'

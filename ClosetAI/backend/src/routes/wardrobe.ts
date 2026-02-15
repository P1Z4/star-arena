import { Router } from 'express'

export const wardrobeRouter = Router()

// GET /api/wardrobe - 获取用户衣橱（待实现）
wardrobeRouter.get('/', (_, res) => {
  res.json({ items: [], message: 'Wardrobe API - P0 待实现' })
})

// POST /api/wardrobe - 添加衣物（待实现）
wardrobeRouter.post('/', (_, res) => {
  res.status(201).json({ id: 'placeholder', message: 'Add item - P0 待实现' })
})

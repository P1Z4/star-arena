import { Router } from 'express'

export const outfitRouter = Router()

// POST /api/outfit/recommend - 获取搭配推荐（待实现）
outfitRouter.post('/recommend', (_, res) => {
  res.json({
    outfits: [],
    message: 'Outfit recommend API - P0 待实现',
  })
})

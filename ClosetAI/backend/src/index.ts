import express from 'express'
import cors from 'cors'
import { wardrobeRouter } from './routes/wardrobe'
import { outfitRouter } from './routes/outfit'

const app = express()
const PORT = process.env.PORT ?? 4000

app.use(cors())
app.use(express.json())

app.get('/api/health', (_, res) => {
  res.json({ status: 'ok', service: 'closetai-api', version: '0.1.0' })
})

app.use('/api/wardrobe', wardrobeRouter)
app.use('/api/outfit', outfitRouter)

app.listen(PORT, () => {
  console.log(`ClosetAI API running at http://localhost:${PORT}`)
})

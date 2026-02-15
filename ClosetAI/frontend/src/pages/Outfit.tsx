import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useWardrobeStore } from '../store/wardrobeStore'
import { RECOMMENDED_WARDROBE_POOL } from '../data/recommendedWardrobe'
import { ClosetImage } from '../components/ClosetImage'

interface OutfitItemDisplay {
  id: string
  name: string
  role: string
  emoji: string
  owned: boolean
  imageUrl?: string
  shoppingLinks?: { taobao: string; jd: string }
}

const REASONS: Record<string, string> = {
  default: '简约利落的组合，适合多种场合。',
  casual: '休闲舒适的搭配，轻松日常。',
  formal: '正式得体，适合商务场合。',
}

function pickOutfit(
  _ownedNames: Set<string>,
  onlyOwned: boolean
): { items: OutfitItemDisplay[]; reason: string } {
  const owned = useWardrobeStore.getState().ownedItems
  const allOwned: OutfitItemDisplay[] = owned.map((i) => ({
    id: i.id,
    name: i.name,
    role: i.category,
    emoji: i.emoji,
    owned: true,
  }))
  const recommended: OutfitItemDisplay[] = RECOMMENDED_WARDROBE_POOL.map((i) => ({
    id: i.id,
    name: i.name,
    role: i.category,
    emoji: i.emoji,
    owned: false,
    imageUrl: i.imageUrl,
    shoppingLinks: { taobao: i.taobaoSearch, jd: i.jdSearch },
  }))

  const pool = onlyOwned ? allOwned : [...allOwned, ...recommended]

  const tops = pool.filter((i) => ['上衣', 'top'].includes(i.role))
  const topsSafe = tops.length ? tops : pool.slice(0, 1)
  const bottoms = pool.filter((i) => ['下装', 'bottom'].includes(i.role))
  const bottomsSafe = bottoms.length ? bottoms : pool.slice(0, 1)
  const shoes = pool.filter((i) => i.role === '鞋')
  const outer = pool.filter((i) => i.role === '外套')

  const top = topsSafe[Math.floor(Math.random() * topsSafe.length)]
  const bottom = bottomsSafe[Math.floor(Math.random() * bottomsSafe.length)]
  const shoe = shoes.length ? shoes[Math.floor(Math.random() * shoes.length)] : null
  const out = outer.length ? outer[Math.floor(Math.random() * outer.length)] : null

  const items: OutfitItemDisplay[] = [top, bottom]
  if (out) items.push(out)
  if (shoe) items.push(shoe)

  const hasUnowned = items.some((i) => !i.owned)
  const reason = hasUnowned
    ? `${items.map((i) => i.name).join(' + ')} 的组合。其中${items.filter((i) => !i.owned).map((i) => `「${i.name}」`).join('、')}为推荐单品，点击可前往购买。`
    : REASONS.default

  return { items, reason }
}

export function Outfit() {
  const navigate = useNavigate()
  const { ownedItems, getOwnedItemNames } = useWardrobeStore()
  const [occasionInput, setOccasionInput] = useState('')
  const [onlyOwned, setOnlyOwned] = useState(false)
  const [outfit, setOutfit] = useState<{
    occasion: string
    items: OutfitItemDisplay[]
    reason: string
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [showShopModal, setShowShopModal] = useState<OutfitItemDisplay | null>(null)

  const handleShareToCommunity = () => {
    if (!outfit) return
    navigate('/community', {
      state: {
        shareOutfit: {
          occasion: outfit.occasion,
          content: `AI 推荐的${outfit.occasion}穿搭：${outfit.items.map((i) => i.name).join(' + ')}。${outfit.reason}`,
          items: outfit.items.map((i) => i.emoji),
        },
      },
    })
  }

  const handleGenerate = () => {
    if (!occasionInput.trim()) return
    setLoading(true)
    setTimeout(() => {
      const ownedNames = getOwnedItemNames()
      if (onlyOwned && ownedItems.length < 2) {
        setOutfit({
          occasion: occasionInput.trim(),
          items: ownedItems.slice(0, 2).map((i) => ({ ...i, role: i.category, owned: true })),
          reason: '衣橱单品较少，建议多添加几件以获得更多搭配方案。',
        })
      } else {
        const { items, reason } = pickOutfit(ownedNames, onlyOwned)
        setOutfit({
          occasion: occasionInput.trim(),
          items,
          reason,
        })
      }
      setLoading(false)
    }, 1200)
  }

  return (
    <div className="min-h-screen bg-closet-cream pb-20">
      <header className="bg-closet-cream border-b border-closet-sand px-4 py-6 max-w-2xl mx-auto">
        <h1 className="font-serif text-2xl font-semibold text-closet-charcoal">今日搭配</h1>
        <p className="mt-1 text-closet-stone text-sm">输入场合或心情，AI 为你生成穿搭方案</p>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <section>
          <h2 className="text-sm font-medium text-closet-stone mb-3">场合 / 心情 / 主题</h2>
          <input
            type="text"
            value={occasionInput}
            onChange={(e) => setOccasionInput(e.target.value)}
            placeholder="如：通勤、周末慵懒、约会、运动、面试、阴雨天、复古风..."
            className="w-full px-4 py-3 rounded-xl border border-closet-sand bg-white placeholder:text-closet-stone/60 focus:border-closet-primary outline-none"
          />
        </section>

        <section className="mt-6">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyOwned}
              onChange={(e) => setOnlyOwned(e.target.checked)}
              className="w-4 h-4 rounded border-closet-sand text-closet-primary focus:ring-closet-primary"
            />
            <span className="text-sm text-closet-charcoal">只要已有穿搭</span>
          </label>
          <p className="mt-1 text-xs text-closet-stone">开启后仅从你的衣橱中搭配，不含推荐单品</p>
        </section>

        <div className="mt-8">
          <button
            onClick={handleGenerate}
            disabled={!occasionInput.trim() || loading}
            className="w-full py-4 rounded-xl bg-closet-primary text-white font-medium hover:bg-closet-primaryDark disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="animate-spin">⟳</span> AI 正在搭配...
              </>
            ) : (
              <>✨ 生成搭配方案</>
            )}
          </button>
        </div>

        {outfit && !loading && (
          <section className="mt-8 p-6 bg-white rounded-2xl border border-closet-sand shadow-sm">
            <h3 className="font-serif text-lg font-semibold text-closet-charcoal">
              {outfit.occasion} · 方案 1
              {outfit.items.some((i) => !i.owned) && (
                <span className="ml-2 text-xs font-normal text-closet-primary bg-closet-primary/10 px-2 py-0.5 rounded-full">
                  含推荐单品
                </span>
              )}
            </h3>
            <div className="flex gap-3 mt-4 overflow-x-auto pb-2">
              {outfit.items.map((item, i) => (
                <div
                  key={i}
                  className={`flex-shrink-0 w-24 rounded-xl overflow-hidden flex flex-col cursor-pointer transition ${
                    item.owned
                      ? 'bg-closet-sand'
                      : 'bg-closet-primary/10 border-2 border-dashed border-closet-primary/50 hover:border-closet-primary'
                  }`}
                  style={{ height: 120 }}
                  onClick={() => !item.owned && item.shoppingLinks && setShowShopModal(item)}
                >
                  <div className="w-full flex-1 overflow-hidden min-h-[60px] bg-closet-sand/30">
                    <ClosetImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackEmoji={item.emoji}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-1.5 bg-white/90 text-center">
                    <span className="text-xs text-closet-charcoal truncate block">{item.name}</span>
                    {!item.owned && (
                      <span className="text-[10px] text-closet-primary font-medium">待购 · 点击</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-closet-stone text-sm leading-relaxed">
              「{outfit.reason}」
            </p>
            <div className="mt-6 flex gap-3">
              <button className="flex-1 py-2 rounded-full border border-closet-sand text-closet-charcoal text-sm font-medium hover:bg-closet-sand/50 transition">
                ♥ 收藏
              </button>
              <button
                onClick={handleShareToCommunity}
                className="flex-1 py-2 rounded-full bg-closet-primary text-white text-sm font-medium hover:bg-closet-primaryDark transition"
              >
                📤 分享到社区
              </button>
            </div>
          </section>
        )}

        {!outfit && !loading && occasionInput.trim() && (
          <p className="mt-4 text-center text-closet-stone text-sm">
            点击上方按钮，获取 AI 搭配方案
          </p>
        )}
      </main>

      {showShopModal && showShopModal.shoppingLinks && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
          onClick={() => setShowShopModal(null)}
        >
          <div
            className="w-full max-w-sm bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-square w-full overflow-hidden bg-closet-sand/30">
              <ClosetImage
                src={showShopModal.imageUrl}
                alt={showShopModal.name}
                fallbackEmoji={showShopModal.emoji}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6">
            <h3 className="font-serif text-lg font-semibold text-closet-charcoal">{showShopModal.name}</h3>
            <p className="text-sm text-closet-stone mt-1">选择平台前往购买</p>
            <div className="mt-6 space-y-3">
              <a
                href={showShopModal.shoppingLinks.taobao}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-closet-sand hover:border-closet-primary hover:bg-closet-cream transition"
              >
                <span className="font-medium">淘宝 / 天猫</span>
                <span className="text-closet-primary text-sm">去购买 →</span>
              </a>
              <a
                href={showShopModal.shoppingLinks.jd}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-closet-sand hover:border-closet-primary hover:bg-closet-cream transition"
              >
                <span className="font-medium">京东</span>
                <span className="text-closet-primary text-sm">去购买 →</span>
              </a>
            </div>
            <button
              onClick={() => setShowShopModal(null)}
              className="w-full mt-4 py-2 rounded-full border border-closet-sand text-closet-stone"
            >
              取消
            </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

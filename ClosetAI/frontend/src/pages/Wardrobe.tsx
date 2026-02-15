import { useState } from 'react'
import { useWardrobeStore } from '../store/wardrobeStore'
import { ClosetImage } from '../components/ClosetImage'

const CATEGORIES = ['全部', '上衣', '下装', '外套', '鞋', '配饰'] as const

const CATEGORY_EMOJI: Record<string, string> = {
  上衣: '👕',
  下装: '👖',
  外套: '🧥',
  鞋: '👟',
  配饰: '👜',
}

export function Wardrobe() {
  const { ownedItems, addItem, displayedRecommended, refreshRecommended } = useWardrobeStore()
  const [category, setCategory] = useState<string>('全部')
  const [tab, setTab] = useState<'mine' | 'recommended'>('mine')
  const [showAddModal, setShowAddModal] = useState(false)
  const [showShopModal, setShowShopModal] = useState<typeof displayedRecommended[0] | null>(null)

  const filteredOwned =
    category === '全部'
      ? ownedItems
      : ownedItems.filter((i) => i.category === category)

  const filteredRecommended =
    category === '全部'
      ? displayedRecommended
      : displayedRecommended.filter((i) => i.category === category)

  const isEmpty = ownedItems.length === 0

  return (
    <div className="min-h-screen bg-closet-cream pb-20">
      <header className="sticky top-0 z-10 bg-closet-cream/95 backdrop-blur border-b border-closet-sand px-4 py-4">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <h1 className="font-serif text-2xl font-semibold text-closet-charcoal">我的衣橱</h1>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-closet-primary text-white rounded-full text-sm font-medium hover:bg-closet-primaryDark transition"
          >
            <span className="text-lg">+</span> 添加衣物
          </button>
        </div>
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setTab('mine')}
            className={`flex-1 py-2 rounded-full text-sm font-medium ${tab === 'mine' ? 'bg-closet-charcoal text-white' : 'bg-closet-sand text-closet-stone'}`}
          >
            我的 ({ownedItems.length})
          </button>
          <button
            onClick={() => setTab('recommended')}
            className={`flex-1 py-2 rounded-full text-sm font-medium ${tab === 'recommended' ? 'bg-closet-primary text-white' : 'bg-closet-sand text-closet-stone'}`}
          >
            推荐衣橱
          </button>
        </div>
        <div className="flex gap-2 mt-4 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition ${
                category === c ? 'bg-closet-charcoal text-white' : 'bg-closet-sand text-closet-stone hover:bg-closet-sand/80'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {tab === 'mine' ? (
          isEmpty ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-24 h-24 rounded-full bg-closet-sand flex items-center justify-center text-5xl mb-6">
                👔
              </div>
              <h2 className="font-serif text-xl font-semibold text-closet-charcoal">衣橱空空如也</h2>
              <p className="mt-2 text-closet-stone text-sm max-w-xs">
                拍摄或上传你的第一件衣物，开始建立你的数字衣橱吧
              </p>
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-6 px-6 py-3 bg-closet-primary text-white rounded-full font-medium hover:bg-closet-primaryDark transition"
              >
                添加第一件衣物
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {filteredOwned.map((item) => (
                <div
                  key={item.id}
                  className="group aspect-[3/4] rounded-xl bg-closet-sand overflow-hidden border border-closet-sand hover:border-closet-stone/50 transition cursor-pointer"
                >
                  <div className="w-full h-full flex items-center justify-center text-5xl bg-gradient-to-br from-white to-closet-sand">
                    {item.emoji}
                  </div>
                  <div className="p-3 bg-white/80 backdrop-blur -mt-1">
                    <p className="font-medium text-closet-charcoal text-sm truncate">{item.name}</p>
                    <p className="text-xs text-closet-stone">{item.color ?? item.category}</p>
                  </div>
                </div>
              ))}
              <button
                onClick={() => setShowAddModal(true)}
                className="aspect-[3/4] rounded-xl border-2 border-dashed border-closet-stone/40 flex flex-col items-center justify-center gap-2 text-closet-stone hover:border-closet-primary hover:text-closet-primary transition"
              >
                <span className="text-3xl">+</span>
                <span className="text-sm font-medium">添加</span>
              </button>
            </div>
          )
        ) : (
          <div>
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm text-closet-stone">
                以下单品可出现在搭配推荐中，点击前往购买
              </p>
              <button
                onClick={refreshRecommended}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-closet-sand text-closet-charcoal text-sm font-medium hover:bg-closet-stone/40 transition"
              >
                <span>🔄</span> 刷新
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {filteredRecommended.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setShowShopModal(item)}
                  className="aspect-[3/4] rounded-xl bg-closet-primary/5 border-2 border-dashed border-closet-primary/30 overflow-hidden cursor-pointer hover:border-closet-primary/60 hover:bg-closet-primary/10 transition"
                >
                  <div className="w-full h-full overflow-hidden bg-closet-sand/30">
                    <ClosetImage
                      src={item.imageUrl}
                      alt={item.name}
                      fallbackEmoji={item.emoji}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 bg-white/90 backdrop-blur -mt-1">
                    <p className="font-medium text-closet-charcoal text-sm truncate">{item.name}</p>
                    <p className="text-xs text-closet-stone">{item.color ?? item.category}</p>
                    <span className="text-[10px] text-closet-primary font-medium">待购 · 点击</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={() => setShowAddModal(false)}>
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl font-semibold text-closet-charcoal">添加衣物</h3>
            <div className="mt-6 aspect-square max-w-[200px] mx-auto rounded-xl bg-closet-sand flex items-center justify-center text-6xl cursor-pointer hover:bg-closet-sand/80 transition">
              📷
            </div>
            <p className="text-center text-closet-stone text-sm mt-2">点击拍照或从相册选择</p>
            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-closet-charcoal mb-1">品类</label>
                <select id="add-category" className="w-full px-4 py-2 rounded-lg border border-closet-sand bg-white text-closet-charcoal">
                  <option>上衣</option>
                  <option>下装</option>
                  <option>外套</option>
                  <option>鞋</option>
                  <option>配饰</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-closet-charcoal mb-1">名称</label>
                <input id="add-name" type="text" placeholder="如：白衬衫" className="w-full px-4 py-2 rounded-lg border border-closet-sand" />
              </div>
              <div>
                <label className="block text-sm font-medium text-closet-charcoal mb-1">颜色</label>
                <input id="add-color" type="text" placeholder="如：白色、藏青" className="w-full px-4 py-2 rounded-lg border border-closet-sand" />
              </div>
            </div>
            <div className="mt-8 flex gap-3">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 rounded-full border border-closet-sand text-closet-charcoal font-medium"
              >
                取消
              </button>
              <button
                onClick={() => {
                  const cat = (document.getElementById('add-category') as HTMLSelectElement)?.value ?? '上衣'
                  const name = (document.getElementById('add-name') as HTMLInputElement)?.value?.trim() ?? '新单品'
                  const color = (document.getElementById('add-color') as HTMLInputElement)?.value?.trim()
                  addItem({
                    name,
                    category: cat,
                    color: color || undefined,
                    emoji: CATEGORY_EMOJI[cat] ?? '👕',
                  })
                  setShowAddModal(false)
                }}
                className="flex-1 py-3 rounded-full bg-closet-primary text-white font-medium"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {showShopModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50" onClick={() => setShowShopModal(null)}>
          <div
            className="w-full max-w-sm bg-white rounded-t-2xl sm:rounded-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {showShopModal.imageUrl && (
              <div className="aspect-square w-full overflow-hidden">
                <ClosetImage
                  src={showShopModal.imageUrl}
                  alt={showShopModal.name}
                  fallbackEmoji={showShopModal.emoji}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-6">
            <h3 className="font-serif text-lg font-semibold text-closet-charcoal">{showShopModal.name}</h3>
            <p className="text-sm text-closet-stone mt-1">选择平台前往购买</p>
            <div className="mt-6 space-y-3">
              <a
                href={showShopModal.taobaoSearch}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-closet-sand hover:border-closet-primary hover:bg-closet-cream transition block"
              >
                <span className="font-medium">淘宝 / 天猫</span>
                <span className="text-closet-primary text-sm">去购买 →</span>
              </a>
              <a
                href={showShopModal.jdSearch}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-3 rounded-xl border border-closet-sand hover:border-closet-primary hover:bg-closet-cream transition block"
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

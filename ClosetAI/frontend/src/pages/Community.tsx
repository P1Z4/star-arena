import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

interface ShareOutfit {
  occasion: string
  content: string
  items: string[]
}

interface Post {
  id: string
  user: string
  avatar: string
  content: string
  occasion?: string
  items: string[]
  likes: number
  comments: number
  isMine?: boolean
}

const INITIAL_POSTS: Post[] = [
  {
    id: '1',
    user: '时尚小白',
    avatar: '🧑',
    content: '一件白衬衫的 7 天穿搭挑战 Day 1',
    items: ['👕', '👖', '👟'],
    likes: 128,
    comments: 12,
  },
  {
    id: '2',
    user: '极简主义',
    avatar: '👩',
    content: '周末慵懒风 | 莫兰迪色系搭配',
    items: ['🩱', '🩳', '👡'],
    likes: 256,
    comments: 24,
  },
  {
    id: '3',
    user: '通勤日记',
    avatar: '👨',
    content: '下雨天的通勤穿搭，既要正式又要防潮',
    items: ['🧥', '👔', '👖'],
    likes: 89,
    comments: 8,
  },
]

const ITEM_EMOJIS = ['👕', '👖', '🧥', '👟', '👜', '👗', '👔', '🩳', '👡', '🧣']

export function Community() {
  const location = useLocation()
  const navigate = useNavigate()
  const [posts, setPosts] = useState<Post[]>(INITIAL_POSTS)
  const [showPublish, setShowPublish] = useState(false)
  const [newContent, setNewContent] = useState('')
  const [newOccasion, setNewOccasion] = useState('')
  const [selectedItems, setSelectedItems] = useState<string[]>([])

  useEffect(() => {
    const shareOutfit = (location.state as { shareOutfit?: ShareOutfit })?.shareOutfit
    if (shareOutfit) {
      setNewContent(shareOutfit.content)
      setNewOccasion(shareOutfit.occasion)
      setSelectedItems(shareOutfit.items)
      setShowPublish(true)
      navigate('/community', { replace: true, state: {} })
    }
  }, [location.state, navigate])

  const currentUser = { name: '我', avatar: '👤' }

  const toggleItem = (emoji: string) => {
    setSelectedItems((prev) =>
      prev.includes(emoji) ? prev.filter((e) => e !== emoji) : [...prev, emoji].slice(0, 6)
    )
  }

  const handlePublish = () => {
    if (!newContent.trim() && selectedItems.length === 0) return
    const post: Post = {
      id: Date.now().toString(),
      user: currentUser.name,
      avatar: currentUser.avatar,
      content: newContent.trim() || '今日穿搭分享',
      occasion: newOccasion.trim() || undefined,
      items: selectedItems.length > 0 ? selectedItems : ['👕', '👖'],
      likes: 0,
      comments: 0,
      isMine: true,
    }
    setPosts([post, ...posts])
    setShowPublish(false)
    setNewContent('')
    setNewOccasion('')
    setSelectedItems([])
  }

  return (
    <div className="min-h-screen bg-closet-cream pb-20">
      <header className="bg-closet-cream border-b border-closet-sand px-4 py-6 max-w-2xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-closet-charcoal">灵感社区</h1>
            <p className="mt-1 text-closet-stone text-sm">发现他人的穿搭灵感，分享你的搭配</p>
          </div>
          <button
            onClick={() => setShowPublish(true)}
            className="flex items-center gap-2 px-4 py-2 bg-closet-primary text-white rounded-full text-sm font-medium hover:bg-closet-primaryDark transition"
          >
            <span>📸</span> 晒穿搭
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <div className="space-y-6">
          {posts.map((post) => (
            <article
              key={post.id}
              className={`bg-white rounded-2xl border overflow-hidden shadow-sm ${
                post.isMine ? 'border-closet-primary/30' : 'border-closet-sand'
              }`}
            >
              <div className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-closet-sand flex items-center justify-center text-xl">
                  {post.avatar}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-closet-charcoal">
                    {post.user}
                    {post.isMine && (
                      <span className="ml-2 text-xs text-closet-primary">我的</span>
                    )}
                  </p>
                  <p className="text-xs text-closet-stone">
                    {post.occasion ? `${post.occasion} · ` : ''}刚刚发布
                  </p>
                </div>
              </div>
              <p className="px-4 pb-3 text-closet-charcoal whitespace-pre-wrap">{post.content}</p>
              <div className="flex gap-2 px-4 pb-4 flex-wrap">
                {post.items.map((emoji, i) => (
                  <div
                    key={i}
                    className="w-16 h-16 rounded-xl bg-closet-sand flex items-center justify-center text-2xl"
                  >
                    {emoji}
                  </div>
                ))}
              </div>
              <div className="flex gap-6 px-4 py-3 border-t border-closet-sand text-closet-stone text-sm">
                <span className="cursor-pointer hover:text-closet-primary">♥ {post.likes}</span>
                <span>💬 {post.comments}</span>
              </div>
            </article>
          ))}
        </div>
      </main>

      {showPublish && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50"
          onClick={() => setShowPublish(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-t-2xl sm:rounded-2xl p-6 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-serif text-xl font-semibold text-closet-charcoal">晒穿搭</h3>
            <p className="text-sm text-closet-stone mt-1">分享你的今日搭配，收获灵感</p>

            <div className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-closet-charcoal mb-2">场合 / 主题（选填）</label>
                <input
                  type="text"
                  value={newOccasion}
                  onChange={(e) => setNewOccasion(e.target.value)}
                  placeholder="如：周末出游、面试穿搭、阴雨天..."
                  className="w-full px-4 py-2 rounded-lg border border-closet-sand focus:border-closet-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-closet-charcoal mb-2">说说这套搭配</label>
                <textarea
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="分享你的穿搭灵感、搭配心得..."
                  rows={3}
                  className="w-full px-4 py-2 rounded-lg border border-closet-sand focus:border-closet-primary outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-closet-charcoal mb-2">选择单品展示（点击添加）</label>
                <div className="flex flex-wrap gap-2">
                  {ITEM_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => toggleItem(emoji)}
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl transition ${
                        selectedItems.includes(emoji)
                          ? 'bg-closet-primary text-white'
                          : 'bg-closet-sand hover:bg-closet-sand/80'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {selectedItems.length > 0 && (
                  <p className="text-xs text-closet-stone mt-2">已选：{selectedItems.join(' ')}</p>
                )}
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={() => setShowPublish(false)}
                className="flex-1 py-3 rounded-full border border-closet-sand text-closet-charcoal font-medium"
              >
                取消
              </button>
              <button
                onClick={handlePublish}
                disabled={!newContent.trim() && selectedItems.length === 0}
                className="flex-1 py-3 rounded-full bg-closet-primary text-white font-medium hover:bg-closet-primaryDark disabled:opacity-50 disabled:cursor-not-allowed"
              >
                发布
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

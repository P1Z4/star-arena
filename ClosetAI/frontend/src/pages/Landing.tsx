import { Link } from 'react-router-dom'

export function Landing() {
  return (
    <div className="min-h-screen bg-closet-cream">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
        <span className="font-serif text-2xl font-semibold text-closet-charcoal">ClosetAI</span>
        <div className="flex gap-6">
          <Link to="/wardrobe" className="text-closet-stone hover:text-closet-charcoal transition">
            衣橱
          </Link>
          <Link to="/outfit" className="text-closet-stone hover:text-closet-charcoal transition">
            搭配
          </Link>
          <Link to="/wardrobe" className="px-4 py-2 bg-closet-primary text-white rounded-full hover:bg-closet-primaryDark transition">
            打开应用
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-6 pt-16 pb-24 max-w-6xl mx-auto text-center">
        <h1 className="font-serif text-5xl md:text-7xl font-semibold text-closet-charcoal leading-tight max-w-3xl mx-auto">
          让每一件衣物都<br />
          <span className="text-closet-primary italic">物尽其用</span>
        </h1>
        <p className="mt-6 text-lg text-closet-stone max-w-xl mx-auto">
          AI 驱动的智能衣橱管家，拍照识别、智能搭配、灵感分享 — 告别「衣橱爆炸却无衣可穿」
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/wardrobe"
            className="px-8 py-4 bg-closet-charcoal text-white rounded-full font-medium hover:bg-closet-stone transition"
          >
            开始使用
          </Link>
          <Link
            to="/outfit"
            className="px-8 py-4 border-2 border-closet-charcoal text-closet-charcoal rounded-full font-medium hover:bg-closet-sand transition"
          >
            试试搭配
          </Link>
        </div>
        <div className="mt-16 rounded-2xl overflow-hidden shadow-xl border border-closet-sand max-w-4xl mx-auto">
          <div className="aspect-video bg-gradient-to-br from-closet-sand to-closet-cream flex items-center justify-center">
            <div className="text-closet-stone text-6xl">👗</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-20 bg-white/50 border-y border-closet-sand">
        <div className="max-w-6xl mx-auto">
          <h2 className="font-serif text-3xl font-semibold text-closet-charcoal text-center mb-16">
            你的 AI 私人造型师
          </h2>
          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-closet-primary/10 flex items-center justify-center mx-auto text-2xl">
                📸
              </div>
              <h3 className="font-semibold text-closet-charcoal mt-4">拍照即入库</h3>
              <p className="mt-2 text-closet-stone text-sm">
                对准衣物拍照，AI 自动识别品类、颜色、风格，一键加入数字衣橱
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-closet-primary/10 flex items-center justify-center mx-auto text-2xl">
                ✨
              </div>
              <h3 className="font-semibold text-closet-charcoal mt-4">智能搭配推荐</h3>
              <p className="mt-2 text-closet-stone text-sm">
                根据场合、天气、心情，从衣橱中智能生成多套穿搭方案，附推荐理由
              </p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-closet-primary/10 flex items-center justify-center mx-auto text-2xl">
                🌿
              </div>
              <h3 className="font-semibold text-closet-charcoal mt-4">可持续循环</h3>
              <p className="mt-2 text-closet-stone text-sm">
                闲置转卖、好友共享、捐赠通道，让衣物流动起来，减少浪费
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-20 text-center">
        <p className="text-closet-stone mb-4">准备好了吗？</p>
        <Link
          to="/wardrobe"
          className="inline-block px-10 py-4 bg-closet-primary text-white rounded-full font-medium hover:bg-closet-primaryDark transition"
        >
          立即开启智能衣橱
        </Link>
      </section>
    </div>
  )
}

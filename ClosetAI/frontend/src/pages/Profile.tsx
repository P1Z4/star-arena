import { useState } from 'react'
import { Link } from 'react-router-dom'

export function Profile() {
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loginMode, setLoginMode] = useState<'choice' | 'phone' | 'email'>('choice')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')

  const handleDemoLogin = () => {
    setIsLoggedIn(true)
  }

  const handlePhoneLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (phone.trim().length >= 6) setIsLoggedIn(true)
  }

  const handleEmailLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (email.includes('@')) setIsLoggedIn(true)
  }

  return (
    <div className="min-h-screen bg-closet-cream pb-20">
      <header className="bg-closet-cream border-b border-closet-sand px-4 py-6 max-w-2xl mx-auto">
        <h1 className="font-serif text-2xl font-semibold text-closet-charcoal">我的</h1>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {!isLoggedIn ? (
          <div className="flex flex-col items-center py-8">
            <div className="w-20 h-20 rounded-full bg-closet-sand flex items-center justify-center text-4xl mb-4">
              👤
            </div>
            <p className="font-medium text-closet-charcoal">未登录</p>
            <p className="text-sm text-closet-stone mt-1">登录后同步衣橱数据、晒穿搭</p>

            {loginMode === 'choice' && (
              <div className="mt-6 w-full max-w-xs space-y-3">
                <button
                  onClick={() => setLoginMode('phone')}
                  className="w-full py-3 rounded-full border border-closet-charcoal text-closet-charcoal font-medium hover:bg-closet-sand transition"
                >
                  手机号登录
                </button>
                <button
                  onClick={() => setLoginMode('email')}
                  className="w-full py-3 rounded-full border border-closet-charcoal text-closet-charcoal font-medium hover:bg-closet-sand transition"
                >
                  邮箱登录
                </button>
                <button
                  onClick={handleDemoLogin}
                  className="w-full py-3 rounded-full bg-closet-primary text-white font-medium hover:bg-closet-primaryDark transition"
                >
                  体验登录（免注册）
                </button>
              </div>
            )}

            {loginMode === 'phone' && (
              <form onSubmit={handlePhoneLogin} className="mt-6 w-full max-w-xs space-y-3">
                <input
                  type="tel"
                  placeholder="请输入手机号"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-closet-sand focus:border-closet-primary outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLoginMode('choice')}
                    className="flex-1 py-3 rounded-full border border-closet-sand text-closet-stone"
                  >
                    返回
                  </button>
                  <button type="submit" className="flex-1 py-3 rounded-full bg-closet-primary text-white font-medium">
                    获取验证码
                  </button>
                </div>
              </form>
            )}

            {loginMode === 'email' && (
              <form onSubmit={handleEmailLogin} className="mt-6 w-full max-w-xs space-y-3">
                <input
                  type="email"
                  placeholder="请输入邮箱"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-closet-sand focus:border-closet-primary outline-none"
                />
                <input
                  type="password"
                  placeholder="请输入密码"
                  className="w-full px-4 py-3 rounded-xl border border-closet-sand focus:border-closet-primary outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLoginMode('choice')}
                    className="flex-1 py-3 rounded-full border border-closet-sand text-closet-stone"
                  >
                    返回
                  </button>
                  <button type="submit" className="flex-1 py-3 rounded-full bg-closet-primary text-white font-medium">
                    登录 / 注册
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center py-6">
            <div className="w-20 h-20 rounded-full bg-closet-sand flex items-center justify-center text-4xl mb-4">
              👤
            </div>
            <p className="font-medium text-closet-charcoal">已登录</p>
            <p className="text-sm text-closet-stone mt-1">体验账号</p>
            <button
              onClick={() => setIsLoggedIn(false)}
              className="mt-4 text-sm text-closet-stone underline"
            >
              退出登录
            </button>
          </div>
        )}

        <div className="mt-8 space-y-1">
          <Link
            to="/wardrobe"
            className="flex items-center justify-between p-4 bg-white rounded-xl border border-closet-sand hover:border-closet-stone/50 transition block"
          >
            <span className="font-medium text-closet-charcoal">我的衣橱</span>
            <span className="text-sm text-closet-stone">管理单品</span>
          </Link>
          <Link
            to="/community"
            className="flex items-center justify-between p-4 bg-white rounded-xl border border-closet-sand hover:border-closet-stone/50 transition block"
          >
            <span className="font-medium text-closet-charcoal">我的穿搭</span>
            <span className="text-sm text-closet-stone">社区晒单</span>
          </Link>
        </div>
      </main>
    </div>
  )
}

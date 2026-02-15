import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom'
import { Landing } from './pages/Landing'
import { Wardrobe } from './pages/Wardrobe'
import { Outfit } from './pages/Outfit'
import { Community } from './pages/Community'
import { Profile } from './pages/Profile'

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">{children}</main>
      <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur border-t border-closet-sand flex justify-around py-3 safe-area-pb">
        <NavLink
          to="/wardrobe"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-4 rounded-lg transition ${
              isActive ? 'text-closet-primary font-medium' : 'text-closet-stone hover:text-closet-charcoal'
            }`
          }
        >
          <span className="text-lg">👔</span>
          <span className="text-xs">衣橱</span>
        </NavLink>
        <NavLink
          to="/outfit"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-4 rounded-lg transition ${
              isActive ? 'text-closet-primary font-medium' : 'text-closet-stone hover:text-closet-charcoal'
            }`
          }
        >
          <span className="text-lg">✨</span>
          <span className="text-xs">搭配</span>
        </NavLink>
        <NavLink
          to="/community"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-4 rounded-lg transition ${
              isActive ? 'text-closet-primary font-medium' : 'text-closet-stone hover:text-closet-charcoal'
            }`
          }
        >
          <span className="text-lg">🌿</span>
          <span className="text-xs">社区</span>
        </NavLink>
        <NavLink
          to="/profile"
          className={({ isActive }) =>
            `flex flex-col items-center gap-1 py-1 px-4 rounded-lg transition ${
              isActive ? 'text-closet-primary font-medium' : 'text-closet-stone hover:text-closet-charcoal'
            }`
          }
        >
          <span className="text-lg">👤</span>
          <span className="text-xs">我的</span>
        </NavLink>
      </nav>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/wardrobe"
          element={
            <AppLayout>
              <Wardrobe />
            </AppLayout>
          }
        />
        <Route
          path="/outfit"
          element={
            <AppLayout>
              <Outfit />
            </AppLayout>
          }
        />
        <Route
          path="/community"
          element={
            <AppLayout>
              <Community />
            </AppLayout>
          }
        />
        <Route
          path="/profile"
          element={
            <AppLayout>
              <Profile />
            </AppLayout>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App

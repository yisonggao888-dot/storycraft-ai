import { useState } from 'react'
import { Routes, Route, Link } from 'react-router-dom'
import { BookOpen, Users, GitBranch, Sparkles, Trophy, ShieldCheck, User, LogOut } from 'lucide-react'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import AuthModal from './components/AuthModal'
import OutlineGenerator from './pages/OutlineGenerator'
import CharacterManager from './pages/CharacterManager'
import PlotSimulator from './pages/PlotSimulator'
import BestsellerAnalyzer from './pages/BestsellerAnalyzer'
import ConsistencyChecker from './pages/ConsistencyChecker'

function AppContent() {
  const [activeTab, setActiveTab] = useState('outline')
  const [showAuthModal, setShowAuthModal] = useState(false)
  const { user, logout } = useAuth()

  const navItems = [
    { id: 'outline', label: '大纲生成', icon: BookOpen, path: '/' },
    { id: 'bestseller', label: '爆款拆解', icon: Trophy, path: '/bestseller' },
    { id: 'characters', label: '人设管理', icon: Users, path: '/characters' },
    { id: 'consistency', label: '人设检测', icon: ShieldCheck, path: '/consistency' },
    { id: 'plot', label: '剧情推演', icon: GitBranch, path: '/plot' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <Sparkles className="w-8 h-8 text-primary-600" />
              <h1 className="text-xl font-bold text-gray-900">
                StoryCraft AI
              </h1>
            </div>
            <nav className="flex gap-1 items-center">
              {navItems.map((item) => (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                    activeTab === item.id
                      ? 'bg-primary-50 text-primary-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              ))}

              {/* User Menu */}
              <div className="ml-4 pl-4 border-l border-gray-200">
                {user ? (
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User className="w-4 h-4" />
                      <span>{user.username}</span>
                    </div>
                    <button
                      onClick={logout}
                      className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors"
                      title="退出登录"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
                  >
                    <User className="w-4 h-4" />
                    登录
                  </button>
                )}
              </div>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<OutlineGenerator />} />
          <Route path="/bestseller" element={<BestsellerAnalyzer />} />
          <Route path="/characters" element={<CharacterManager />} />
          <Route path="/consistency" element={<ConsistencyChecker />} />
          <Route path="/plot" element={<PlotSimulator />} />
        </Routes>
      </main>

      {/* Auth Modal */}
      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}

export default App

import { Link, useLocation } from 'react-router-dom'
import { BookOpen, PlusCircle, FolderOpen } from 'lucide-react'

const navItems = [
  { to: '/', label: '文库', icon: BookOpen },
  { to: '/import', label: '导入', icon: PlusCircle },
  { to: '/categories', label: '分类', icon: FolderOpen },
]

export default function Layout({ children }) {
  const location = useLocation()

  return (
    <div className="min-h-screen bg-apple-gray">
      <nav className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-black/5">
        <div className="max-w-6xl mx-auto px-5 h-12 flex items-center justify-between">
          <Link to="/" className="text-lg font-semibold tracking-tight text-apple-text flex items-center gap-2">
            <BookOpen size={20} className="text-apple-blue" />
            Blog Manager
          </Link>
          <div className="flex items-center gap-1">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors
                    ${active
                      ? 'bg-black/5 text-apple-text font-medium'
                      : 'text-apple-text-secondary hover:text-apple-text hover:bg-black/3'
                    }`}
                >
                  <Icon size={15} />
                  {label}
                </Link>
              )
            })}
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-5 py-8">
        {children}
      </main>
    </div>
  )
}

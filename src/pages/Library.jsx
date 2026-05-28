import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Plus } from 'lucide-react'
import { listBlogs, listCategories, db } from '../db'
import BlogCard from '../components/BlogCard'
import EmptyState from '../components/EmptyState'

export default function Library() {
  const [blogs, setBlogs] = useState([])
  const [categories, setCategories] = useState([])
  const [search, setSearch] = useState('')
  const [selectedCat, setSelectedCat] = useState(null)
  const [loading, setLoading] = useState(true)
  const [blogCategories, setBlogCategories] = useState({})

  useEffect(() => {
    loadData()
  }, [search, selectedCat])

  async function loadData() {
    setLoading(true)
    const [b, c] = await Promise.all([
      listBlogs({ search, categoryId: selectedCat }),
      listCategories(),
    ])
    setBlogs(b)
    setCategories(c)
    const map = {}
    await Promise.all(b.map(async (blog) => {
      const links = await db.blogCategories.where('blogId').equals(blog.id).toArray()
      const catIds = links.map(l => l.categoryId)
      map[blog.id] = c.filter(cat => catIds.includes(cat.id))
    }))
    setBlogCategories(map)
    setLoading(false)
  }

  return (
    <div className="flex gap-8">
      <aside className="w-56 shrink-0 hidden md:block">
        <div className="sticky top-24">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-apple-text-secondary mb-3">
            分类筛选
          </h2>
          <nav className="space-y-0.5">
            <button
              onClick={() => setSelectedCat(null)}
              className={`block w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors
                ${selectedCat === null ? 'bg-apple-blue text-white font-medium' : 'text-apple-text-secondary hover:bg-black/3'}`}
            >
              全部文章
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCat(cat.id)}
                className={`block w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors
                  ${selectedCat === cat.id ? 'bg-apple-blue text-white font-medium' : 'text-apple-text-secondary hover:bg-black/3'}`}
              >
                {cat.name}
              </button>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-text-secondary" />
            <input
              type="text"
              placeholder="搜索博客..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-black/5 text-sm
                focus:outline-none focus:ring-2 focus:ring-apple-blue/20 focus:border-apple-blue/30
                placeholder:text-apple-text-secondary transition-shadow"
            />
          </div>
          <Link
            to="/import"
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-apple-blue text-white text-sm font-medium
              hover:bg-apple-blue-hover transition-colors shadow-sm shrink-0"
          >
            <Plus size={16} />
            导入
          </Link>
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-2 md:hidden">
          <button
            onClick={() => setSelectedCat(null)}
            className={`shrink-0 px-3 py-1 rounded-full text-xs transition-colors
              ${selectedCat === null ? 'bg-apple-blue text-white' : 'bg-white text-apple-text-secondary border'}`}
          >
            全部
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs transition-colors
                ${selectedCat === cat.id ? 'bg-apple-blue text-white' : 'bg-white text-apple-text-secondary border'}`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="bg-white rounded-2xl p-6 animate-pulse">
                <div className="h-5 bg-gray-100 rounded w-3/4 mb-3" />
                <div className="h-4 bg-gray-50 rounded w-full mb-2" />
                <div className="h-3 bg-gray-50 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : blogs.length === 0 ? (
          <EmptyState
            title={search || selectedCat ? '未找到匹配的博客' : '还没有保存的博客'}
            description={search || selectedCat ? '试试其他关键词或分类' : '点击"导入"按钮，输入博客链接开始收集'}
            action={
              <Link
                to="/import"
                className="px-4 py-2 rounded-xl bg-apple-blue text-white text-sm font-medium hover:bg-apple-blue-hover transition-colors"
              >
                导入第一篇博客
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {blogs.map(blog => (
              <BlogCard
                key={blog.id}
                blog={blog}
                categories={blogCategories[blog.id] || []}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

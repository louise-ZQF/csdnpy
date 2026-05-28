import { Link } from 'react-router-dom'
import { Clock } from 'lucide-react'
import CategoryBadge from './CategoryBadge'

export default function BlogCard({ blog, categories = [] }) {
  const date = new Date(blog.created_at).toLocaleDateString('zh-CN', {
    year: 'numeric', month: 'short', day: 'numeric'
  })

  return (
    <Link
      to={`/blog/${blog.id}`}
      className="block bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 border border-black/5 group"
    >
      <h3 className="text-lg font-semibold text-apple-text mb-2 line-clamp-1 group-hover:text-apple-blue transition-colors">
        {blog.title}
      </h3>
      {blog.summary && (
        <p className="text-sm text-apple-text-secondary mb-3 line-clamp-2 leading-relaxed">
          {blog.summary}
        </p>
      )}
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1 text-xs text-apple-text-secondary">
          <Clock size={11} />
          {date}
        </span>
        {categories.length > 0 && (
          <div className="flex gap-1 flex-wrap">
            {categories.slice(0, 3).map(cat => (
              <CategoryBadge key={cat.id} name={cat.name} />
            ))}
          </div>
        )}
      </div>
    </Link>
  )
}

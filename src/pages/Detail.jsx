import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'
import { ArrowLeft, Download, Trash2, ChevronDown } from 'lucide-react'
import { getBlog, deleteBlog, listCategories } from '../db'
import { exportMarkdown, exportPDFFromElement, exportWord } from '../export'
import ConfirmDialog from '../components/ConfirmDialog'
import CategoryBadge from '../components/CategoryBadge'

export default function Detail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const articleRef = useRef(null)
  const [blog, setBlog] = useState(null)
  const [blogCats, setBlogCats] = useState([])
  const [showDelete, setShowDelete] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    loadBlog()
  }, [id])

  async function loadBlog() {
    const b = await getBlog(Number(id))
    if (!b) { navigate('/'); return }
    setBlog(b)
    const cats = await listCategories()
    setBlogCats(cats.filter(c => b.categoryIds?.includes(c.id)))
  }

  async function handleDelete() {
    await deleteBlog(Number(id))
    navigate('/')
  }

  async function handleExport(format) {
    if (!blog) return
    setExporting(true)
    setShowExportMenu(false)
    try {
      switch (format) {
        case 'md':
          await exportMarkdown(blog.title, blog.content_md)
          break
        case 'pdf':
          await exportPDFFromElement(blog.title, articleRef.current)
          break
        case 'docx':
          await exportWord(blog.title, blog.content_md)
          break
      }
    } finally {
      setExporting(false)
    }
  }

  if (!blog) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin w-8 h-8 border-2 border-apple-blue border-t-transparent rounded-full" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <Link
          to="/"
          className="flex items-center gap-1.5 text-apple-text-secondary hover:text-apple-text transition-colors text-sm"
        >
          <ArrowLeft size={16} />
          文库
        </Link>
        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              disabled={exporting}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-apple-blue text-white
                hover:bg-apple-blue-hover transition-colors disabled:opacity-50"
            >
              {exporting ? (
                <>
                  <div className="animate-spin w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full" />
                  导出中
                </>
              ) : (
                <>
                  <Download size={14} />
                  导出
                  <ChevronDown size={12} />
                </>
              )}
            </button>
            {showExportMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowExportMenu(false)} />
                <div className="absolute right-0 top-full mt-1 bg-white rounded-xl shadow-lg border border-black/5 py-1 z-20 min-w-[120px]">
                  {[
                    { label: 'Markdown (.md)', format: 'md' },
                    { label: 'PDF (.pdf)', format: 'pdf' },
                    { label: 'Word (.docx)', format: 'docx' },
                  ].map(({ label, format }) => (
                    <button
                      key={format}
                      onClick={() => handleExport(format)}
                      className="block w-full text-left px-4 py-2 text-sm text-apple-text hover:bg-gray-50 transition-colors"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <button
            onClick={() => setShowDelete(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-red-500
              hover:bg-red-50 transition-colors"
          >
            <Trash2 size={14} />
            删除
          </button>
        </div>
      </div>

      <h1 className="text-3xl font-bold text-apple-text mb-3">{blog.title}</h1>
      <div className="flex items-center gap-4 mb-8 text-sm text-apple-text-secondary">
        <span>{new Date(blog.created_at).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
        {blog.url && (
          <a href={blog.url} target="_blank" rel="noopener noreferrer" className="text-apple-blue hover:underline truncate max-w-xs">
            {new URL(blog.url).hostname}
          </a>
        )}
      </div>
      {blogCats.length > 0 && (
        <div className="flex gap-2 mb-8">
          {blogCats.map(cat => (
            <CategoryBadge key={cat.id} name={cat.name} size="md" />
          ))}
        </div>
      )}

      <article ref={articleRef} className="bg-white rounded-2xl p-8 shadow-sm border border-black/5 markdown-body">
        <ReactMarkdown rehypePlugins={[rehypeHighlight]} remarkPlugins={[remarkGfm]}>
          {blog.content_md}
        </ReactMarkdown>
      </article>

      <ConfirmDialog
        open={showDelete}
        title="删除这篇博客？"
        message="删除后无法恢复。确定要继续吗？"
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  )
}

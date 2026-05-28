import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import rehypeHighlight from 'rehype-highlight'
import remarkGfm from 'remark-gfm'
import { Link as LinkIcon, Loader2, Check, Server, Zap } from 'lucide-react'
import { extractBlog } from '../extractor'
import { addBlog, addCategory, listCategories } from '../db'

const LOCAL_API = 'http://localhost:8765/api/extract'

async function checkServerStatus() {
  try {
    const r = await fetch('http://localhost:8765/health', { signal: AbortSignal.timeout(2000) })
    return r.ok
  } catch {
    return false
  }
}

async function extractViaLocalAPI(url) {
  const r = await fetch(LOCAL_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error || '提取失败')
  return { ...data, source: 'local' }
}

async function extractViaBrowser(url) {
  const result = await extractBlog(url)
  return { ...result, source: 'browser' }
}

export default function Import() {
  const navigate = useNavigate()
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(null)
  const [categories, setCategories] = useState([])
  const [selectedCats, setSelectedCats] = useState([])
  const [newCatName, setNewCatName] = useState('')
  const [serverOnline, setServerOnline] = useState(null)

  useEffect(() => {
    listCategories().then(setCategories)
    checkServerStatus().then(setServerOnline)
  }, [])

  async function handleFetch() {
    if (!url.trim()) return
    setStatus('loading')
    setError('')

    // Try local API first, fallback to browser extraction
    let result
    try {
      if (serverOnline) {
        result = await extractViaLocalAPI(url.trim())
      } else {
        result = await extractViaBrowser(url.trim())
      }
    } catch (e) {
      // If local API failed but server was reported online, try browser fallback
      if (serverOnline) {
        try {
          result = await extractViaBrowser(url.trim())
        } catch (e2) {
          setError(e.message)
          setStatus('idle')
          return
        }
      } else {
        setError(e.message)
        setStatus('idle')
        return
      }
    }

    setPreview(result)
    setStatus('preview')
  }

  async function handleSave() {
    if (!preview) return
    setStatus('saving')
    const catIds = selectedCats.map(c => c.id)
    await addBlog({
      title: preview.title,
      url: url.trim(),
      content_md: preview.content_md,
      summary: preview.summary,
      categoryIds: catIds,
    })
    setStatus('done')
    setTimeout(() => navigate('/'), 800)
  }

  function toggleCategory(cat) {
    setSelectedCats(prev =>
      prev.find(c => c.id === cat.id)
        ? prev.filter(c => c.id !== cat.id)
        : [...prev, cat]
    )
  }

  async function handleAddCategory() {
    const name = newCatName.trim()
    if (!name) return
    const id = await addCategory(name)
    const newCat = { id, name }
    setCategories(prev => [...prev, newCat])
    setSelectedCats(prev => [...prev, newCat])
    setNewCatName('')
  }

  if (status === 'done') {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <Check size={32} className="text-green-500" />
          </div>
          <h2 className="text-xl font-semibold text-apple-text mb-1">保存成功</h2>
          <p className="text-apple-text-secondary">正在跳转到文库...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-apple-text">导入博客</h1>
        {serverOnline !== null && (
          <span className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full ${
            serverOnline
              ? 'bg-green-50 text-green-600 border border-green-200'
              : 'bg-gray-100 text-apple-text-secondary border border-black/5'
          }`}>
            <Server size={11} />
            {serverOnline ? '本地服务已连接' : '浏览器模式'}
          </span>
        )}
      </div>
      <p className="text-apple-text-secondary mb-8">
        {serverOnline
          ? '使用本地高精度提取，图片自动下载嵌入'
          : '输入博客链接，自动提取正文并转换为 Markdown'}
      </p>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-black/5 mb-6">
        <label className="block text-sm font-medium text-apple-text mb-2">博客链接</label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <LinkIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-apple-text-secondary" />
            <input
              type="url"
              placeholder="https://blog.csdn.net/xxx/article/details/123"
              value={url}
              onChange={e => setUrl(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleFetch()}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-black/10 text-sm
                focus:outline-none focus:ring-2 focus:ring-apple-blue/20 focus:border-apple-blue/30
                placeholder:text-apple-text-secondary"
            />
          </div>
          <button
            onClick={handleFetch}
            disabled={status === 'loading' || !url.trim()}
            className="px-5 py-2.5 rounded-xl bg-apple-blue text-white text-sm font-medium
              hover:bg-apple-blue-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            {status === 'loading' ? (
              <span className="flex items-center gap-1.5">
                <Loader2 size={15} className="animate-spin" />
                抓取中
              </span>
            ) : '抓取'}
          </button>
        </div>
        {error && (
          <p className="mt-3 text-sm text-red-500">{error}</p>
        )}
      </div>

      {status === 'loading' && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-black/5 animate-pulse">
          <div className="h-6 bg-gray-100 rounded w-1/2 mb-4" />
          <div className="h-4 bg-gray-50 rounded w-full mb-2" />
          <div className="h-4 bg-gray-50 rounded w-5/6 mb-2" />
          <div className="h-4 bg-gray-50 rounded w-3/4" />
        </div>
      )}

      {status === 'preview' && preview && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-black/5 mb-6">
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-lg font-semibold text-apple-text">{preview.title}</h2>
            {preview.source === 'local' && (
              <span className="flex items-center gap-1 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                <Zap size={10} />
                高精度
              </span>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto mb-6 p-5 bg-gray-50 rounded-xl markdown-body">
            <ReactMarkdown rehypePlugins={[rehypeHighlight]} remarkPlugins={[remarkGfm]}>
              {preview.content_md.slice(0, 5000)}
              {preview.content_md.length > 5000 ? '\n\n> *内容过长，仅展示前5000字预览...*' : ''}
            </ReactMarkdown>
          </div>

          <label className="block text-sm font-medium text-apple-text mb-2">选择分类</label>
          <div className="flex flex-wrap gap-2 mb-3">
            {categories.map(cat => {
              const selected = !!selectedCats.find(c => c.id === cat.id)
              return (
                <button
                  key={cat.id}
                  onClick={() => toggleCategory(cat)}
                  className={`px-3 py-1.5 rounded-full text-sm transition-all
                    ${selected
                      ? 'bg-apple-blue text-white'
                      : 'bg-gray-100 text-apple-text-secondary hover:bg-gray-200'
                    }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2 mb-6">
            <input
              type="text"
              placeholder="新建分类..."
              value={newCatName}
              onChange={e => setNewCatName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
              className="px-3 py-1.5 rounded-lg border border-black/10 text-sm
                focus:outline-none focus:ring-2 focus:ring-apple-blue/20"
            />
            <button
              onClick={handleAddCategory}
              disabled={!newCatName.trim()}
              className="px-3 py-1.5 rounded-lg text-sm bg-gray-100 text-apple-text-secondary
                hover:bg-gray-200 transition-colors disabled:opacity-50"
            >
              添加
            </button>
          </div>

          <button
            onClick={handleSave}
            disabled={status === 'saving'}
            className="w-full py-2.5 rounded-xl bg-apple-blue text-white text-sm font-medium
              hover:bg-apple-blue-hover transition-colors disabled:opacity-50"
          >
            {status === 'saving' ? '保存中...' : '保存到文库'}
          </button>
        </div>
      )}
    </div>
  )
}

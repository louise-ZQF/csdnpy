import { useState, useEffect } from 'react'
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react'
import { listCategories, addCategory, updateCategory, deleteCategory } from '../db'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'

export default function Categories() {
  const [categories, setCategories] = useState([])
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)

  useEffect(() => { loadCategories() }, [])

  async function loadCategories() {
    setCategories(await listCategories())
  }

  async function handleAdd() {
    const name = newName.trim()
    if (!name) return
    await addCategory(name)
    setNewName('')
    loadCategories()
  }

  async function handleUpdate(id) {
    const name = editingName.trim()
    if (!name) return
    await updateCategory(id, name)
    setEditingId(null)
    loadCategories()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    await deleteCategory(deleteTarget.id)
    setDeleteTarget(null)
    loadCategories()
  }

  function startEdit(cat) {
    setEditingId(cat.id)
    setEditingName(cat.name)
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-bold text-apple-text mb-2">分类管理</h1>
      <p className="text-apple-text-secondary mb-8">创建和编辑博客分类，方便整理你的文库</p>

      <div className="flex gap-2 mb-6">
        <input
          type="text"
          placeholder="新分类名称..."
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleAdd()}
          className="flex-1 px-4 py-2.5 rounded-xl border border-black/10 text-sm
            focus:outline-none focus:ring-2 focus:ring-apple-blue/20 focus:border-apple-blue/30"
        />
        <button
          onClick={handleAdd}
          disabled={!newName.trim()}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-apple-blue text-white text-sm font-medium
            hover:bg-apple-blue-hover transition-colors disabled:opacity-50"
        >
          <Plus size={16} />
          添加
        </button>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="还没有分类"
          description="创建你的第一个分类，开始整理博客"
        />
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-black/5 divide-y divide-black/5">
          {categories.map(cat => (
            <div key={cat.id} className="flex items-center justify-between px-5 py-3.5">
              {editingId === cat.id ? (
                <div className="flex items-center gap-2 flex-1">
                  <input
                    type="text"
                    value={editingName}
                    onChange={e => setEditingName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleUpdate(cat.id)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-apple-blue/30 text-sm
                      focus:outline-none focus:ring-2 focus:ring-apple-blue/20"
                    autoFocus
                  />
                  <button
                    onClick={() => handleUpdate(cat.id)}
                    className="p-1.5 rounded-lg text-green-500 hover:bg-green-50 transition-colors"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="p-1.5 rounded-lg text-apple-text-secondary hover:bg-gray-100 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-sm font-medium text-apple-text">{cat.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(cat)}
                      className="p-1.5 rounded-lg text-apple-text-secondary hover:bg-gray-100 transition-colors"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(cat)}
                      className="p-1.5 rounded-lg text-apple-text-secondary hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title={`删除"${deleteTarget?.name}"分类？`}
        message="该分类下的博客不会被删除，只是取消关联。确定继续？"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}

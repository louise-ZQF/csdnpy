import Dexie from 'dexie'

const db = new Dexie('BlogManagerDB')

db.version(1).stores({
  blogs: '++id, title, url, created_at, updated_at',
  categories: '++id, &name',
  blogCategories: '[blogId+categoryId], blogId, categoryId',
})

export async function addBlog({ title, url, content_md, summary = '', categoryIds = [] }) {
  const now = new Date().toISOString()
  const id = await db.blogs.add({
    title,
    url,
    content_md,
    summary,
    created_at: now,
    updated_at: now,
  })
  if (categoryIds.length > 0) {
    await db.blogCategories.bulkAdd(
      categoryIds.map(catId => ({ blogId: id, categoryId: catId }))
    )
  }
  return id
}

export async function updateBlog(id, updates) {
  updates.updated_at = new Date().toISOString()
  await db.blogs.update(id, updates)
}

export async function deleteBlog(id) {
  await db.blogs.delete(id)
  await db.blogCategories.where('blogId').equals(id).delete()
}

export async function getBlog(id) {
  const blog = await db.blogs.get(id)
  if (!blog) return null
  const links = await db.blogCategories.where('blogId').equals(id).toArray()
  const categoryIds = links.map(l => l.categoryId)
  return { ...blog, categoryIds }
}

export async function listBlogs({ search = '', categoryId = null } = {}) {
  let blogs = await db.blogs.orderBy('created_at').reverse().toArray()

  if (categoryId !== null) {
    const links = await db.blogCategories.where('categoryId').equals(categoryId).toArray()
    const blogIds = new Set(links.map(l => l.blogId))
    blogs = blogs.filter(b => blogIds.has(b.id))
  }

  if (search) {
    const q = search.toLowerCase()
    blogs = blogs.filter(
      b => b.title.toLowerCase().includes(q) || b.content_md.toLowerCase().includes(q)
    )
  }

  return blogs
}

export async function setBlogCategories(blogId, categoryIds) {
  await db.blogCategories.where('blogId').equals(blogId).delete()
  if (categoryIds.length > 0) {
    await db.blogCategories.bulkAdd(
      categoryIds.map(catId => ({ blogId, categoryId: catId }))
    )
  }
}

export async function addCategory(name) {
  return db.categories.add({ name: name.trim() })
}

export async function updateCategory(id, name) {
  return db.categories.update(id, { name: name.trim() })
}

export async function deleteCategory(id) {
  await db.categories.delete(id)
  await db.blogCategories.where('categoryId').equals(id).delete()
}

export async function listCategories() {
  return db.categories.orderBy('name').toArray()
}

export async function getCategory(id) {
  return db.categories.get(id)
}

export async function exportAllData() {
  const [blogs, categories, blogCategories] = await Promise.all([
    db.blogs.toArray(),
    db.categories.toArray(),
    db.blogCategories.toArray(),
  ])
  return { blogs, categories, blogCategories, exportedAt: new Date().toISOString() }
}

export async function importAllData(data) {
  await db.transaction('rw', db.blogs, db.categories, db.blogCategories, async () => {
    await db.blogs.clear()
    await db.categories.clear()
    await db.blogCategories.clear()
    await db.blogs.bulkAdd(data.blogs)
    await db.categories.bulkAdd(data.categories)
    await db.blogCategories.bulkAdd(data.blogCategories)
  })
}

export { db }

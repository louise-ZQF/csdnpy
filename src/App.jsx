import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Library from './pages/Library'
import Import from './pages/Import'
import Detail from './pages/Detail'
import Categories from './pages/Categories'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Library />} />
        <Route path="/import" element={<Import />} />
        <Route path="/blog/:id" element={<Detail />} />
        <Route path="/categories" element={<Categories />} />
      </Routes>
    </Layout>
  )
}

import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import { listAllProducts, type Product } from '@/lib/api'
import { filterProductsWithImage } from '@/lib/productImage'
import { NavBar } from './home/NavBar'
import { HomeCatalog } from './home/HomeCatalog'
import { HomeNewsletter } from './home/HomeNewsletter'
import './Home.css'

export function Home() {
  const location = useLocation()
  const { user, loading, logout } = useAuthSession()
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState<string | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  const scrollToShop = useCallback(() => {
    document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleSearchToggle = useCallback(() => {
    setSearchOpen((open) => {
      const next = !open
      if (!next) {
        setSearchQuery('')
      } else {
        scrollToShop()
      }
      return next
    })
  }, [scrollToShop])

  const handleSearchSubmit = useCallback(() => {
    scrollToShop()
  }, [scrollToShop])

  const handleCategoryNavigate = useCallback(() => {
    setSearchOpen(false)
    setSearchQuery('')
  }, [])

  useEffect(() => {
    if (productsLoading) return
    const hash = location.hash.replace(/^#/, '')
    if (!hash.startsWith('category-')) return
    requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView({ block: 'start' })
    })
  }, [location.hash, productsLoading])

  useEffect(() => {
    let cancelled = false

    async function loadProducts() {
      setProductsLoading(true)
      setProductsError(null)
      try {
        const data = await listAllProducts()
        if (!cancelled) setProducts(filterProductsWithImage(data))
      } catch (err) {
        if (!cancelled) {
          setProductsError(
            err instanceof Error ? err.message : '상품을 불러오지 못했습니다.',
          )
        }
      } finally {
        if (!cancelled) setProductsLoading(false)
      }
    }

    loadProducts()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="home">
      <NavBar
        user={user}
        authLoading={loading}
        onLogout={logout}
        search={{
          open: searchOpen,
          query: searchQuery,
          onToggle: handleSearchToggle,
          onQueryChange: setSearchQuery,
          onSubmit: handleSearchSubmit,
        }}
        onCategoryNavigate={handleCategoryNavigate}
      />
      <HomeCatalog
        products={products}
        productsLoading={productsLoading}
        productsError={productsError}
        searchQuery={searchQuery}
      />
      <HomeNewsletter />
    </div>
  )
}

import { memo, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PRODUCT_CATEGORIES, type Product, type ProductCategory } from '@/lib/api'
import { HomeFooter } from './HomeFooter'
import { ProductColorSwatches } from '@/components/ProductColorSwatches'
import { getProductColorOptions } from '@/lib/productColors'
import { filterProductsBySearch } from '@/lib/productSearch'
import { formatPrice } from '@/pages/admin/productUtils'
import { HERO_IMAGE, HERO_LEAD, LOOKBOOK, homeCategorySectionId } from './content'

type HomeCatalogProps = {
  products: Product[]
  productsLoading: boolean
  productsError: string | null
  searchQuery?: string
}

function isNewArrival(createdAt?: string): boolean {
  if (!createdAt) return false
  const created = new Date(createdAt).getTime()
  if (Number.isNaN(created)) return false
  const twoWeeks = 14 * 24 * 60 * 60 * 1000
  return Date.now() - created < twoWeeks
}

function HomeCatalogComponent({
  products,
  productsLoading,
  productsError,
  searchQuery = '',
}: HomeCatalogProps) {
  const [brokenImageIds, setBrokenImageIds] = useState<Set<string>>(() => new Set())

  const visibleProducts = useMemo(() => {
    const withImages = products.filter((p) => !brokenImageIds.has(p._id))
    return filterProductsBySearch(withImages, searchQuery)
  }, [products, brokenImageIds, searchQuery])

  const trimmedQuery = searchQuery.trim()

  const productsByCategory = useMemo(() => {
    const buckets = new Map<ProductCategory, Product[]>()
    for (const cat of PRODUCT_CATEGORIES) {
      buckets.set(cat, [])
    }
    for (const product of visibleProducts) {
      const list = buckets.get(product.category)
      if (list) list.push(product)
    }
    return PRODUCT_CATEGORIES.map((category) => ({
      category,
      products: buckets.get(category) ?? [],
    })).filter((group) => group.products.length > 0)
  }, [visibleProducts])

  return (
    <>
      <section className="home-hero">
        <img
          className="home-hero__img"
          src={HERO_IMAGE}
          alt="??? ??? ?? ????"
          fetchPriority="high"
        />
        <div className="home-hero__overlay">
          <p className="home-hero__eyebrow">CURATED LIGHTING</p>
          <h1 className="home-hero__title">Light Your Space</h1>
          <p className="home-hero__lead">{HERO_LEAD}</p>
          <a className="home-hero__cta" href="#shop">
            SHOP LIGHTS
          </a>
        </div>
      </section>

      <section className="home-section" id="shop">
        <h2 className="home-section__title">FEATURED LIGHTS</h2>
        <p className="home-section__subtitle">
          MOOD ? TABLE ? OBJECT ? SPACE ? ACC
        </p>
        {trimmedQuery ? (
          <p className="home-section__search-result" role="status">
            &ldquo;{trimmedQuery}&rdquo; 검색 결과 {visibleProducts.length}개
          </p>
        ) : null}
        {productsLoading ? (
          <p className="home-section__status">??? ???? ??</p>
        ) : productsError ? (
          <p className="home-section__status home-section__status--error" role="alert">
            {productsError}
          </p>
        ) : visibleProducts.length === 0 ? (
          <p className="home-section__status">
            {trimmedQuery
              ? '검색 결과가 없습니다. 다른 키워드로 시도해 보세요.'
              : '등록된 상품이 없습니다.'}
          </p>
        ) : (
          <div className="home-catalog-by-category">
            {productsByCategory.map(({ category, products: categoryProducts }) => (
              <section
                key={category}
                id={homeCategorySectionId(category)}
                className="home-category"
                aria-labelledby={`home-category-${category}`}
              >
                <h3 id={`home-category-${category}`} className="home-category__title">
                  {category}
                </h3>
                <div className="home-products">
                  {categoryProducts.map((product) => (
                    <Link
                      key={product._id}
                      to={`/symbol/${product._id}`}
                      className="home-product"
                    >
                      <div className="home-product__media">
                        {isNewArrival(product.createdAt) && (
                          <span className="home-product__tag">NEW</span>
                        )}
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          onError={() => {
                            setBrokenImageIds((prev) =>
                              new Set(prev).add(product._id),
                            )
                          }}
                        />
                      </div>
                      <p className="home-product__category">{product.category}</p>
                      <div className="home-product__name-row">
                        <h3 className="home-product__name">{product.name}</h3>
                        <ProductColorSwatches
                          colors={getProductColorOptions(product)}
                          size="sm"
                        />
                      </div>
                      <p className="home-product__price">
                        {formatPrice(product.price)}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </section>

      <section className="home-lookbook-intro" aria-label="룩북">
        <p className="home-lookbook-intro__eyebrow">LUMIJEONG LOOKBOOK</p>
        <h2 className="home-lookbook-intro__title">빛으로 완성하는 장면</h2>
        <p className="home-lookbook-intro__copy">
          스위치 하나가 공간의 분위기를 바꿉니다. 우리가 고른 조명이 실제 집에서
          어떻게 살아 움직이는지, 네 가지 장면으로 담았습니다.
        </p>
      </section>

      {LOOKBOOK.map((item) => (
        <section key={item.no} className="home-lookbook">
          <img src={item.image} alt={item.title} loading="lazy" />
          <div className="home-lookbook__shade" aria-hidden />
          <div className="home-lookbook__caption">
            <span className="home-lookbook__no">{item.no}</span>
            <p className="home-lookbook__eyebrow">{item.eyebrow}</p>
            <h2>{item.title}</h2>
            <p className="home-lookbook__copy">{item.copy}</p>
          </div>
        </section>
      ))}

      <HomeFooter />
    </>
  )
}

export const HomeCatalog = memo(HomeCatalogComponent)

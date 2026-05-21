export function getApiBase(): string {
  const v = import.meta.env.VITE_API_BASE_URL
  if (typeof v === 'string' && v.length > 0) return v.replace(/\/$/, '')
  return '/api'
}

export async function getHealth(): Promise<{ ok: boolean }> {
  const res = await fetch(`${getApiBase()}/health`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<{ ok: boolean }>
}

export type PublicUser = {
  _id: string
  email: string
  name: string
  user_type: string
  address?: string
  marketingOptIn?: boolean
  consentAgreedAt?: string
  createdAt?: string
  updatedAt?: string
}

export async function listUsers(): Promise<PublicUser[]> {
  const res = await fetch(`${getApiBase()}/users`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<PublicUser[]>
}

export type CreateUserPayload = {
  email: string
  name: string
  password: string
  user_type?: string
  address?: string
  marketingOptIn?: boolean
}

/** `POST /api/users` — 서버에서 MongoDB `User` 문서로 저장 */
export async function createUser(
  body: CreateUserPayload,
): Promise<PublicUser> {
  const res = await fetch(`${getApiBase()}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as
    | PublicUser
    | { message?: string }
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'message' in data
        ? String((data as { message?: string }).message)
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return data as PublicUser
}

export type LoginPayload = {
  email: string
  password: string
}

export type LoginResponse = {
  message: string
  token: string
  tokenType: 'Bearer'
  expiresIn: string
  user: PublicUser
}

const AUTH_TOKEN_KEY = 'auth_token'
const AUTH_USER_KEY = 'auth_user'

/** `POST /api/auth/login` — `auth.controller.js` → JWT + 유저 정보 */
export async function login(body: LoginPayload): Promise<LoginResponse> {
  const res = await fetch(`${getApiBase()}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as
    | LoginResponse
    | { message?: string }
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'message' in data
        ? String((data as { message?: string }).message)
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return data as LoginResponse
}

export function saveAuthToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

export function clearAuthToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY)
}

/** 로그인 응답(토큰 + 유저)을 브라우저에 저장 */
export function saveAuthSession(res: LoginResponse): void {
  saveAuthToken(res.token)
  saveAuthUser(res.user)
}

export function saveAuthUser(user: PublicUser): void {
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
}

export function getAuthUser(): PublicUser | null {
  const raw = localStorage.getItem(AUTH_USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as PublicUser
  } catch {
    return null
  }
}

export function clearAuthSession(): void {
  clearAuthToken()
  localStorage.removeItem(AUTH_USER_KEY)
}

export function isLoggedIn(): boolean {
  return Boolean(getAuthToken())
}

export async function getMe(): Promise<{ user: PublicUser }> {
  const token = getAuthToken()
  if (!token) throw new Error('로그인이 필요합니다.')
  const res = await fetch(`${getApiBase()}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = (await res.json().catch(() => ({}))) as
    | { user: PublicUser }
    | { message?: string }
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'message' in data
        ? String((data as { message?: string }).message)
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  return data as { user: PublicUser }
}

export const PRODUCT_CATEGORIES = [
  'MOOD',
  'TABLE',
  'OBJECT',
  'SPACE',
  'ACC',
] as const

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number]

export type ProductColorOption = {
  name: string
  hex: string
}

export type Product = {
  _id: string
  sku: string
  name: string
  price: number
  category: ProductCategory
  image: string
  /** 상세 페이지 갤러리용 추가 이미지 (대표이미지 제외) */
  images?: string[]
  /** 선택 가능 색상 (이름 + 표시 hex) */
  colors?: ProductColorOption[]
  description?: string
  stock: number
  createdAt?: string
  updatedAt?: string
}

export type CreateProductPayload = {
  sku: string
  name: string
  price: number
  category: ProductCategory
  image: string
  images?: string[]
  colors?: ProductColorOption[]
  stock: number
  description?: string
}

export type UpdateProductPayload = Partial<CreateProductPayload>

async function parseApiError(res: Response): Promise<never> {
  const data = (await res.json().catch(() => ({}))) as { message?: string }
  const msg =
    typeof data === 'object' && data && 'message' in data
      ? String(data.message)
      : `HTTP ${res.status}`
  throw new Error(msg)
}

function authHeaders(): HeadersInit {
  const token = getAuthToken()
  if (!token) throw new Error('로그인이 필요합니다.')
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export const PRODUCTS_PAGE_SIZE = 5

export type ProductPagination = {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export type ListProductsResponse = {
  products: Product[]
  pagination: ProductPagination
}

export type ListProductsParams = {
  category?: string
  search?: string
  page?: number
  limit?: number
}

/** `GET /api/products` — page/limit 기본값 1, 5 */
export async function listProducts(
  params?: ListProductsParams,
): Promise<ListProductsResponse> {
  const sp = new URLSearchParams()
  sp.set('page', String(params?.page ?? 1))
  sp.set('limit', String(params?.limit ?? PRODUCTS_PAGE_SIZE))
  if (params?.category) sp.set('category', params.category)
  if (params?.search?.trim()) sp.set('search', params.search.trim())
  const res = await fetch(`${getApiBase()}/products?${sp}`)
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<ListProductsResponse>
}

const ALL_PRODUCTS_FETCH_LIMIT = 100

/** 모든 페이지를 순회해 전체 상품 목록 반환 */
export async function listAllProducts(
  params?: Omit<ListProductsParams, 'page' | 'limit'>,
): Promise<Product[]> {
  const items: Product[] = []
  let page = 1
  let hasNext = true

  while (hasNext) {
    const { products, pagination } = await listProducts({
      ...params,
      page,
      limit: ALL_PRODUCTS_FETCH_LIMIT,
    })
    items.push(...products)
    hasNext = pagination.hasNextPage
    page += 1
  }

  return items
}

/** `GET /api/products/:id` */
export async function getProduct(id: string): Promise<Product> {
  const res = await fetch(`${getApiBase()}/products/${id}`)
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<Product>
}

export type CreateProductResponse = {
  message: string
  product: Product
}

/** `POST /api/products` — 상품 등록 (관리자) */
export async function createProduct(
  body: CreateProductPayload,
): Promise<CreateProductResponse> {
  const res = await fetch(`${getApiBase()}/products`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as
    | CreateProductResponse
    | Product
    | { message?: string }
  if (!res.ok) {
    const msg =
      typeof data === 'object' && data && 'message' in data
        ? String((data as { message?: string }).message)
        : `HTTP ${res.status}`
    throw new Error(msg)
  }
  if (data && typeof data === 'object' && 'product' in data) {
    return data as CreateProductResponse
  }
  return { message: '상품이 등록되었습니다.', product: data as Product }
}

/** `PATCH /api/products/:id` — 관리자 */
export async function updateProduct(
  id: string,
  body: UpdateProductPayload,
): Promise<Product> {
  const res = await fetch(`${getApiBase()}/products/${id}`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(body),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<Product>
}

/** `DELETE /api/products/:id` — 관리자 */
export async function deleteProduct(id: string): Promise<void> {
  const res = await fetch(`${getApiBase()}/products/${id}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!res.ok && res.status !== 204) await parseApiError(res)
}

export type CartItem = {
  _id: string
  product: Product
  quantity: number
  unitPrice?: number
  /** 선택 옵션 (예: 블랙, 화이트) */
  color?: string
}

export type Cart = {
  _id: string
  user: string
  items: CartItem[]
  createdAt?: string
  updatedAt?: string
}

export type CartResponse = {
  message?: string
  cart: Cart
}

function cartAuthHeaders(): HeadersInit {
  const token = getAuthToken()
  if (!token) throw new Error('로그인이 필요합니다.')
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

/** `GET /api/cart` */
export async function getCart(): Promise<CartResponse> {
  const res = await fetch(`${getApiBase()}/cart`, {
    headers: cartAuthHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<CartResponse>
}

export function getCartItemCount(cart: Cart | null | undefined): number {
  if (!cart?.items?.length) return 0
  return cart.items.reduce((sum, item) => sum + item.quantity, 0)
}

export type AddCartItemPayload = {
  productId: string
  quantity?: number
  color?: string
}

/** `POST /api/cart/items` */
export async function addCartItem(body: AddCartItemPayload): Promise<CartResponse> {
  const res = await fetch(`${getApiBase()}/cart/items`, {
    method: 'POST',
    headers: cartAuthHeaders(),
    body: JSON.stringify(body),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<CartResponse>
}

/** `PATCH /api/cart/items/:itemId` */
export async function updateCartItem(
  itemId: string,
  body: { quantity?: number; color?: string },
): Promise<CartResponse> {
  const res = await fetch(`${getApiBase()}/cart/items/${itemId}`, {
    method: 'PATCH',
    headers: cartAuthHeaders(),
    body: JSON.stringify(body),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<CartResponse>
}

/** `DELETE /api/cart/items/:itemId` */
export async function removeCartItem(itemId: string): Promise<CartResponse> {
  const res = await fetch(`${getApiBase()}/cart/items/${itemId}`, {
    method: 'DELETE',
    headers: cartAuthHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<CartResponse>
}

/** `DELETE /api/cart` */
export async function clearCart(): Promise<CartResponse> {
  const res = await fetch(`${getApiBase()}/cart`, {
    method: 'DELETE',
    headers: cartAuthHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<CartResponse>
}

export type OrderStatus =
  | 'paid'
  | 'preparing'
  | 'shipping'
  | 'delivered'
  | 'cancelled'
  | 'refunded'

export type OrderItem = {
  _id: string
  product: string
  sku: string
  name: string
  image: string
  category?: string
  color?: string
  colorHex?: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type OrderShipping = {
  recipientName: string
  phone: string
  postalCode: string
  address1: string
  address2?: string
  deliveryMemo?: string
}

export type OrderPricing = {
  subtotal: number
  shippingFee: number
  discount: number
  totalAmount: number
}

export type OrderPayment = {
  method?: string
  status: 'pending' | 'completed' | 'failed'
  paidAt?: string
  transactionId?: string
  merchantUid?: string
}

export type OrderGift = {
  id: string
  name: string
}

export type Order = {
  _id: string
  orderNo: string
  user: string | PublicUser
  status: OrderStatus
  items: OrderItem[]
  shipping: OrderShipping
  deliveryMethod?: 'parcel' | 'pickup'
  gift?: OrderGift
  pricing: OrderPricing
  payment: OrderPayment
  cartItemIds?: string[]
  customerNote?: string
  orderedAt?: string
  paidAt?: string
  shippedAt?: string
  deliveredAt?: string
  cancelledAt?: string
  cancelReason?: string
  review?: OrderReview
  createdAt?: string
  updatedAt?: string
}

export type OrderReview = {
  content: string
  /** @deprecated 단일 이미지 — `images` 사용 */
  image?: string
  images?: string[]
  createdAt?: string
}

export type SubmitOrderReviewPayload = {
  content: string
  images?: string[]
}

export type CreateOrderPayload = {
  cartItemIds: string[]
  shipping: OrderShipping
  deliveryMethod: 'parcel' | 'pickup'
  paymentMethod: 'card' | 'bank_transfer' | 'naver_pay' | 'kakao_pay'
  gift: { id: string }
  customerNote?: string
  /** Portone 결제 완료 후 전달 */
  imp_uid?: string
  merchant_uid?: string
  paid_amount?: number
}

export type OrderResponse = {
  message?: string
  order: Order
  alreadyProcessed?: boolean
}

export class OrderApiError extends Error {
  paymentCancelled?: boolean
  paymentLookupFailed?: boolean

  constructor(
    message: string,
    options?: { paymentCancelled?: boolean; paymentLookupFailed?: boolean },
  ) {
    super(message)
    this.name = 'OrderApiError'
    this.paymentCancelled = options?.paymentCancelled
    this.paymentLookupFailed = options?.paymentLookupFailed
  }
}

export type ListOrdersResponse = {
  orders: Order[]
}

export type ListOrdersAdminResponse = {
  orders: Order[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

function orderAuthHeaders(): HeadersInit {
  return cartAuthHeaders()
}

/** `POST /api/orders` */
export async function createOrder(body: CreateOrderPayload): Promise<OrderResponse> {
  const res = await fetch(`${getApiBase()}/orders`, {
    method: 'POST',
    headers: orderAuthHeaders(),
    body: JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as OrderResponse & {
    message?: string
    paymentCancelled?: boolean
    paymentLookupFailed?: boolean
  }
  if (!res.ok) {
    throw new OrderApiError(data.message ?? `HTTP ${res.status}`, {
      paymentCancelled: data.paymentCancelled === true,
      paymentLookupFailed: data.paymentLookupFailed === true,
    })
  }
  return data
}

/** 결제 직후 Portone 상태 반영 지연 대비 재시도 */
export async function createOrderAfterPayment(
  body: CreateOrderPayload,
  maxAttempts = 6,
): Promise<OrderResponse> {
  let lastError: unknown
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await createOrder(body)
    } catch (err) {
      lastError = err
      const msg = err instanceof Error ? err.message : ''
      const retryable =
        /지연|확인되지 않았|완료되지 않았/.test(msg) &&
        !(err instanceof OrderApiError && err.paymentCancelled) &&
        !(err instanceof OrderApiError && err.paymentLookupFailed)
      if (retryable && attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 600))
        continue
      }
      throw err
    }
  }
  throw lastError
}

/** `GET /api/orders` */
export async function listMyOrders(): Promise<ListOrdersResponse> {
  const res = await fetch(`${getApiBase()}/orders`, {
    headers: orderAuthHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<ListOrdersResponse>
}

/** `POST /api/orders/:id/review` — 배송 완료 주문 리뷰 등록·수정 */
export async function submitOrderReview(
  id: string,
  body: SubmitOrderReviewPayload,
): Promise<OrderResponse> {
  const res = await fetch(`${getApiBase()}/orders/${id}/review`, {
    method: 'POST',
    headers: orderAuthHeaders(),
    body: JSON.stringify(body),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<OrderResponse>
}

/** `POST /api/orders/:id/cancel` — 고객 주문 취소 */
export async function cancelMyOrder(id: string): Promise<OrderResponse> {
  const res = await fetch(`${getApiBase()}/orders/${id}/cancel`, {
    method: 'POST',
    headers: orderAuthHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<OrderResponse>
}

/** `GET /api/orders/:id` */
export async function getOrder(id: string): Promise<OrderResponse> {
  const res = await fetch(`${getApiBase()}/orders/${id}`, {
    headers: orderAuthHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<OrderResponse>
}

export type AdminDashboardStats = {
  totalSales: number
  salesTrendPct: number
  orderCount: number
  ordersTrendPct: number
  newCustomers: number
  customersTrendPct: number
  lowStockCount: number
}

export type AdminMonthlySales = {
  year: number
  month: number
  label: string
  revenue: number
}

export type AdminPopularProduct = {
  rank: number
  productId: string
  name: string
  image: string
  sold: number
  revenue: number
}

export type AdminRecentOrder = {
  _id: string
  orderNo: string
  status: OrderStatus
  totalAmount: number
  createdAt?: string
  customerName: string
  customerEmail: string
}

export type AdminDashboardResponse = {
  stats: AdminDashboardStats
  monthlySales: AdminMonthlySales[]
  popularProducts: AdminPopularProduct[]
  recentOrders: AdminRecentOrder[]
}

/** `GET /api/admin/dashboard` */
export async function getAdminDashboard(): Promise<AdminDashboardResponse> {
  const res = await fetch(`${getApiBase()}/admin/dashboard`, {
    headers: authHeaders(),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<AdminDashboardResponse>
}

export const CUSTOMERS_PAGE_SIZE = 20

export type AdminCustomer = PublicUser & {
  orderCount: number
  totalSpent: number
}

export type ListCustomersAdminResponse = {
  customers: AdminCustomer[]
  pagination: ProductPagination
}

/** `GET /api/admin/customers` */
export async function listCustomersAdmin(params?: {
  page?: number
  limit?: number
  search?: string
}): Promise<ListCustomersAdminResponse> {
  const q = new URLSearchParams()
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  if (params?.search?.trim()) q.set('search', params.search.trim())
  const qs = q.toString()
  const res = await fetch(
    `${getApiBase()}/admin/customers${qs ? `?${qs}` : ''}`,
    { headers: authHeaders() },
  )
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<ListCustomersAdminResponse>
}

/** `GET /api/orders/admin/list` */
export async function listOrdersAdmin(params?: {
  page?: number
  limit?: number
  status?: OrderStatus
}): Promise<ListOrdersAdminResponse> {
  const q = new URLSearchParams()
  if (params?.page) q.set('page', String(params.page))
  if (params?.limit) q.set('limit', String(params.limit))
  if (params?.status) q.set('status', params.status)
  const qs = q.toString()
  const res = await fetch(
    `${getApiBase()}/orders/admin/list${qs ? `?${qs}` : ''}`,
    { headers: authHeaders() },
  )
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<ListOrdersAdminResponse>
}

/** `PATCH /api/orders/:id/status` */
export async function updateOrderStatus(
  id: string,
  body: { status: OrderStatus; cancelReason?: string },
): Promise<OrderResponse> {
  const res = await fetch(`${getApiBase()}/orders/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(body),
  })
  if (!res.ok) await parseApiError(res)
  return res.json() as Promise<OrderResponse>
}

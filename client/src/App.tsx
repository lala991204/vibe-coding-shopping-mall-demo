import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminDashboard } from '@/pages/admin/AdminDashboard'
import { AdminLayout } from '@/pages/admin/AdminLayout'
import { AdminOrders } from '@/pages/admin/AdminOrders'
import { AdminCustomers } from '@/pages/admin/AdminCustomers'
import { AdminAnalytics } from '@/pages/admin/AdminAnalytics'
import { AdminSettings } from '@/pages/admin/AdminSettings'
import { AdminProductForm } from '@/pages/admin/AdminProductForm'
import { AdminProducts } from '@/pages/admin/AdminProducts'
import { CartPage } from '@/pages/cart/Cart'
import { CheckoutPage } from '@/pages/checkout/Checkout'
import { OrderCompletePage } from '@/pages/checkout/OrderComplete'
import { MyOrdersPage } from '@/pages/orders/MyOrders'
import { Home } from '@/pages/Home'
import { Login } from '@/pages/Login'
import { Signup } from '@/pages/Signup'
import { SymbolDetail } from '@/pages/symbol/SymbolDetail'
import '@/App.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/symbol/:id" element={<SymbolDetail />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/orders" element={<MyOrdersPage />} />
        <Route path="/orders/failed" element={<OrderCompletePage />} />
        <Route path="/orders/:id/complete" element={<OrderCompletePage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/new" element={<AdminProductForm />} />
          <Route path="products/:id/edit" element={<AdminProductForm />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="analytics" element={<AdminAnalytics />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Routes>
    </BrowserRouter>
  )
}

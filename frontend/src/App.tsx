import { Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './contexts/AuthContext'
import { CategoriesProvider } from './contexts/CategoriesContext'
import { CartProvider } from './contexts/CartContext'
import { WishlistProvider } from './contexts/WishlistContext'
import { ScrollToTop } from './components/ScrollToTop'
import { RequireAdmin, RequireAuth } from './components/RouteGuards'
import { CustomerLayout } from './layouts/CustomerLayout'
import { AccountLayout } from './layouts/AccountLayout'
import { AdminLayout } from './layouts/AdminLayout'
import { HomePage } from './pages/HomePage'
import { ShopPage } from './pages/ShopPage'
import { CategoriesPage } from './pages/CategoriesPage'
import { ProductPage } from './pages/ProductPage'
import { CartPage } from './pages/CartPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { OrderConfirmationPage } from './pages/OrderConfirmationPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { AccountProfilePage } from './pages/account/AccountProfilePage'
import { AccountOrdersPage } from './pages/account/AccountOrdersPage'
import { AccountOrderDetailPage } from './pages/account/AccountOrderDetailPage'
import { AccountWishlistPage } from './pages/account/AccountWishlistPage'
import { AccountAddressesPage } from './pages/account/AccountAddressesPage'
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage'
import { AdminProductsPage } from './pages/admin/AdminProductsPage'
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage'
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage'
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage'
import { AdminOrderDetailPage } from './pages/admin/AdminOrderDetailPage'
import { AdminSalesPage } from './pages/admin/AdminSalesPage'
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage'

export default function App() {
  return (
    <AuthProvider>
      <CategoriesProvider>
        <CartProvider>
          <WishlistProvider>
            <ScrollToTop />
            <Routes>
              <Route element={<CustomerLayout />}>
                <Route index element={<HomePage />} />
                <Route path="shop" element={<ShopPage />} />
                <Route path="categories" element={<CategoriesPage />} />
                <Route path="product/:slug" element={<ProductPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />

                <Route element={<RequireAuth />}>
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route
                    path="order-confirmation/:orderNumber"
                    element={<OrderConfirmationPage />}
                  />
                  <Route path="account" element={<AccountLayout />}>
                    <Route index element={<AccountProfilePage />} />
                    <Route path="orders" element={<AccountOrdersPage />} />
                    <Route
                      path="orders/:orderNumber"
                      element={<AccountOrderDetailPage />}
                    />
                    <Route path="wishlist" element={<AccountWishlistPage />} />
                    <Route
                      path="addresses"
                      element={<AccountAddressesPage />}
                    />
                  </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route element={<RequireAdmin />}>
                <Route path="admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="inventory" element={<AdminInventoryPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route
                    path="orders/:orderNumber"
                    element={<AdminOrderDetailPage />}
                  />
                  <Route path="sales" element={<AdminSalesPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                </Route>
              </Route>
            </Routes>

            <Toaster
              position="top-right"
              richColors
              closeButton
              toastOptions={{
                style: {
                  background: '#fbf8f1',
                  border: '1px solid rgba(34, 51, 43, 0.12)',
                  color: '#22332b',
                },
              }}
            />
          </WishlistProvider>
        </CartProvider>
      </CategoriesProvider>
    </AuthProvider>
  )
}

import { Outlet } from 'react-router-dom'
import { CartDrawer } from '../components/CartDrawer'
import { Footer } from '../components/Footer'
import { Header } from '../components/Header'

export function CustomerLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  )
}

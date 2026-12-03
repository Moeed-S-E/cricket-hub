import { Search, ShoppingCart, UserRound } from 'lucide-react'
import Input from './ui/Input'

function Navbar() {
  return (
    <header className="bg-storefront-surface px-5 py-4 text-storefront-ink shadow-md shadow-storefront-border">
      <nav aria-label="Main navigation" className="mx-auto flex max-w-7xl items-center justify-between gap-6">
        <a href="/" aria-label="CricketHub home" className="shrink-0">
          <img src="/logo.webp" alt="CricketHub Logo" className="h-12 w-auto" />
        </a>

        <div className="hidden items-center gap-7 md:flex">
          <a href="/" className="transition-colors hover:text-storefront-accent">Home</a>
          <a href="/products" className="transition-colors hover:text-storefront-accent">Product</a>
          <a href="/about" className="transition-colors hover:text-storefront-accent">About</a>
          <a href="/contact" className="transition-colors hover:text-storefront-accent">Contact</a>
        </div>

        <div className="flex items-center gap-4">
          <form action="/products" method="get" role="search" className="hidden items-center rounded-full border border-current/20 px-3 py-2 focus-within:border-current/50 sm:flex">
            <Input variant="search" type="search" name="q" placeholder="Search products..." aria-label="Search products" className="w-32 sm:w-48" />
            <button type="submit" aria-label="Search" className="ml-2 shrink-0 transition-colors hover:text-storefront-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
              <Search size={19} aria-hidden="true" />
            </button>
          </form>

          <a href="/cart" aria-label="Cart" className="transition-colors hover:text-storefront-accent">
            <ShoppingCart size={22} aria-hidden="true" />
          </a>

          <details className="relative">
            <summary aria-label="Open profile menu" className="flex cursor-pointer list-none items-center transition-colors hover:text-storefront-accent">
              <UserRound size={22} aria-hidden="true" />
            </summary>
            <div className="absolute right-0 top-full z-10 mt-3 min-w-36 rounded-lg bg-white py-2 text-storefront-ink shadow-lg">
              <a href="/profile" className="block px-4 py-2 hover:bg-black/5">Profile</a>
              <a href="/orders" className="block px-4 py-2 hover:bg-black/5">Order</a>
              <a href="/cart" className="block px-4 py-2 hover:bg-black/5">Cart</a>
              <a href="/login" className="block px-4 py-2 hover:bg-black/5">Login</a>
            </div>
          </details>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
import { Link } from 'react-router-dom'
import { Truck, Lock, RotateCcw, Phone, Mail, MapPin } from 'lucide-react'

const currentYear = new Date().getFullYear()

const SHOP_LINKS = [
  { label: 'Bats', to: '/products?category=bats' },
  { label: 'Balls', to: '/products?category=balls' },
  { label: 'Batting Pads', to: '/products?category=batting-pads' },
  { label: 'Batting Gloves', to: '/products?category=batting-gloves' },
  { label: 'Helmets', to: '/products?category=helmets' },
  { label: 'Clothing', to: '/products?category=clothing' },
  { label: 'Shoes', to: '/products?category=shoes' },
  { label: 'Bags', to: '/products?category=bags' },
  { label: 'Cricket Kits', to: '/products?category=cricket-kits' },
  { label: 'Stumps', to: '/products?category=stumps' },
]

const BRAND_LINKS = [
  { label: 'Kookaburra', to: '/products?brand=kookaburra' },
  { label: 'Gray-Nicolls', to: '/products?brand=gray-nicolls' },
  { label: 'SG', to: '/products?brand=sg' },
  { label: 'SS', to: '/products?brand=ss' },
  { label: 'CA Sports', to: '/products?brand=ca-sports' },
  { label: 'Gunn & Moore', to: '/products?brand=gunn-moore' },
  { label: 'Masuri', to: '/products?brand=masuri' },
  { label: 'Adidas', to: '/products?brand=adidas' },
]

const ACCOUNT_LINKS = [
  { label: 'My Account', to: '/profile' },
  { label: 'My Orders', to: '/orders' },
  { label: 'Wishlist', to: '/wishlist' },
  { label: 'Shopping Cart', to: '/cart' },
]

const COMPANY_LINKS = [
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
  { label: 'Careers', to: '/careers' },
]

function FooterHeading({ children }) {
  return (
    <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-white/50">
      {children}
    </h4>
  )
}

function FooterLink({ to, children }) {
  return (
    <li>
      <Link
        to={to}
        className="text-sm text-white/70 transition-colors hover:text-storefront-sale"
      >
        {children}
      </Link>
    </li>
  )
}

export default function Footer() {
  return (
    <footer className="bg-storefront-ink text-white">
      {/* ── Main footer grid ── */}
      <div className="mx-auto max-w-7xl px-5 py-14">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-3 lg:grid-cols-5">
          {/* Brand column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link
              to="/"
              className="text-2xl font-black tracking-tight text-storefront-sale no-underline"
            >
              Cricket<span className="text-white">Hub</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/60">
              Pakistan's premier online cricket equipment store. Trusted by club players, coaches, and professionals since 2026.
            </p>

            {/* Trust badges */}
            <div className="mt-5 flex flex-wrap gap-3">
              {[
                { icon: Truck, label: 'Free Shipping' },
                { icon: Lock, label: 'Secure' },
                { icon: RotateCcw, label: 'Returns' },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="flex items-center gap-1.5 rounded-sm bg-white/10 px-2.5 py-1 text-xs text-white/70"
                >
                  <Icon aria-hidden="true" className="h-3.5 w-3.5" />
                  {label}
                </span>
              ))}
            </div>

            {/* Contact */}
            <div className="mt-5 flex flex-col gap-1 text-xs text-white/50">
              <span className="flex items-center gap-2"><Phone aria-hidden="true" className="h-3.5 w-3.5" /> +92-300-1111111</span>
              <span className="flex items-center gap-2"><Mail aria-hidden="true" className="h-3.5 w-3.5" /> support@crickethub.pk</span>
              <span className="flex items-center gap-2"><MapPin aria-hidden="true" className="h-3.5 w-3.5" /> Lahore, Pakistan</span>
            </div>
          </div>

          {/* Shop by Category */}
          <div>
            <FooterHeading>Shop</FooterHeading>
            <ul className="flex flex-col gap-2">
              {SHOP_LINKS.map((l) => (
                <FooterLink key={l.to} to={l.to}>{l.label}</FooterLink>
              ))}
            </ul>
          </div>

          {/* Brands */}
          <div>
            <FooterHeading>Brands</FooterHeading>
            <ul className="flex flex-col gap-2">
              {BRAND_LINKS.map((l) => (
                <FooterLink key={l.to} to={l.to}>{l.label}</FooterLink>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <FooterHeading>Account</FooterHeading>
            <ul className="flex flex-col gap-2">
              {ACCOUNT_LINKS.map((l) => (
                <FooterLink key={l.to} to={l.to}>{l.label}</FooterLink>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <FooterHeading>Company</FooterHeading>
            <ul className="flex flex-col gap-2">
              {COMPANY_LINKS.map((l) => (
                <FooterLink key={l.to} to={l.to}>{l.label}</FooterLink>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* ── Payment & Bottom bar ── */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-4 md:flex-row">
          {/* Copyright */}
          <p className="text-xs text-white/40">
            © {currentYear} CricketHub Pvt Ltd · All rights reserved
          </p>
      </div>
      </div>
    </footer>
  )
}

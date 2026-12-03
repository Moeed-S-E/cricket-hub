const currentYear = new Date().getFullYear()

function Footer() {
  return (
    <footer className="bg-black px-5 py-6 text-white">
        <div className="flex w-full items-center justify-center pb-4">
            <strong className="text-center text-8xl font-bold text-storefront-sale">CricketHub</strong>
            </div>
      <div className="flex max-w-7xl flex-col items-center justify-between gap-4 sm:flex-row">
        <p className="text-sm">© {currentYear} CricketHub</p>

        <nav aria-label="Footer navigation" className="flex gap-5 text-sm">
          <a className="hover:text-storefront-sale" href="/about">
            About
          </a>
          <a className="hover:text-storefront-sale" href="/contact">
            Contact
          </a>
        </nav>
      </div>
    </footer>
  )
}

export default Footer

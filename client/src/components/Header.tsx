import { Link } from "wouter";

export default function Header() {
  return (
    <header className="bg-white shadow-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-2">
            <Link href="/">
              <a className="flex items-center space-x-2">
                <div className="text-primary">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 7v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2zm2 0h12v10H6V7zm5 9h6v-2h-6v2zm0-4h6v-2h-6v2z"/>
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg font-bold text-neutral-800 font-heading">BANK STATEMENT CONVERTER</h1>
                </div>
              </a>
            </Link>
          </div>
          <nav className="hidden md:flex space-x-8 items-center">
            <Link href="/pricing">
              <a className="text-neutral-600 hover:text-primary text-sm font-medium">Pricing</a>
            </Link>
            <Link href="/credits">
              <a className="text-neutral-600 hover:text-primary text-sm font-medium">Credits (42)</a>
            </Link>
            <Link href="/documents">
              <a className="text-neutral-600 hover:text-primary text-sm font-medium">Documents</a>
            </Link>
            <Link href="/settings">
              <a className="text-neutral-600 hover:text-primary text-sm font-medium">Settings</a>
            </Link>
            <Link href="/signout">
              <a className="text-neutral-600 hover:text-primary text-sm font-medium">Sign out</a>
            </Link>
            <div className="relative">
              <button className="flex items-center text-sm font-medium text-neutral-600 hover:text-primary">
                English
                <svg className="ml-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>
            </div>
          </nav>
          <button className="md:hidden">
            <span className="material-icons text-neutral-700">menu</span>
          </button>
        </div>
      </div>
    </header>
  );
}

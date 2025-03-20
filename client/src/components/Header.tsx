import { Link } from "wouter";

export default function Header() {
  return (
    <header className="bg-white border-b border-neutral-200 shadow-sm">
      <div className="app-container py-3">
        <div className="flex justify-between items-center">
          <div className="flex items-center">
            <Link href="/">
              <div className="flex items-center cursor-pointer gap-3">
                <div className="bg-neutral-800 text-white p-2 rounded-md">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 7v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2zm2 0h12v10H6V7zm5 9h6v-2h-6v2zm0-4h6v-2h-6v2z"/>
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg font-semibold text-neutral-800">Bank Statement Converter</h1>
                </div>
              </div>
            </Link>
          </div>
          <nav className="hidden md:flex items-center space-x-6">
            <Link href="/pricing">
              <span className="text-neutral-600 hover:text-neutral-900 text-sm font-medium cursor-pointer">Pricing</span>
            </Link>
            <Link href="/credits">
              <span className="text-neutral-600 hover:text-neutral-900 text-sm font-medium cursor-pointer">Credits</span>
            </Link>
            <Link href="/documents">
              <span className="text-neutral-600 hover:text-neutral-900 text-sm font-medium cursor-pointer">Documents</span>
            </Link>
            <Link href="/settings">
              <span className="text-neutral-600 hover:text-neutral-900 text-sm font-medium cursor-pointer">Settings</span>
            </Link>
            <div className="pl-6 border-l border-neutral-200">
              <Link href="/signout">
                <span className="text-neutral-600 hover:text-neutral-900 text-sm font-medium cursor-pointer">Sign out</span>
              </Link>
            </div>
          </nav>
          <button className="md:hidden text-neutral-700 p-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}

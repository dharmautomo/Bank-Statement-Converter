import { Link } from "wouter";

export default function Header() {
  return (
    <header className="bg-white border-b-4 border-primary">
      <div className="bauhaus-container">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center">
            <Link href="/">
              <a className="flex items-center">
                <div className="bg-primary text-white p-2 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 7v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2zm2 0h12v10H6V7zm5 9h6v-2h-6v2zm0-4h6v-2h-6v2z"/>
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg uppercase tracking-widest font-bold text-black">BANK STATEMENT CONVERTER</h1>
                </div>
              </a>
            </Link>
          </div>
          <nav className="hidden md:grid grid-flow-col gap-6 items-center">
            <Link href="/pricing">
              <a className="text-black hover:text-primary text-sm font-medium uppercase tracking-wider">Pricing</a>
            </Link>
            <Link href="/credits">
              <a className="text-black hover:text-primary text-sm font-medium uppercase tracking-wider">Credits</a>
            </Link>
            <Link href="/documents">
              <a className="text-black hover:text-primary text-sm font-medium uppercase tracking-wider">Documents</a>
            </Link>
            <Link href="/settings">
              <a className="text-black hover:text-primary text-sm font-medium uppercase tracking-wider">Settings</a>
            </Link>
            <div className="pl-3 border-l-2 border-black">
              <Link href="/signout">
                <a className="text-black hover:text-primary text-sm font-bold uppercase tracking-wider">Sign out</a>
              </Link>
            </div>
          </nav>
          <button className="md:hidden bg-black text-white p-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}

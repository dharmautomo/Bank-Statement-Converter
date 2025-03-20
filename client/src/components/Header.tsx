import { Link } from "wouter";

export default function Header() {
  return (
    <header className="bg-white border-b-4 border-black">
      <div className="bauhaus-container">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center">
            <Link href="/">
              <div className="flex items-center cursor-pointer">
                <div className="bg-black text-white p-2 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M4 7v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2zm2 0h12v10H6V7zm5 9h6v-2h-6v2zm0-4h6v-2h-6v2z"/>
                  </svg>
                </div>
                <div>
                  <h1 className="text-lg uppercase tracking-widest font-bold text-black">BANK STATEMENT CONVERTER</h1>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}

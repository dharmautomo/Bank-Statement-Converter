export default function Footer() {
  return (
    <footer className="bg-white border-t border-neutral-200 py-6 mt-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="text-neutral-500 text-sm mb-4 md:mb-0">
            Copyright © {new Date().getFullYear()} Bank Statement Converter Ltd.
          </div>
          <div className="flex flex-wrap space-x-4 text-sm justify-center">
            <a href="#" className="text-neutral-500 hover:text-primary">Earn Credits</a>
            <span className="text-neutral-300">|</span>
            <a href="#" className="text-neutral-500 hover:text-primary">About</a>
            <span className="text-neutral-300">|</span>
            <a href="#" className="text-neutral-500 hover:text-primary">API Docs</a>
            <span className="text-neutral-300">|</span>
            <a href="#" className="text-neutral-500 hover:text-primary">Terms</a>
            <span className="text-neutral-300">|</span>
            <a href="#" className="text-neutral-500 hover:text-primary">Privacy</a>
            <span className="text-neutral-300">|</span>
            <a href="#" className="text-neutral-500 hover:text-primary">Blog</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

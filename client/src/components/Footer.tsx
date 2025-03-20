export default function Footer() {
  return (
    <footer className="bg-white border-t-2 border-black py-6 mt-12">
      <div className="bauhaus-container">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="text-black font-medium text-xs uppercase tracking-wider mb-4 md:mb-0">
            Copyright {new Date().getFullYear()} Bank Statement Converter
          </div>
          <div className="flex flex-wrap space-x-6 text-xs uppercase tracking-wider justify-center">
            <a href="#" className="text-black hover:text-gray-600 font-medium">About</a>
            <a href="#" className="text-black hover:text-gray-600 font-medium">Terms</a>
            <a href="#" className="text-black hover:text-gray-600 font-medium">Privacy</a>
            <a href="#" className="text-black hover:text-gray-600 font-medium">Contact</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

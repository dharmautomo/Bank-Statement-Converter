export default function Footer() {
  return (
    <footer className="bg-white border-t-2 border-black py-6 mt-12">
      <div className="bauhaus-container">
        <div className="flex justify-center items-center">
          <div className="text-black font-medium text-xs uppercase tracking-wider">
            Copyright © {new Date().getFullYear()} Bank Statement Converter
          </div>
        </div>
      </div>
    </footer>
  );
}

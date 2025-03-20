export default function FeaturesSection() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div className="text-center p-6 border-2 border-black">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-black text-white mb-4">
          <span className="material-icons">shield</span>
        </div>
        <h3 className="font-bold text-lg mb-2 uppercase tracking-wider">Secure</h3>
        <p className="text-neutral-600 text-sm">With years of experience in banking, we comply with strict standards when handling your files.</p>
      </div>
      
      <div className="text-center p-6 border-2 border-black">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-black text-white mb-4">
          <span className="material-icons">account_balance</span>
        </div>
        <h3 className="font-bold text-lg mb-2 uppercase tracking-wider">Institutional</h3>
        <p className="text-neutral-600 text-sm">We've provided our services to thousands of reputable financial, accounting, and legal firms.</p>
      </div>
      
      <div className="text-center p-6 border-2 border-black">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-black text-white mb-4">
          <span className="material-icons">precision_manufacturing</span>
        </div>
        <h3 className="font-bold text-lg mb-2 uppercase tracking-wider">Accurate</h3>
        <p className="text-neutral-600 text-sm">We're continuously improving our algorithms. If a file doesn't convert to your expectations, email us and we'll fix it.</p>
      </div>
    </div>
  );
}

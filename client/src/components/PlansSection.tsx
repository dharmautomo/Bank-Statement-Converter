export default function PlansSection() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white border-2 border-black overflow-hidden">
        <div className="p-6">
          <h3 className="font-bold text-lg mb-1 uppercase tracking-wider">Anonymous</h3>
          <p className="text-neutral-500 text-sm mb-4">Anonymous conversions with no need to sign up</p>
          <div className="flex items-center text-sm text-neutral-700 mb-6">
            <span className="material-icons text-black mr-2 text-sm">check_circle</span>
            1 page every 24 hours
          </div>
          <p className="text-2xl font-bold text-black">Free</p>
        </div>
      </div>
      
      <div className="bg-white border-2 border-black overflow-hidden">
        <div className="p-6">
          <h3 className="font-bold text-lg mb-1 uppercase tracking-wider">Registered</h3>
          <p className="text-neutral-500 text-sm mb-4">Registration is free</p>
          <div className="flex items-center text-sm text-neutral-700 mb-6">
            <span className="material-icons text-black mr-2 text-sm">check_circle</span>
            5 pages every 24 hours
          </div>
          <p className="text-2xl font-bold text-black">Free</p>
        </div>
      </div>
      
      <div className="bg-white border-2 border-black overflow-hidden">
        <div className="p-6">
          <h3 className="font-bold text-lg mb-1 uppercase tracking-wider">Subscribe</h3>
          <p className="text-neutral-500 text-sm mb-4">Subscribe to convert more documents</p>
          <div className="flex items-center text-sm text-neutral-700 mb-6">
            <span className="material-icons text-black mr-2 text-sm">check_circle</span>
            Unlimited pages
          </div>
          <button className="w-full bg-black hover:bg-black/90 text-white px-4 py-2 text-sm font-bold uppercase tracking-wider">
            Subscribe
          </button>
        </div>
      </div>
    </div>
  );
}

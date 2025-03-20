export default function PlansSection() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        <div className="p-6">
          <h3 className="font-medium text-lg mb-1">Anonymous</h3>
          <p className="text-neutral-500 text-sm mb-4">Anonymous conversions with no need to sign up</p>
          <div className="flex items-center text-sm text-neutral-700 mb-6">
            <span className="material-icons text-green-500 mr-2 text-sm">check_circle</span>
            1 page every 24 hours
          </div>
          <p className="text-2xl font-bold text-neutral-800">Free</p>
        </div>
      </div>
      
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        <div className="p-6">
          <h3 className="font-medium text-lg mb-1">Registered</h3>
          <p className="text-neutral-500 text-sm mb-4">Registration is free</p>
          <div className="flex items-center text-sm text-neutral-700 mb-6">
            <span className="material-icons text-green-500 mr-2 text-sm">check_circle</span>
            5 pages every 24 hours
          </div>
          <p className="text-2xl font-bold text-neutral-800">Free</p>
        </div>
      </div>
      
      <div className="bg-white rounded-lg border border-primary overflow-hidden">
        <div className="p-6">
          <h3 className="font-medium text-lg mb-1">Subscribe</h3>
          <p className="text-neutral-500 text-sm mb-4">Subscribe to convert more documents</p>
          <div className="flex items-center text-sm text-neutral-700 mb-6">
            <span className="material-icons text-green-500 mr-2 text-sm">check_circle</span>
            Unlimited pages
          </div>
          <button className="w-full bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-md text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-primary/50">
            Subscribe
          </button>
        </div>
      </div>
    </div>
  );
}

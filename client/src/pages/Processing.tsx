import { useEffect } from 'react';
import { useLocation } from 'wouter';
import ProcessingStatus from '@/components/ProcessingStatus';

export default function Processing() {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Page Tabs Nav */}
      <div className="mb-8 border-b border-neutral-200">
        <nav className="flex -mb-px">
          <a href="/" className="py-3 px-5 text-neutral-500 hover:text-neutral-700 font-medium text-sm">
            Convert
          </a>
          <a href="#" className="py-3 px-5 border-b-2 border-primary text-primary font-medium text-sm" aria-current="page">
            Processing
          </a>
          <a href="#" className="py-3 px-5 text-neutral-500 hover:text-neutral-700 font-medium text-sm">
            Results
          </a>
        </nav>
      </div>
      
      {/* Processing Status Component */}
      <ProcessingStatus />
    </div>
  );
}

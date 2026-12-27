import { ArrowLeft, Smartphone } from 'lucide-react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { kAppName } from '@/lib/consts';

export default function Header() {
  const [, navigate] = useLocation();
  return (
    <header className="border-b border-white/10 bg-linear-to-r from-black/80 via-gray-900/80 to-black/80 backdrop-blur-xl sticky top-0 z-40">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/')}
              className="text-white hover:text-white hover:bg-white/10 button-hover rounded-xl"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div className="h-6 w-px bg-linear-to-b from-white/20 to-transparent" />
            <div className="flex items-center space-x-2">
              <Smartphone className="h-5 w-5 text-white" />
              <h1 className="text-lg font-semibold font-[ndot] tracking-wider uppercase">
                {kAppName}
              </h1>
            </div>
          </div>
          <div className="px-4 py-2 bg-linear-to-r from-white/10 to-white/5 border border-white/20 rounded-full hover:bg-white/20 hover:border-white/40 transition-all duration-300 button-hover">
            <span className="text-sm font-medium text-white font-[ndot] tracking-wider uppercase">
              Phone (3)
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}

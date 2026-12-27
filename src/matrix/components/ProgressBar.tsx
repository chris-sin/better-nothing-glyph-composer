import type { JobProgress } from '../hooks/useJob';

export default function ProgressBar({ percent, label }: JobProgress) {
  return (
    <div className="space-y-3">
      <div className="w-full bg-white/10 rounded-full h-3">
        <div
          className="bg-linear-to-r from-white to-gray-300 h-3 rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex flex-col items-center space-y-1">
        <p className="text-sm text-white/70 font-mono">Processing: {percent.toFixed(0)}%</p>
        <p className="text-xs text-white/50">{label}</p>
      </div>
    </div>
  );
}

export default function Skeleton({ className = '', variant = 'rectangular' }) {
  const baseClasses = "animate-pulse bg-slate-800/20 backdrop-blur-sm border border-white/5";
  
  const variantClasses = {
    rectangular: "rounded-xl",
    circular: "rounded-full",
    text: "rounded-md h-4 w-3/4"
  };

  return (
    <div className={`${baseClasses} ${variantClasses[variant]} ${className}`} />
  );
}

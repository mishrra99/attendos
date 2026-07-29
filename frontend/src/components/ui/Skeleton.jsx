export default function Skeleton({ className = '', variant = 'rectangular' }) {
  const baseClasses = "animate-pulse bg-indigo-500/15 border border-indigo-500/20 backdrop-blur-md shadow-inner";
  
  const variantClasses = {
    rectangular: "rounded-xl",
    circular: "rounded-full",
    text: "rounded-md h-4 w-3/4"
  };

  return (
    <div className={`${baseClasses} ${variantClasses[variant]} ${className}`} />
  );
}

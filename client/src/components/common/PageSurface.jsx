export default function PageSurface({ children, className = "" }) {
  return (
    <div
      className={`rounded-[30px] border border-white/18 bg-[linear-gradient(180deg,rgba(255,255,255,0.3),rgba(255,255,255,0.18))] p-5 shadow-[0_26px_60px_-44px_rgba(15,23,42,0.55)] backdrop-blur-[2px] sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

import { Scissors } from "lucide-react";

type SalonLoaderProps = {
  className?: string;
  message?: string;
  variant?: "inline" | "section" | "screen";
};

export function SalonLoader({
  message = "Preparing your experience",
  variant = "section",
  className = "",
}: SalonLoaderProps) {
  if (variant === "inline") {
    return (
      <span role="status" aria-label={message} className={`salon-loader-inline ${className}`}>
        <Scissors aria-hidden="true" className="size-full" />
        <span className="salon-loader-inline__spark" />
      </span>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`salon-loader salon-loader--${variant} ${className}`}
    >
      <div className="salon-loader__mark" aria-hidden="true">
        <span className="salon-loader__orbit" />
        <span className="salon-loader__spark salon-loader__spark--one" />
        <span className="salon-loader__spark salon-loader__spark--two" />
        <Scissors className="salon-loader__icon" />
      </div>
      <div className="salon-loader__brand">Lush Beauty Salon</div>
      <div className="salon-loader__message">{message}</div>
      <div className="salon-loader__dots" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

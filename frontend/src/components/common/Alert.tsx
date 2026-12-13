interface AlertProps {
  variant: "error" | "success" | "info";
  message: string;
  onDismiss?: () => void;
}

const variantStyles: Record<AlertProps["variant"], string> = {
  error: "border-rose-300/80 bg-[#F0E4E6] text-[#5C1A2A]",
  success: "border-emerald-300/80 bg-[#DFE9D4] text-[#1D4428]",
  info: "border-amber-300/80 bg-[#F4EBC6] text-[#4A3B08]",
};

export function Alert({ variant, message, onDismiss }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium ${variantStyles[variant]}`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="font-semibold underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] rounded"
          aria-label="Dismiss message"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

interface AlertProps {
  variant: "error" | "success" | "info";
  message: string;
  onDismiss?: () => void;
}

const variantStyles: Record<AlertProps["variant"], string> = {
  error: "border-rose-200 bg-rose-50 text-rose-800",
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  info: "border-indigo-200 bg-indigo-50 text-indigo-800",
};

export function Alert({ variant, message, onDismiss }: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${variantStyles[variant]}`}
    >
      <span>{message}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="font-medium underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
          aria-label="Dismiss message"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}

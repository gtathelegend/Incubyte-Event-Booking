import { useEffect, useRef } from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmVariant?: "danger" | "primary";
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  confirmVariant = "danger",
  isSubmitting = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onCancel]);

  if (!open) return null;

  const confirmClasses =
    confirmVariant === "danger"
      ? "bg-rose-700 hover:bg-rose-800 focus:ring-rose-600 text-[#FBF6EF]"
      : "bg-[#0D0D0C] hover:bg-[#0D0D0C]/85 focus:ring-[#0D0D0C] text-[#FBF6EF]";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0C]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#0D0D0C]/12 bg-[#FBF6EF] p-6 shadow-xl">
        <h2 id="confirm-dialog-title" className="text-lg font-semibold tracking-tight text-[#0D0D0C]">
          {title}
        </h2>
        <p id="confirm-dialog-description" className="mt-2 text-sm text-[#0D0D0C]/65">
          {description}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelButtonRef}
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-[7px] border-[1.4px] border-[#0D0D0C]/25 bg-white px-4 py-2 text-sm font-medium text-[#0D0D0C] hover:border-[#0D0D0C] focus:outline-none focus:ring-2 focus:ring-[#0D0D0C] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className={`rounded-[7px] px-4 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 ${confirmClasses}`}
          >
            {isSubmitting ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

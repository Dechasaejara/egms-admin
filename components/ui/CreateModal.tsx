"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Button, CreateButton } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

type FormModalContextValue = {
  onSuccess: () => void;
};

const FormModalContext = createContext<FormModalContextValue | null>(null);

export function useFormModalSuccess() {
  return useContext(FormModalContext)?.onSuccess;
}

export function useCreateModalSuccess() {
  return useFormModalSuccess();
}

export function FormModal({
  locale,
  open,
  onClose,
  title,
  description,
  ariaLabel,
  size = "default",
  children,
}: {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  /** Accessible name when `title` is omitted (no visible header text). */
  ariaLabel?: string;
  /** Wider dialog for preview-heavy surfaces (e.g. SVG export). */
  size?: "default" | "wide";
  children: ReactNode;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const onSuccess = useCallback(() => {
    onClose();
    router.refresh();
  }, [onClose, router]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      return;
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  return (
    <FormModalContext.Provider value={{ onSuccess }}>
      <dialog
        ref={dialogRef}
        className={size === "wide" ? "modal modal--wide" : "modal"}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={(event) => {
          event.preventDefault();
          onClose();
        }}
        onClose={onClose}
      >
        <div className="modal-panel">
          <header className={`modal-header${title ? "" : " modal-header--compact"}`}>
            <div className="min-w-0 flex-1">
              {title ? (
                <h2 id={titleId} className="ui-section-title">
                  {title}
                </h2>
              ) : (
                <span id={titleId} className="sr-only">
                  {ariaLabel ?? t(locale, "common.close")}
                </span>
              )}
              {title && description ? (
                <p id={descriptionId} className="ui-section-desc mt-1">
                  {description}
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              className="modal-close"
              onClick={onClose}
              aria-label={t(locale, "common.close")}
            >
              <span aria-hidden>×</span>
            </Button>
          </header>
          <div className="modal-body">{children}</div>
        </div>
      </dialog>
    </FormModalContext.Provider>
  );
}

export function CreateModal({
  locale,
  label,
  title,
  description,
  compact = false,
  children,
}: {
  locale: Locale;
  label: string;
  title: string;
  description?: string;
  compact?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <CreateButton
        compact={compact}
        layout={compact ? "inline" : "full"}
        onClick={() => setOpen(true)}
      >
        {label}
      </CreateButton>
      <FormModal
        locale={locale}
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        description={description}
      >
        {children}
      </FormModal>
    </>
  );
}

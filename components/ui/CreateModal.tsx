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
import { t, type Locale } from "@/lib/i18n";
import { PlusIcon } from "@/components/ui/PlusIcon";

type CreateModalContextValue = {
  onSuccess: () => void;
};

const CreateModalContext = createContext<CreateModalContextValue | null>(null);

export function useCreateModalSuccess() {
  return useContext(CreateModalContext)?.onSuccess;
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
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const close = useCallback(() => {
    setOpen(false);
  }, []);

  const onSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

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

  return (
    <CreateModalContext.Provider value={{ onSuccess }}>
      <button
        type="button"
        className={
          compact
            ? "btn btn-primary data-grid-create-btn"
            : "btn btn-primary w-full sm:w-auto"
        }
        onClick={() => setOpen(true)}
      >
        <PlusIcon />
        {label}
      </button>
      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClose={close}
      >
        <div className="modal-panel">
          <header className="modal-header">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-semibold text-ink">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-1 text-sm text-ink-soft">
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className="btn btn-ghost modal-close"
              onClick={close}
              aria-label={t(locale, "common.close")}
            >
              <span aria-hidden>×</span>
            </button>
          </header>
          <div className="modal-body">{children}</div>
        </div>
      </dialog>
    </CreateModalContext.Provider>
  );
}

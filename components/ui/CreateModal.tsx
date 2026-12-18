"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent } from "@dechasaejara/react";
import { CreateButton } from "@/components/ui/Button";
import { t, type Locale } from "@/lib/i18n";

type FormModalContextValue = {
  onSuccess: () => void;
  /** Stable form id for body `<form>` + footer `button form=`. */
  formId: string;
  setFooter: (footer: ReactNode | null) => void;
};

const FormModalContext = createContext<FormModalContextValue | null>(null);

export function useFormModal() {
  return useContext(FormModalContext);
}

export function useFormModalSuccess() {
  return useContext(FormModalContext)?.onSuccess;
}

export function useCreateModalSuccess() {
  return useFormModalSuccess();
}

export type FormModalSize = "sm" | "md" | "lg" | "wide";

function dialogSizeFor(size: FormModalSize): "sm" | "md" | "lg" {
  if (size === "sm") return "sm";
  if (size === "md") return "md";
  return "lg";
}

export function FormModal({
  locale,
  open,
  onClose,
  title,
  description,
  ariaLabel,
  size = "lg",
  footer,
  children,
}: {
  locale: Locale;
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  /** Accessible name when `title` is omitted (no visible header text). */
  ariaLabel?: string;
  /**
   * Dialog width. Form creates default to `lg` so 2-col grids fit;
   * use `wide` for preview-heavy surfaces (e.g. SVG export).
   */
  size?: FormModalSize;
  /** Explicit footer slot (wins over auto-lifted MutationForm actions). */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const dialogSize = dialogSizeFor(size);
  const resolvedTitle = title ?? ariaLabel;
  const reactId = useId().replace(/:/g, "");
  const formId = `egms-modal-form-${reactId}`;
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  const [liftedFooter, setLiftedFooter] = useState<ReactNode | null>(null);

  const onSuccess = useCallback(() => {
    onClose();
    router.refresh();
  }, [onClose, router]);

  const setFooter = useCallback((next: ReactNode | null) => {
    setLiftedFooter(next);
  }, []);

  const contextValue = useMemo(
    () => ({ onSuccess, formId, setFooter }),
    [onSuccess, formId, setFooter],
  );

  useEffect(() => {
    setPortalHost(
      document.querySelector<HTMLElement>(".agency-root") ?? document.body,
    );
  }, []);

  useEffect(() => {
    if (!open) setLiftedFooter(null);
  }, [open]);

  if (!open || !portalHost) return null;

  return createPortal(
    <FormModalContext.Provider value={contextValue}>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
      >
        <DialogContent
          size={dialogSize}
          className={size === "wide" ? "egms-dialog--wide" : undefined}
          title={resolvedTitle}
          description={description}
          closeLabel={t(locale, "common.close")}
          scrollable
          footer={footer ?? liftedFooter}
        >
          {children}
        </DialogContent>
      </Dialog>
    </FormModalContext.Provider>,
    portalHost,
  );
}

export function CreateModal({
  locale,
  label,
  title,
  description,
  compact = false,
  size = "lg",
  children,
}: {
  locale: Locale;
  label: string;
  title: string;
  description?: string;
  compact?: boolean;
  size?: FormModalSize;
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
        size={size}
      >
        {children}
      </FormModal>
    </>
  );
}

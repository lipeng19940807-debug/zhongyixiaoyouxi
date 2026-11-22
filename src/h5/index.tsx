import { type PropsWithChildren, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";

export function dismissKeyboard() {
  if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
    document.activeElement.blur();
  }
}

export function ScrollView({ children, className = "" }: PropsWithChildren<{ className?: string }>) {
  return <div className={`h5-page ${className}`}><div className="h5-scroll"><div className="h5-scroll-content">{children}</div></div></div>;
}

export function BottomSheet({ open, onOpenChange, title, description, children }: PropsWithChildren<{
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; snap?: number;
}>) {
  useEffect(() => { if (open) dismissKeyboard(); }, [open]);
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="h5-sheet-overlay" />
      <Dialog.Content className="h5-sheet" {...(!description ? { "aria-describedby": undefined } : {})}>
        <div className="h5-sheet-handle" aria-hidden="true" />
        <div className="h5-sheet-heading">
          <Dialog.Title>{title}</Dialog.Title>
          {description && <Dialog.Description>{description}</Dialog.Description>}
        </div>
        <div className="h5-sheet-content">{children}</div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}

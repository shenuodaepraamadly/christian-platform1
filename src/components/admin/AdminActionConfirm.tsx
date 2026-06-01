"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type AdminActionConfirmProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  confirmDisabled?: boolean;
};

export function AdminActionConfirm({
  open,
  onOpenChange,
  description,
  confirmLabel = "تأكيد",
  onConfirm,
  confirmDisabled = false,
}: AdminActionConfirmProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent dir="rtl" className="text-right">
        <AlertDialogHeader>
          <AlertDialogTitle>تأكيد الإجراء</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:justify-start sm:flex-row-reverse">
          <AlertDialogCancel disabled={confirmDisabled}>إلغاء</AlertDialogCancel>
          <AlertDialogAction
            disabled={confirmDisabled}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

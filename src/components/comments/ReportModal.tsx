"use client";

import { useState } from "react";
import { X, Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (reason: string, customReason?: string) => Promise<void>;
  isSubmitting?: boolean;
}

const REPORT_REASONS = [
  { value: "inappropriate", label: "محتوى غير لائق" },
  { value: "harassment", label: "سب وشتم" },
  { value: "misinformation", label: "معلومات مضللة" },
  { value: "bullying", label: "هجوم أو تنمر" },
  { value: "spam", label: "رسائل مزعجة" },
  { value: "other", label: "سبب آخر" },
];

export function ReportModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
}: ReportModalProps) {
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [customReason, setCustomReason] = useState<string>("");

  const handleSubmit = async () => {
    if (!selectedReason) return;

    const finalReason =
      selectedReason === "other" ? customReason : selectedReason;

    if (selectedReason === "other" && !customReason.trim()) {
      toast.error("الرجاء كتابة سبب الإبلاغ");
      return;
    }

    await onSubmit(selectedReason, customReason);
    handleClose();
  };

  const handleClose = () => {
    setSelectedReason("");
    setCustomReason("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Flag className="size-5 text-destructive" />
            إبلاغ عن تعليق
          </DialogTitle>
          <DialogDescription className="text-right">
            اختر السبب الذي يصف المشكلة في هذا التعليق
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <RadioGroup
            value={selectedReason}
            onValueChange={setSelectedReason}
            className="space-y-3"
          >
            {REPORT_REASONS.map((reason) => (
              <div
                key={reason.value}
                className="flex items-center space-x-2 space-x-reverse rounded-lg border p-3 hover:bg-accent/50 transition-colors cursor-pointer"
              >
                <RadioGroupItem value={reason.value} id={reason.value} />
                <Label
                  htmlFor={reason.value}
                  className="flex-1 cursor-pointer font-medium"
                >
                  {reason.label}
                </Label>
              </div>
            ))}
          </RadioGroup>

          {selectedReason === "other" && (
            <div className="space-y-2">
              <Label htmlFor="custom-reason" className="text-sm font-medium">
                تفاصيل السبب
              </Label>
              <Textarea
                id="custom-reason"
                placeholder="اكتب تفاصيل السبب هنا..."
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                className="min-h-[100px] resize-none"
                dir="rtl"
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground text-left">
                {customReason.length}/500
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-3 justify-end">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            إلغاء
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedReason || isSubmitting}
            className="bg-destructive hover:bg-destructive/90"
          >
            {isSubmitting ? "جاري الإرسال..." : "إرسال الإبلاغ"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

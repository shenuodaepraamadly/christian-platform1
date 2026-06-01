"use client";

import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  applyThemeToDocument,
  type PlatformTheme,
} from "@/lib/supabase/platform-settings";
import { updatePlatformThemeAction } from "@/app/system-admin/actions";

const hslSchema = z
  .string()
  .regex(
    /^[\d.]+\s+[\d.]+%\s+[\d.]+%$/,
    "صيغة HSL: مثال 221.2 83.2% 53.3%"
  );

const themeSchema = z.object({
  primaryColor: hslSchema,
  secondaryColor: hslSchema,
  accentColor: hslSchema,
});

type ThemeControllerProps = {
  settings: PlatformTheme;
};

export function ThemeController({ settings }: ThemeControllerProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<z.infer<typeof themeSchema>>({
    resolver: zodResolver(themeSchema),
    defaultValues: {
      primaryColor: settings.primaryColor,
      secondaryColor: settings.secondaryColor,
      accentColor: settings.accentColor,
    },
  });

  const watched = watch();

  const preview: PlatformTheme = {
    ...settings,
    primaryColor: watched.primaryColor || settings.primaryColor,
    secondaryColor: watched.secondaryColor || settings.secondaryColor,
    accentColor: watched.accentColor || settings.accentColor,
  };

  useEffect(() => {
    applyThemeToDocument(preview);
    
    return () => {
      const root = document.documentElement;
      root.style.removeProperty("--primary");
      root.style.removeProperty("--secondary");
      root.style.removeProperty("--accent");
      root.style.removeProperty("--ring");
    };
  }, [preview.primaryColor, preview.secondaryColor, preview.accentColor]);

  function onSubmit(values: z.infer<typeof themeSchema>) {
    startTransition(async () => {
      const result = await updatePlatformThemeAction({
        settingsId: settings.id,
        ...values,
      });
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      if (!("success" in result) || !result.success) {
        toast.error("تعذّر حفظ التغييرات.");
        return;
      }
      toast.success("تم الحفظ بنجاح");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>ألوان CSS (HSL)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" suppressHydrationWarning>
            {(
              [
                ["primaryColor", "اللون الأساسي"],
                ["secondaryColor", "اللون الثانوي"],
                ["accentColor", "لون التمييز"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={key}>{label}</Label>
                <Input id={key} dir="ltr" {...register(key)} />
                {errors[key] ? (
                  <p className="text-sm text-destructive">
                    {errors[key]?.message}
                  </p>
                ) : null}
              </div>
            ))}
            <Button type="submit" disabled={pending}>
              حفظ الإعدادات
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>معاينة مباشرة</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            className="rounded-lg p-6 text-primary-foreground"
            style={{ background: `hsl(${preview.primaryColor})` }}
          >
            زر أساسي / Primary
          </div>
          <div
            className="rounded-lg p-6"
            style={{
              background: `hsl(${preview.secondaryColor})`,
              color: `hsl(${preview.primaryColor})`,
            }}
          >
            خلفية ثانوية / Secondary
          </div>
          <div
            className="rounded-lg border p-6"
            style={{ background: `hsl(${preview.accentColor})` }}
          >
            تمييز / Accent
          </div>
          <p className="text-xs text-muted-foreground">
            القيم تُحفظ في جدول platform_settings وتُطبَّق عبر متغيرات CSS
            (--primary, --secondary, --accent).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

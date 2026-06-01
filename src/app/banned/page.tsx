import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { Ban, AlertCircle } from "lucide-react";
import { SignOutButton } from "./SignOutButton";

export default async function BannedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Check if user is actually banned
  const { data: userData } = await supabase
    .from("users")
    .select("is_banned, ban_reason")
    .eq("id", user.id)
    .single();

  if (!userData?.is_banned) {
    redirect("/home");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 p-4" dir="rtl">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8 text-center space-y-6">
          {/* Icon */}
          <div className="flex justify-center">
            <div className="size-24 bg-red-100 rounded-full flex items-center justify-center">
              <Ban className="size-12 text-red-600" />
            </div>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">
              تم حظر حسابك
            </h1>
            <p className="text-lg text-gray-600">
              لمخالفتك شروط الاستخدام
            </p>
          </div>

          {/* Warning Box */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3 text-right">
            <AlertCircle className="size-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-red-900">
                سبب الحظر
              </p>
              <p className="text-sm text-red-700">
                {userData.ban_reason || "انتهاك شروط الاستخدام والسياسات"}
              </p>
            </div>
          </div>

          {/* Information */}
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              تم حظر حسابك بشكل دائم بسبب انتهاك شروط الاستخدام والسياسات الخاصة بمنصتنا.
            </p>
            <p>
              إذا كنت تعتقد أن هذا الحظر تم عن طريق الخطأ، يمكنك التواصل مع فريق الدعم لمراجعة حالتك.
            </p>
          </div>

          {/* Action Button */}
          <div className="pt-4">
            <SignOutButton />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t">
            <p className="text-xs text-gray-500">
              © {new Date().getFullYear()} منصة هيرمينا المسيحية
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

const GOOGLE_ICON =
  "https://www.svgrepo.com/show/475656/google-color.svg";
const FACEBOOK_ICON =
  "https://www.svgrepo.com/show/475647/facebook-color.svg";

interface AuthOAuthButtonsProps {
  mode: "login" | "signup";
  isBusy: boolean;
  oauthLoading: "google" | "facebook" | null;
  onOAuth: (provider: "google" | "facebook") => void;
}

export function AuthOAuthButtons({
  mode,
  isBusy,
  oauthLoading,
  onOAuth,
}: AuthOAuthButtonsProps) {
  const googleLabel =
    mode === "login" ? "الدخول بواسطة Google" : "التسجيل بواسطة Google";
  const facebookLabel =
    mode === "login" ? "الدخول بواسطة Facebook" : "التسجيل بواسطة Facebook";

  return (
    <div className="mt-5 space-y-2.5 border-t border-white/10 pt-4">
      <OAuthButton
        provider="google"
        label={googleLabel}
        icon={GOOGLE_ICON}
        isBusy={isBusy}
        isLoading={oauthLoading === "google"}
        onClick={() => onOAuth("google")}
      />
      <OAuthButton
        provider="facebook"
        label={facebookLabel}
        icon={FACEBOOK_ICON}
        isBusy={isBusy}
        isLoading={oauthLoading === "facebook"}
        onClick={() => onOAuth("facebook")}
      />
    </div>
  );
}

function OAuthButton({
  label,
  icon,
  isBusy,
  isLoading,
  onClick,
}: {
  provider: string;
  label: string;
  icon: string;
  isBusy: boolean;
  isLoading: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={isBusy}
      onClick={onClick}
      className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-[10px] border-2 border-auth-primary bg-transparent px-3 py-3 text-sm font-bold text-auth-primary transition duration-300 hover:bg-auth-primary hover:text-auth-dark hover:shadow-[0_0_25px_#00f2ff] disabled:cursor-not-allowed disabled:opacity-55"
    >
      <span className="pointer-events-none absolute inset-y-0 left-[-100%] w-full bg-gradient-to-r from-transparent via-auth-primary/40 to-transparent transition-[left] duration-500 group-hover:left-[100%]" />
      {isLoading ? (
        "جاري التحميل..."
      ) : (
        <>
          <img src={icon} alt="" className="h-5 w-5 shrink-0 object-contain" aria-hidden />
          {label}
        </>
      )}
    </button>
  );
}

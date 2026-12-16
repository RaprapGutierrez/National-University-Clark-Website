"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  SplashScreen,
  splashDuration,
  wait,
} from "@/components/admin/SplashScreen";

/** Asks "Are you sure?" before signing out. */
function ConfirmSignOut({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Start on "Stay signed in", so pressing Enter by accident does not sign out.
  useEffect(() => {
    if (mounted) cancelRef.current?.focus();
  }, [mounted]);

  // Esc closes the question.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[250] grid place-items-center bg-navy/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="signout-title"
        aria-describedby="signout-text"
        onKeyDown={(e) => {
          // Keep Tab inside the two buttons.
          if (e.key !== "Tab") return;
          const first = cancelRef.current;
          const last = confirmRef.current;
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }}
        className="w-full max-w-sm rounded-3xl bg-white p-6 text-navy shadow-2xl sm:p-7"
      >
        <p id="signout-title" className="text-xl font-extrabold tracking-tight">
          Sign out?
        </p>
        <div className="mt-2 flex items-center gap-2" aria-hidden="true">
          <span className="h-1.5 w-12 rounded-full bg-gold" />
          <span className="h-1.5 w-3 rounded-full bg-gold/50" />
        </div>
        <p
          id="signout-text"
          className="mt-4 text-sm leading-relaxed text-slate"
        >
          Are you sure you want to sign out? You will need your email and
          password to come back.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="inline-flex items-center justify-center rounded-full border border-navy/15 bg-white px-5 py-2.5 text-sm font-bold text-navy transition hover:bg-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            Stay signed in
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            className="inline-flex items-center justify-center rounded-full bg-navy px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-royal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          >
            Yes, sign out
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function AdminSignOut({
  tone = "light",
}: {
  /** light = navy button on pale chrome; dark = ghost button on navy sidebar */
  tone?: "light" | "dark";
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  async function signOut() {
    if (leaving) return;
    setConfirming(false);
    setLeaving(true);

    // Sign out while the goodbye screen with the NU logo is showing.
    const minimum = wait(splashDuration());
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      /* go to the sign in page anyway */
    }
    await minimum;

    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <>
      {confirming ? (
        <ConfirmSignOut
          onCancel={() => {
            setConfirming(false);
            buttonRef.current?.focus();
          }}
          onConfirm={signOut}
        />
      ) : null}
      {leaving ? <SplashScreen mode="out" /> : null}
      <button
        ref={buttonRef}
        type="button"
        disabled={leaving}
        onClick={() => setConfirming(true)}
        aria-haspopup="dialog"
        className={
          tone === "dark"
            ? "rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-[11px] font-extrabold tracking-wider text-white uppercase transition hover:bg-white/20 disabled:opacity-60"
            : "rounded-lg border border-navy bg-navy px-2.5 py-1.5 text-[11px] font-extrabold tracking-wider text-white uppercase transition hover:bg-royal disabled:opacity-60"
        }
      >
        Sign out
      </button>
    </>
  );
}

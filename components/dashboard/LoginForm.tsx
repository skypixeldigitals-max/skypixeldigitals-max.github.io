"use client";

import { useEffect, useState } from "react";
import { brand } from "@/lib/content";
import { HOME, myRole, supabase } from "@/lib/supabase";
import { primary } from "./ui";

type Mode = "checking" | "signin" | "forgot" | "sent" | "reset";
const TITLE: Record<Exclude<Mode, "checking">, string> = {
  signin: "Login",
  forgot: "Forgot your password?",
  sent: "Check your email",
  reset: "Choose a new password",
};
const NO_ACCESS = "This login isn’t linked to a villa yet. Message Leona and we’ll sort it out.";
const OFFLINE = "We couldn’t reach the login service. Check your connection and try again.";
const input = "mt-1.5 block h-12 w-full rounded-md border border-[#b9b6af] bg-white px-3 text-base";
const link = "inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-forest underline underline-offset-4";

/** One form for owners and the Leona team. The login decides which side opens. */
export function LoginForm() {
  const [mode, setMode] = useState<Mode>("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  /** Sends a signed-in person to their side of the portal. */
  const enter = async () => {
    const role = await myRole();
    if (role) return location.replace(HOME[role]);
    await supabase.auth.signOut({ scope: "local" });
    setMode("signin");
    setError(NO_ACCESS);
  };

  useEffect(() => {
    // Read before the Supabase client tidies the address.
    const hash = new URLSearchParams(location.hash.slice(1));
    let recovering = hash.get("type") === "recovery";
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") { recovering = true; setMode("reset"); }
    });
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (hash.has("error") || (recovering && !session)) {
        setMode("forgot");
        return setError("That link has expired or was already used. Ask for a new one below.");
      }
      if (hash.has("no-access")) {
        if (session) await supabase.auth.signOut({ scope: "local" });
        setMode("signin");
        return setError(NO_ACCESS);
      }
      if (recovering) return setMode("reset");
      if (session) return enter();
      setMode("signin");
    })().catch(() => { setMode("signin"); setError(OFFLINE); });
    return () => data.subscription.unsubscribe();
  }, []);

  const go = (next: Mode) => { setMode(next); setError(""); };

  const submit = async (form: FormData) => {
    const password = String(form.get("password") ?? "");
    if (mode !== "reset" && !email.trim()) return setError("Enter your email.");
    if (mode === "signin") {
      if (!password) return setError("Enter your password.");
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) return setError(error.code === "invalid_credentials" ? "That email or password isn’t right." : error.status === 429 ? "Too many tries. Wait a few minutes, then try again." : OFFLINE);
      return enter();
    }
    if (mode === "forgot") {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/login/` });
      if (error) return setError(error.status === 429 ? "Too many emails were sent. Wait an hour, or message Leona for help." : "We couldn’t send the email. Message Leona and we’ll help you get back in.");
      return go("sent");
    }
    if (password.length < 10) return setError("Use at least 10 characters.");
    if (password !== form.get("again")) return setError("The two passwords don’t match.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setError(error.code === "same_password" ? "That’s your current password. Choose a different one." : error.code === "weak_password" ? "That password is too easy to guess. Choose a longer one." : "We couldn’t save it. Ask for a new link and try again.");
    // Anyone signed in with the old password is signed out.
    await supabase.auth.signOut({ scope: "others" });
    return enter();
  };

  return (
    <div data-tone="light" className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="bg-forest-deep text-white">
        <a href="/" className="inline-flex min-h-16 items-center gap-3 px-6 font-semibold">
          <img src="/brand/logo-shield.webp" alt="" width={257} height={182} className="h-7 w-auto brightness-0 invert" />
          Leona Properties
        </a>
      </header>
      <main className="mx-auto w-full max-w-md px-6 py-16 max-md:py-10">
        {mode === "checking" ? <p role="status" className="text-muted">Loading…</p> : (
          <>
            <h1 className="text-2xl font-bold tracking-[-0.01em]">{TITLE[mode]}</h1>
            {mode === "sent" ? (
              <>
                <p role="status" className="mt-3 leading-relaxed text-muted">If {email.trim()} has a login, a reset link is on its way. Look in spam if it isn’t there in a few minutes.</p>
                <button type="button" onClick={() => go("signin")} className={`${link} mt-4`}>Back to login</button>
              </>
            ) : (
              <form
                noValidate
                className="mt-6 space-y-5"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy) return;
                  const form = new FormData(e.currentTarget);
                  setBusy(true);
                  setError("");
                  try { await submit(form); } catch { setError(OFFLINE); }
                  setBusy(false);
                }}
              >
                {mode === "forgot" && <p className="leading-relaxed text-muted">Enter your email and we’ll send you a link to choose a new one.</p>}
                {mode !== "reset" && <label className="block text-sm font-medium">Email<input type="email" name="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>}
                {mode !== "forgot" && <label className="block text-sm font-medium">{mode === "reset" ? "New password" : "Password"}<input key={mode} type="password" name="password" autoComplete={mode === "reset" ? "new-password" : "current-password"} className={input} /></label>}
                {mode === "reset" && <label className="block text-sm font-medium">New password again<input type="password" name="again" autoComplete="new-password" className={input} /></label>}
                {error && <p role="alert" className="text-sm font-semibold text-[#a33a2a]">{error}</p>}
                <button type="submit" disabled={busy} className={`${primary} w-full`}>{busy ? "One moment…" : { signin: "Login", forgot: "Send the link", reset: "Save password" }[mode]}</button>
                {mode === "signin" && <button type="button" onClick={() => go("forgot")} className={link}>Forgot password?</button>}
                {mode === "forgot" && <button type="button" onClick={() => go("signin")} className={link}>Back to login</button>}
              </form>
            )}
            <p className="mt-10 border-t border-rule pt-5 text-sm text-muted">Need help? <a href={brand.whatsapp.split("?")[0]} target="_blank" rel="noopener" className={link}>WhatsApp Leona</a></p>
          </>
        )}
      </main>
    </div>
  );
}

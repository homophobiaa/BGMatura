"use client";

import { createAuthClient } from "better-auth/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Feedback } from "@/components/ui/feedback";
import { TextField } from "./form-fields";

const authClient = createAuthClient();

export function AdminAuthControl({ mode }: { mode: "login" | "logout" }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit() {
    setBusy(true);
    setFailed(false);
    try {
      if (mode === "login") {
        const result = await authClient.signIn.social({ provider: "google", callbackURL: "/admin", errorCallbackURL: "/admin/sign-in?error=access-denied" });
        if (result.error) { setFailed(true); setBusy(false); }
      } else {
        const result = await authClient.signOut();
        if (result.error) { setFailed(true); setBusy(false); }
        else window.location.assign("/admin/sign-in");
      }
    } catch { setFailed(true); setBusy(false); }
  }

  return <div className="space-y-4">
    <Button type="button" busy={busy} onClick={() => { void submit(); }}>{mode === "login" ? "Вход с Google" : "Изход"}</Button>
    {failed && <Feedback tone="error">Неуспешен вход или изход. Опитай отново.</Feedback>}
  </div>;
}

/**
 * Email and password sign-in for administrators. The server decides everything: who may have a password, the
 * attempt limit, and whether the account is an administrator. Every failure shows the same message, so the form
 * never reveals whether an email exists or is on the allowlist.
 */
export function AdminPasswordSignIn() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage(null);
    try {
      const email = form.get("email");
      const password = form.get("password");
      const result = await authClient.signIn.email({ email: typeof email === "string" ? email : "", password: typeof password === "string" ? password : "" });
      if (!result.error) {
        window.location.assign("/admin");
        return;
      }
      setMessage(result.error.status === 429
        ? "Твърде много опити. Изчакай няколко минути и опитай отново."
        : "Грешен имейл или парола.");
    } catch {
      setMessage("Няма връзка със сървъра. Опитай отново.");
    }
    setBusy(false);
  }

  return <form className="space-y-4" onSubmit={(event) => { void submit(event); }} noValidate>
    <TextField id="admin-email" name="email" type="email" label="Имейл" autoComplete="username" required spellCheck={false} />
    <TextField id="admin-password" name="password" type="password" label="Парола" autoComplete="current-password" required />
    {message && <Feedback tone="error">{message}</Feedback>}
    <Button type="submit" busy={busy}>Вход</Button>
  </form>;
}

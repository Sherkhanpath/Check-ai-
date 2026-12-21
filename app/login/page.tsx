"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";

export default function LoginPage() {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PageHeader title="Sign in" sub={`Use your ${PRODUCT_NAME} account. ${PRODUCT_TAGLINE}.`} />
      <form
        className="card space-y-5 max-w-lg"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          setBusy(true);
          try {
            await login(String(form.get("email")), String(form.get("password")));
          } catch (error) {
            toast.error(
              error instanceof ApiError ? error.message : "Unable to sign in.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block">
          Email
          <input required name="email" type="email" autoComplete="username" />
        </label>
        <label className="block">
          Password
          <input
            required
            name="password"
            type="password"
            autoComplete="current-password"
          />
        </label>
        <Button disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
        <p>
          Need an account? <Link href="/register">Register</Link>
        </p>
        <p className="muted">
          Email verification and password reset are unavailable because no email
          provider is configured.
        </p>
      </form>
    </>
  );
}

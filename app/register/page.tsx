"use client";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { ApiError } from "@/lib/api";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";

export default function RegisterPage() {
  const { register } = useAuth();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PageHeader
        title="Create account"
        sub={`Create your ${PRODUCT_NAME} account. ${PRODUCT_TAGLINE}.`}
      />
      <form
        className="card space-y-5 max-w-lg"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          setBusy(true);
          try {
            await register(
              String(form.get("full_name")),
              String(form.get("email")),
              String(form.get("password")),
            );
          } catch (error) {
            toast.error(
              error instanceof ApiError
                ? error.message
                : "Unable to create the account.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block">
          Full name
          <input required name="full_name" autoComplete="name" />
        </label>
        <label className="block">
          Email
          <input required name="email" type="email" autoComplete="username" />
        </label>
        <label className="block">
          Password
          <input
            required
            minLength={8}
            name="password"
            type="password"
            autoComplete="new-password"
          />
        </label>
        <Button disabled={busy}>{busy ? "Creating…" : "Register"}</Button>
        <p>
          Already registered? <Link href="/login">Sign in</Link>
        </p>
      </form>
    </>
  );
}

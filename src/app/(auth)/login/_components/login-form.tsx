"use client";

import { useAuthEmailDraft } from "@/components/auth/auth-email-draft";
import { AuthPasswordInput } from "@/components/auth/auth-password-input";
import { emailProblem } from "@/components/auth/credential-rules";
import styles from "@/components/auth/photo-auth-layout.module.css";
import { FormError } from "@/components/ui";
import { apiMutations } from "@/lib/api/mutations";
import { myOrganizationsOptions } from "@/lib/api/queries";
import { isPlatformAdmin } from "@/lib/roles";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const ERROR_ID = "login-error";

type LoginFormProps = { destination: string };

export function LoginForm({ destination }: LoginFormProps) {
  const router = useRouter();
  const client = useQueryClient();
  const [email, setEmail] = useAuthEmailDraft();
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const selectOrganization = useMutation(apiMutations.selectOrganization());
  const login = useMutation({
    ...apiMutations.login(),
    onSuccess: async ({ user }) => {
      // Browsers inherit the original fragment across an HTTP redirect.
      const fragment = destination.includes("#") ? "" : window.location.hash;
      router.replace(
        destination !== "/"
          ? `${destination}${fragment}`
          : isPlatformAdmin(user)
            ? "/admin"
            : await organizationLanding(),
      );
      router.refresh();
    },
  });
  const isSubmitting = login.isPending || selectOrganization.isPending;
  const error = localError ?? login.error?.message ?? null;

  /**
   * Without a return URL, administrators start at `/admin` and NGO members
   * in their NGO: the only active one opens directly, several go to the
   * picker. Go still checks access.
   */
  async function organizationLanding(): Promise<string> {
    try {
      const memberships = await client.fetchQuery(myOrganizationsOptions(1));
      const active = memberships.items.filter(
        (item) => item.membershipStatus === "active",
      );
      if (active.length > 1) return "/ngo/organizations";
      if (active.length === 1) {
        await selectOrganization.mutateAsync(active[0].organization.id);
        return "/ngo/dashboard";
      }
    } catch {
      // The personal feed is always a safe landing.
    }
    return "/";
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const problem =
      emailProblem(email) ?? (password ? null : "Informe sua senha.");
    setLocalError(problem);
    if (!problem) login.mutate({ email: email.trim(), password });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="email">E-mail</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="E-mail"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? ERROR_ID : undefined}
        />
      </div>

      <div className={styles.field}>
        <label htmlFor="password">Senha</label>
        <AuthPasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          required
          placeholder="Senha"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? ERROR_ID : undefined}
        />
      </div>

      <Link href="/forgot-password" className={styles.forgotPassword}>
        Esqueceu a senha?
      </Link>

      <FormError id={ERROR_ID} collapsible>
        {error}
      </FormError>

      <button
        type="submit"
        className={styles.submit}
        disabled={isSubmitting}
        aria-busy={isSubmitting || undefined}
      >
        {isSubmitting ? "ENTRANDO..." : "ENTRAR"}
      </button>
    </form>
  );
}

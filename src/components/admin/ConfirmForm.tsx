"use client";

import { useFormStatus } from "react-dom";

/** Bouton d'action avec confirmation (et champs cachés éventuels). */
export function ConfirmForm({
  action,
  confirmMessage,
  fields = {},
  className,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  confirmMessage: string;
  fields?: Record<string, string>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) e.preventDefault();
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Submit className={className}>{children}</Submit>
    </form>
  );
}

function Submit({ className, children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${className ?? ""} disabled:opacity-60`}>
      {children}
    </button>
  );
}

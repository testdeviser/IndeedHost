"use client";

import { useTransition } from "react";
import { removeAdmin } from "@/app/admin/actions";
import { btn } from "./ui";

export function RemoveAdmin({ id, name }: { id: number; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={`${btn.small} hover:border-a-bad-line hover:text-a-bad`}
      onClick={() => confirm(`Remove ${name}'s admin access? They will be logged out.`) && start(() => removeAdmin(id))}>
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

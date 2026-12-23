"use client";

import { useTransition } from "react";
import { removeAdmin } from "@/app/admin/actions";
import { btn } from "./ui";

export function RemoveAdmin({ id, name }: { id: number; name: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} className={`${btn.small} hover:border-[#F3C4C4] hover:text-[#B91C1C]`}
      onClick={() => confirm(`Remove ${name}'s admin access? They will be logged out.`) && start(() => removeAdmin(id))}>
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}

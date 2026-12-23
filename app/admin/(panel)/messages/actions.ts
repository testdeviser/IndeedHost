"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteMessage, setDone } from "@/lib/messages";

export async function markMessage(id: number, done: boolean) {
  await requireUser();
  setDone(Number(id), !!done);
  revalidatePath("/admin", "layout"); // the list, and the number in the menu
}

export async function removeMessage(id: number) {
  await requireUser();
  deleteMessage(Number(id));
  revalidatePath("/admin", "layout");
}

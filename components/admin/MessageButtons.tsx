"use client";

import { useTransition } from "react";
import { markMessage, removeMessage } from "@/app/admin/(panel)/messages/actions";
import { btn } from "./ui";

/** Done / Move Back to New, and Delete, for one message (a newsletter address only has Remove). */
export function MessageButtons({ id, done, who, newsletter }: { id: number; done: boolean; who: string; newsletter?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap gap-2">
      {!newsletter && (
        <button type="button" className={btn.small} disabled={pending} onClick={() => start(() => markMessage(id, !done))}>
          {done ? "Move Back to New" : "Mark as Done"}
        </button>
      )}
      <button type="button" className={`${btn.small} hover:border-a-bad-line hover:text-a-bad`} disabled={pending}
        onClick={() => confirm(newsletter ? `Remove ${who} from the newsletter list?` : `Delete the message from ${who}? This can't be undone.`) && start(() => removeMessage(id))}>
        {newsletter ? "Remove" : "Delete"}
      </button>
    </div>
  );
}

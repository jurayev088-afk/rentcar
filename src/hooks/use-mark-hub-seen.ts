"use client";

import { useEffect, useRef } from "react";
import { useUser } from "@/src/constants/UseMeContext";
import {
  writeHubSeen,
  type HubSeenKind,
} from "@/src/lib/hub-unseen";

export function useMarkHubSeen(
  kind: HubSeenKind,
  items: { id: string; fingerprint: string }[] | undefined,
  ready: boolean,
) {
  const { user } = useUser();
  const savedRef = useRef(false);

  useEffect(() => {
    if (savedRef.current) return;
    if (!user?.id || !ready || !items) return;
    writeHubSeen(user.id, kind, items);
    savedRef.current = true;
  }, [user?.id, kind, items, ready]);
}

import type { SyncResult } from "../lib/sync";
import type { Translate } from "./errorMessages";

export function getSyncMessage(result: SyncResult, t: Translate): string {
  switch (result.status) {
    case "OFFLINE":
      return t("sync.offline");
    case "DEMO":
      return t("sync.demo");
    case "PARTIAL":
      return t("sync.partial", {
        synced: result.synced,
        pending: result.pending,
      });
    case "SYNCED":
      return result.synced === 0
        ? t("sync.upToDate")
        : t("sync.completed", { count: result.synced });
    default:
      return t("errors.generic");
  }
}

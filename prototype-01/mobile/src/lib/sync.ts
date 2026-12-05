import * as Network from "expo-network";
import { getToken } from "./auth";
import { apiRequest } from "./api";
import {
  getPendingCount,
  getPendingOperations,
  markOperationSynced,
  markOperationRetry,
} from "./localDb";

type PushResult = {
  operation_id: string;
  status: string;
  entity_type?: string;
  entity_id?: string;
  client_id?: string;
  message?: string;
};

export type SyncResult = {
  status: "OFFLINE" | "DEMO" | "SYNCED" | "PARTIAL";
  synced: number;
  pending: number;
  /** Backward-compatible legacy message; UI should use getSyncMessage(). */
  message: string;
};

export async function syncPendingOperations(): Promise<SyncResult> {
  const pendingBefore = await getPendingCount();
  const network = await Network.getNetworkStateAsync();

  if (!network.isConnected || network.isInternetReachable === false) {
    return {
      status: "OFFLINE",
      synced: 0,
      pending: pendingBefore,
      message: "ইন্টারনেট সংযোগ নেই",
    };
  }

  if (!(await getToken())) {
    return {
      status: "DEMO",
      synced: 0,
      pending: pendingBefore,
      message: "ডেমো মোডে সার্ভার Sync করতে অ্যাকাউন্টে লগইন করুন",
    };
  }

  const pendingOperations = await getPendingOperations();
  if (!pendingOperations.length) {
    return {
      status: "SYNCED",
      synced: 0,
      pending: 0,
      message: "সব হিসাব Sync করা আছে",
    };
  }

  // Customer creation must reach the server before ledger entries that refer to it.
  const operations = pendingOperations
    .map((operation) => ({
      operation_id: operation.operation_id,
      operation_type: operation.operation_type,
      payload: JSON.parse(operation.payload_json),
    }))
    .sort(
      (a, b) =>
        (a.operation_type === "CUSTOMER_CREATE" ? 0 : 1) -
        (b.operation_type === "CUSTOMER_CREATE" ? 0 : 1)
    );

  const response = await apiRequest<{ results: PushResult[] }>("/sync/push", {
    method: "POST",
    body: JSON.stringify({ operations }),
  });

  let synced = 0;
  for (const result of response.results) {
    if (result.status === "APPLIED" || result.status === "ALREADY_APPLIED") {
      await markOperationSynced(result.operation_id, result);
      synced += 1;
    } else {
      await markOperationRetry(
        result.operation_id,
        result.message || "Sync retry required"
      );
    }
  }

  const remaining = await getPendingCount();
  return {
    status: remaining ? "PARTIAL" : "SYNCED",
    synced,
    pending: remaining,
    message: remaining
      ? `${synced}টি Sync হয়েছে, ${remaining}টি অপেক্ষায়`
      : `${synced}টি হিসাব Sync হয়েছে`,
  };
}

export type UUID = string;

export type RecordStatus = "active" | "deleted";

export interface BaseRecord {
  id: UUID;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  version: number;
  syncStatus: "pending" | "synced" | "conflict";
}

export type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };
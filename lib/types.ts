export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string | null;
  modifiedTime?: string | null;
  iconLink?: string | null;
  webViewLink?: string | null;
  thumbnailLink?: string | null;
  parents?: string[] | null;
  childCount?: number;
  childSize?: number;
}

export interface StorageQuota {
  limit?: string | null;
  usage?: string | null;
  usageInDrive?: string | null;
  usageInDriveTrash?: string | null;
}

export interface AccountProfile {
  email?: string | null;
  displayName?: string | null;
  photoLink?: string | null;
}

export interface AccountSummary {
  id: string;
  label: string;
  connected: boolean;
  profile: AccountProfile | null;
  storageQuota: StorageQuota | null;
}

export interface Breadcrumb {
  id: string;
  name: string;
}

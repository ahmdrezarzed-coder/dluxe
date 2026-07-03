export interface SessionData {
  step?: string;
  awaitingDirectMessage?: boolean;
  newWork?: {
    title?: string;
    description?: string;
    imageFileId?: string;
    link?: string;
    categoryId?: number;
  };
  newCategory?: {
    name?: string;
    emoji?: string;
  };
  newVendor?: {
    category?: string;
    name?: string;
    address?: string;
    imageFileId?: string;
    website?: string;
  };
  editWorkId?: number;
  deleteWorkId?: number;
  editVendorId?: number;
  deleteVendorId?: number;
}

export interface SessionData {
  step?: string;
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
  editWorkId?: number;
  deleteWorkId?: number;
}

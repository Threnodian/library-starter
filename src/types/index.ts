export type ItemCategory = "book" | "magazine" | "digital";

export type MemberStats = {
  memberId: string;
  name: string;
  totalBorrowed: number; // termasuk yang sudah dikembalikan
  activeLoans: number;   // yang masih dipinjam saat ini
  totalFine: number;     // total denda dari pinjaman aktif yang overdue
};

export type CatalogSummary = {
  total: number;
  byCategory: Map<ItemCategory, number>;
};

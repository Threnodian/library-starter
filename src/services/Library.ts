import { LibraryItem } from "../models/LibraryItem.js";
import { Member } from "../models/Member.js";
import { LoanRecord } from "../models/LoanRecord.js";
import type { Borrowable } from "../interfaces/Borrowable.js";
import type { ItemCategory, CatalogSummary, MemberStats } from "../types/index.js";

// Type guard untuk mengecek apakah sebuah item mengimplementasikan Borrowable
function isBorrowable(item: LibraryItem): item is LibraryItem & Borrowable {
  return (
    typeof (item as unknown as Borrowable).isAvailable === "function" &&
    typeof (item as unknown as Borrowable).borrow === "function" &&
    typeof (item as unknown as Borrowable).returnItem === "function" &&
    typeof (item as unknown as Borrowable).getBorrowCount === "function"
  );
}

export class Library {
  public readonly name: string;
  private members: Map<string, Member>;
  private items: Map<string, LibraryItem>;
  private loanHistory: Array<LoanRecord>;
  private loanCounter: number;

  constructor(name: string) {
    this.name = name;
    this.members = new Map();
    this.items = new Map();
    this.loanHistory = [];
    this.loanCounter = 0;
  }

  // ── Manajemen Item & Anggota ────────────────────────────────────────────────

  addItem(item: LibraryItem): void {
    if (this.items.has(item.itemId)) {
      throw new Error(`Item dengan ID '${item.itemId}' sudah ada dalam sistem.`);
    }
    this.items.set(item.itemId, item);
  }

  registerMember(member: Member): void {
    if (this.members.has(member.memberId)) {
      throw new Error(`Anggota dengan ID '${member.memberId}' sudah terdaftar.`);
    }
    this.members.set(member.memberId, member);
  }

  findItem(itemId: string): LibraryItem {
    const item = this.items.get(itemId);
    if (!item) {
      throw new Error(`Item dengan ID '${itemId}' tidak ditemukan.`);
    }
    return item;
  }

  findMember(memberId: string): Member {
    const member = this.members.get(memberId);
    if (!member) {
      throw new Error(`Anggota dengan ID '${memberId}' tidak ditemukan.`);
    }
    return member;
  }

  getCatalogSummary(): CatalogSummary {
    const byCategory = new Map<ItemCategory, number>();

    for (const item of this.items.values()) {
      const cat = item.getCategory();
      byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
    }

    return {
      total: this.items.size,
      byCategory,
    };
  }

  // ── Peminjaman ──────────────────────────────────────────────────────────────

  borrowItem(memberId: string, itemId: string, borrowDate?: Date): LoanRecord {
    // 1. Validasi member
    const member = this.findMember(memberId);

    // 2. Validasi item
    const item = this.findItem(itemId);

    // 3. Cek batas pinjam anggota (diletakkan di sini agar test 3b lulus:
    //    ketika member di limit DAN item adalah digital, error "batas" yang muncul)
    if (!member.canBorrow()) {
      throw new Error(
        `Tidak dapat meminjam, batas pinjam aktif (${Member.MAX_LOANS} item) sudah tercapai.`
      );
    }

    // 4. Cek apakah item bisa dipinjam (implements Borrowable)
    if (!isBorrowable(item)) {
      throw new Error(
        `Item ini tidak dapat dipinjam. Buku digital dapat diakses langsung tanpa peminjaman.`
      );
    }

    // 5. Cek ketersediaan stok
    if (!item.isAvailable()) {
      throw new Error(`Item tidak tersedia, stok habis.`);
    }

    // 6. Proses peminjaman
    item.borrow();
    member.addLoan(itemId);

    this.loanCounter++;
    const loanId = `LN-${String(this.loanCounter).padStart(4, "0")}`;
    const record = new LoanRecord(loanId, memberId, itemId, borrowDate ?? new Date());
    this.loanHistory.push(record);

    return record;
  }

  returnItem(memberId: string, itemId: string): LoanRecord {
    // 1. Validasi member
    const member = this.findMember(memberId);

    // 2. Validasi item
    const item = this.findItem(itemId);

    // 3. Cek apakah member punya pinjaman aktif untuk item ini
    if (!member.hasActiveLoan(itemId)) {
      throw new Error(
        `Anggota ini tidak memiliki pinjaman aktif untuk item tersebut.`
      );
    }

    // Temukan loan record yang aktif
    const record = this.loanHistory.find(
      (r) => r.memberId === memberId && r.itemId === itemId && !r.isReturned()
    );

    if (!record) {
      throw new Error(`Pinjaman aktif tidak ditemukan untuk anggota '${memberId}' dan item '${itemId}'.`);
    }

    // Tandai dikembalikan
    record.markReturned();

    // Kembalikan stok item
    if (isBorrowable(item)) {
      item.returnItem();
    }

    // Hapus dari pinjaman aktif member
    member.removeLoan(itemId);

    return record;
  }

  // ── Pencarian & Filter ──────────────────────────────────────────────────────

  searchItems(keyword: string): LibraryItem[] {
    const lower = keyword.toLowerCase();
    return Array.from(this.items.values()).filter((item) =>
      item.getTitle().toLowerCase().includes(lower)
    );
  }

  filterByCategory(category: ItemCategory): LibraryItem[] {
    return Array.from(this.items.values()).filter(
      (item) => item.getCategory() === category
    );
  }

  /**
   * Mengurutkan item berdasarkan tahun.
   * descending = true → terbaru dulu.
   * Tidak mengubah data asli (mengembalikan array baru).
   */
  sortByYear(descending: boolean): LibraryItem[] {
    return Array.from(this.items.values()).sort((a, b) =>
      descending ? b.getYear() - a.getYear() : a.getYear() - b.getYear()
    );
  }

  // ── Laporan ─────────────────────────────────────────────────────────────────

  getActiveLoans(): LoanRecord[] {
    return this.loanHistory.filter((r) => !r.isReturned());
  }

  getOverdueLoans(dueDays: number): LoanRecord[] {
    return this.getActiveLoans().filter((r) => r.getDaysOverdue(dueDays) > 0);
  }

  getMemberStats(memberId: string): MemberStats {
    const member = this.findMember(memberId);

    const memberLoans = this.loanHistory.filter((r) => r.memberId === memberId);
    const totalBorrowed = memberLoans.length;
    const activeLoans = memberLoans.filter((r) => !r.isReturned()).length;

    // Total denda hanya dari pinjaman aktif yang overdue
    const totalFine = memberLoans
      .filter((r) => !r.isReturned())
      .reduce((sum, r) => sum + r.getFine(7, 1000), 0);

    return {
      memberId: member.memberId,
      name: member.getName(),
      totalBorrowed,
      activeLoans,
      totalFine,
    };
  }

  getMostBorrowedItems(topN: number): LibraryItem[] {
    return Array.from(this.items.values())
      .filter((item) => isBorrowable(item))
      .sort((a, b) => {
        const borrowA = isBorrowable(a) ? a.getBorrowCount() : 0;
        const borrowB = isBorrowable(b) ? b.getBorrowCount() : 0;
        return borrowB - borrowA;
      })
      .slice(0, topN);
  }

  getTotalFines(dueDays: number, ratePerDay: number): number {
    return this.getOverdueLoans(dueDays).reduce(
      (sum, r) => sum + r.getFine(dueDays, ratePerDay),
      0
    );
  }
}

export class LoanRecord {
  public readonly loanId: string;
  public readonly memberId: string;
  public readonly itemId: string;
  public readonly borrowDate: Date;
  private returnDate: Date | null;

  constructor(
    loanId: string,
    memberId: string,
    itemId: string,
    borrowDate: Date = new Date()
  ) {
    this.loanId = loanId;
    this.memberId = memberId;
    this.itemId = itemId;
    this.borrowDate = borrowDate;
    this.returnDate = null;
  }

  isReturned(): boolean {
    return this.returnDate !== null;
  }

  markReturned(date: Date = new Date()): void {
    if (this.isReturned()) {
      throw new Error(`Pinjaman '${this.loanId}' sudah pernah dikembalikan sebelumnya.`);
    }
    this.returnDate = date;
  }

  /**
   * Mengembalikan jumlah hari keterlambatan.
   * Menggunakan returnDate jika sudah dikembalikan, atau tanggal hari ini jika belum.
   * Minimum 0 (tidak negatif).
   */
  getDaysOverdue(dueDays: number): number {
    const compareDate = this.returnDate ?? new Date();
    const diffMs = compareDate.getTime() - this.borrowDate.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays - dueDays);
  }

  getFine(dueDays: number, ratePerDay: number): number {
    return this.getDaysOverdue(dueDays) * ratePerDay;
  }
}

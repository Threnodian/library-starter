import { LibraryItem } from "./LibraryItem.js";
import type { Borrowable } from "../interfaces/Borrowable.js";
import type { ItemCategory } from "../types/index.js";

export class Magazine extends LibraryItem implements Borrowable {
  private publisher: string;
  public readonly issueNumber: number;
  private available: boolean;
  private borrowCount: number;

  constructor(
    itemId: string,
    title: string,
    year: number,
    publisher: string,
    issueNumber: number
  ) {
    super(itemId, title, year);
    this.publisher = publisher;
    this.issueNumber = issueNumber;
    this.available = true;
    this.borrowCount = 0;
    // Enforce readonly at runtime
    Object.defineProperty(this, "issueNumber", { writable: false, configurable: false });
  }

  isAvailable(): boolean {
    return this.available;
  }

  borrow(): boolean {
    if (!this.available) return false;
    this.available = false;
    this.borrowCount++;
    return true;
  }

  returnItem(): void {
    this.available = true;
  }

  getBorrowCount(): number {
    return this.borrowCount;
  }

  getCategory(): ItemCategory {
    return "magazine";
  }

  getDescription(): string {
    return `Majalah edisi ${this.issueNumber}, penerbit ${this.publisher} — ${this.available ? "Tersedia" : "Dipinjam"}`;
  }
}

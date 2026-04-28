import type { ItemCategory } from "../types/index.js";

export abstract class LibraryItem {
  public readonly itemId: string;
  protected title: string;
  protected year: number;

  constructor(itemId: string, title: string, year: number) {
    // Runtime guard — TypeScript abstract is compile-time only
    if (new.target === LibraryItem) {
      throw new Error("Cannot instantiate abstract class LibraryItem directly.");
    }
    this.itemId = itemId;
    this.title = title;
    this.year = year;
    // Enforce readonly at runtime (TypeScript readonly is compile-time only)
    Object.defineProperty(this, "itemId", { writable: false, configurable: false });
  }

  getTitle(): string {
    return this.title;
  }

  getYear(): number {
    return this.year;
  }

  abstract getCategory(): ItemCategory;
  abstract getDescription(): string;

  toString(): string {
    return `[${this.getCategory()}] ${this.itemId} - ${this.title} (${this.year})`;
  }
}

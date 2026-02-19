import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'select' | 'search' | 'date';
  options?: FilterOption[];
  placeholder?: string;
}

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="filter-bar">
      <div *ngFor="let filter of filters" class="filter-item">
        <!-- Search input -->
        <ng-container *ngIf="filter.type === 'search'">
          <input
            type="text"
            [placeholder]="filter.placeholder || 'Search...'"
            [(ngModel)]="values[filter.key]"
            (input)="onFilterChange()"
          />
        </ng-container>

        <!-- Select dropdown -->
        <ng-container *ngIf="filter.type === 'select'">
          <select [(ngModel)]="values[filter.key]" (change)="onFilterChange()">
            <option value="">{{ filter.label }}</option>
            <option *ngFor="let opt of filter.options" [value]="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </ng-container>

        <!-- Date input -->
        <ng-container *ngIf="filter.type === 'date'">
          <input
            type="date"
            [(ngModel)]="values[filter.key]"
            (change)="onFilterChange()"
          />
        </ng-container>
      </div>

      <button *ngIf="showClear && hasActiveFilters" class="clear-btn" (click)="clearFilters()">
        Clear
      </button>
    </div>
  `,
  styles: [`
    .filter-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      padding: 1rem;
      background: #f9fafb;
      border-radius: 0.5rem;
      margin-bottom: 1rem;
    }
    .filter-item input,
    .filter-item select {
      padding: 0.5rem 0.75rem;
      border: 1px solid #d1d5db;
      border-radius: 0.375rem;
      font-size: 0.875rem;
      min-width: 150px;
    }
    .filter-item input:focus,
    .filter-item select:focus {
      outline: none;
      border-color: #2563eb;
    }
    .clear-btn {
      padding: 0.5rem 0.75rem;
      background: white;
      border: 1px solid #d1d5db;
      border-radius: 0.375rem;
      font-size: 0.875rem;
      cursor: pointer;
      color: #6b7280;
    }
    .clear-btn:hover { background: #f3f4f6; }
  `],
})
export class FilterBarComponent {
  @Input() filters: FilterConfig[] = [];
  @Input() showClear = true;
  @Output() filterChange = new EventEmitter<Record<string, any>>();

  values: Record<string, any> = {};

  get hasActiveFilters(): boolean {
    return Object.values(this.values).some((v) => v !== '' && v !== null && v !== undefined);
  }

  onFilterChange(): void {
    const activeFilters: Record<string, any> = {};
    for (const [key, value] of Object.entries(this.values)) {
      if (value !== '' && value !== null && value !== undefined) {
        activeFilters[key] = value;
      }
    }
    this.filterChange.emit(activeFilters);
  }

  clearFilters(): void {
    this.values = {};
    this.filterChange.emit({});
  }
}

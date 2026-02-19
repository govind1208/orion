import { Component, Input, Output, EventEmitter, ContentChild, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
}

export interface PageEvent {
  page: number;
  limit: number;
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="table-container">
      <!-- Loading overlay -->
      <div *ngIf="loading" class="loading-overlay">
        <span class="spinner"></span>
      </div>

      <!-- Table -->
      <table>
        <thead>
          <tr>
            <th
              *ngFor="let col of columns"
              [style.width]="col.width"
              [class.sortable]="col.sortable"
              (click)="col.sortable && onSort(col.key)"
            >
              {{ col.label }}
              <span *ngIf="col.sortable && sortKey === col.key" class="sort-icon">
                {{ sortDirection === 'asc' ? '↑' : '↓' }}
              </span>
            </th>
            <th *ngIf="hasActions" class="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr *ngIf="data.length === 0 && !loading">
            <td [attr.colspan]="columns.length + (hasActions ? 1 : 0)" class="empty-row">
              {{ emptyMessage }}
            </td>
          </tr>
          <tr *ngFor="let row of data; let i = index" (click)="onRowClick(row)">
            <td *ngFor="let col of columns">
              <ng-container *ngIf="cellTemplate; else defaultCell">
                <ng-container
                  *ngTemplateOutlet="cellTemplate; context: { $implicit: row, column: col }"
                ></ng-container>
              </ng-container>
              <ng-template #defaultCell>
                {{ row[col.key] }}
              </ng-template>
            </td>
            <td *ngIf="hasActions" class="actions-cell">
              <ng-container
                *ngTemplateOutlet="actionsTemplate; context: { $implicit: row }"
              ></ng-container>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- Pagination -->
      <div *ngIf="showPagination && total > 0" class="pagination">
        <span class="pagination-info">
          Showing {{ (page - 1) * limit + 1 }} - {{ Math.min(page * limit, total) }} of {{ total }}
        </span>
        <div class="pagination-controls">
          <button
            [disabled]="page === 1"
            (click)="onPageChange(page - 1)"
          >
            Previous
          </button>
          <span class="page-number">{{ page }}</span>
          <button
            [disabled]="page * limit >= total"
            (click)="onPageChange(page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .table-container {
      position: relative;
      background: white;
      border-radius: 0.5rem;
      border: 1px solid #e5e7eb;
      overflow: hidden;
    }
    .loading-overlay {
      position: absolute;
      inset: 0;
      background: rgba(255,255,255,0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 10;
    }
    .spinner {
      width: 2rem;
      height: 2rem;
      border: 3px solid #e5e7eb;
      border-top-color: #2563eb;
      border-radius: 50%;
      animation: spin 0.6s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th, td {
      padding: 0.75rem 1rem;
      text-align: left;
      border-bottom: 1px solid #e5e7eb;
    }
    th {
      background: #f9fafb;
      font-weight: 600;
      font-size: 0.75rem;
      text-transform: uppercase;
      color: #6b7280;
    }
    th.sortable {
      cursor: pointer;
      user-select: none;
    }
    th.sortable:hover { background: #f3f4f6; }
    .sort-icon { margin-left: 0.25rem; }
    td { font-size: 0.875rem; color: #374151; }
    tbody tr:hover { background: #f9fafb; }
    .empty-row {
      text-align: center;
      padding: 2rem;
      color: #9ca3af;
    }
    .actions-col { width: 100px; text-align: right; }
    .actions-cell { text-align: right; }
    .pagination {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      border-top: 1px solid #e5e7eb;
      background: #f9fafb;
    }
    .pagination-info {
      font-size: 0.875rem;
      color: #6b7280;
    }
    .pagination-controls {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .pagination-controls button {
      padding: 0.375rem 0.75rem;
      font-size: 0.875rem;
      border: 1px solid #d1d5db;
      background: white;
      border-radius: 0.375rem;
      cursor: pointer;
    }
    .pagination-controls button:hover:not(:disabled) { background: #f3f4f6; }
    .pagination-controls button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .page-number {
      padding: 0 0.5rem;
      font-weight: 500;
    }
  `],
})
export class DataTableComponent {
  @Input() columns: TableColumn[] = [];
  @Input() data: any[] = [];
  @Input() loading = false;
  @Input() emptyMessage = 'No data available';
  @Input() showPagination = true;
  @Input() page = 1;
  @Input() limit = 20;
  @Input() total = 0;
  @Input() hasActions = false;
  @Input() sortKey = '';
  @Input() sortDirection: 'asc' | 'desc' = 'asc';

  @Output() rowClick = new EventEmitter<any>();
  @Output() pageChange = new EventEmitter<PageEvent>();
  @Output() sortChange = new EventEmitter<{ key: string; direction: 'asc' | 'desc' }>();

  @ContentChild('cellTemplate') cellTemplate!: TemplateRef<any>;
  @ContentChild('actionsTemplate') actionsTemplate!: TemplateRef<any>;

  Math = Math;

  onRowClick(row: any): void {
    this.rowClick.emit(row);
  }

  onPageChange(newPage: number): void {
    this.pageChange.emit({ page: newPage, limit: this.limit });
  }

  onSort(key: string): void {
    const direction = this.sortKey === key && this.sortDirection === 'asc' ? 'desc' : 'asc';
    this.sortChange.emit({ key, direction });
  }
}

import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuditLogsStore } from '../store/audit-logs.store';
import { DataTableComponent, TableColumn } from 'src/app/shared/ui/molecules/data-table/data-table.component';
import { FilterBarComponent, FilterConfig } from 'src/app/shared/ui/molecules/filter-bar/filter-bar.component';
import { BadgeComponent } from 'src/app/shared/ui/atoms/badge/badge.component';
import { AdminActionType } from 'src/app/core/services/admin-api.service';

@Component({
  selector: 'app-audit-logs-page',
  standalone: true,
  imports: [
    CommonModule,
    DataTableComponent,
    FilterBarComponent,
    BadgeComponent,
  ],
  template: `
    <div class="audit-logs-page">
      <header class="page-header">
        <h1>Audit Logs</h1>
        <p class="subtitle">Track all administrative actions</p>
      </header>

      <app-filter-bar
        [filters]="filterConfig"
        (filterChange)="onFilterChange($event)"
      ></app-filter-bar>

      <app-data-table
        [columns]="columns"
        [data]="store.logs()"
        [loading]="store.loading()"
        [page]="store.page()"
        [limit]="store.limit()"
        [total]="store.total()"
        [hasActions]="false"
        (pageChange)="onPageChange($event)"
      >
        <ng-template #cellTemplate let-row let-column="column">
          <ng-container [ngSwitch]="column.key">
            <span *ngSwitchCase="'actionType'">
              <app-badge
                [text]="formatActionType(row.actionType)"
                [variant]="getActionBadgeVariant(row.actionType)"
              ></app-badge>
            </span>
            <span *ngSwitchCase="'targetEntityType'">
              {{ row.targetEntityType || '-' }}
            </span>
            <span *ngSwitchCase="'reason'">
              {{ row.reason || '-' }}
            </span>
            <span *ngSwitchCase="'createdAt'">
              {{ row.createdAt | date:'medium' }}
            </span>
            <span *ngSwitchDefault>{{ row[column.key] || '-' }}</span>
          </ng-container>
        </ng-template>
      </app-data-table>
    </div>
  `,
  styles: [`
    .audit-logs-page { padding: 1.5rem; }
    .page-header { margin-bottom: 1rem; }
    .page-header h1 {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0;
    }
    .subtitle {
      color: #6b7280;
      margin-top: 0.25rem;
    }
  `],
})
export class AuditLogsPageComponent implements OnInit {
  readonly store = inject(AuditLogsStore);

  columns: TableColumn[] = [
    { key: 'actionType', label: 'Action', sortable: true },
    { key: 'targetEntityType', label: 'Entity Type' },
    { key: 'reason', label: 'Reason' },
    { key: 'ipAddress', label: 'IP Address' },
    { key: 'createdAt', label: 'Date', sortable: true },
  ];

  filterConfig: FilterConfig[] = [
    {
      key: 'actionType',
      label: 'Action Type',
      type: 'select',
      options: [
        { value: 'USER_SUSPENDED', label: 'User Suspended' },
        { value: 'USER_UNSUSPENDED', label: 'User Unsuspended' },
        { value: 'USER_LOCKED', label: 'User Locked' },
        { value: 'USER_UNLOCKED', label: 'User Unlocked' },
        { value: 'PROJECT_APPROVED', label: 'Project Approved' },
        { value: 'PROJECT_REJECTED', label: 'Project Rejected' },
        { value: 'DISPUTE_RESOLVED', label: 'Dispute Resolved' },
        { value: 'DISPUTE_ESCALATED', label: 'Dispute Escalated' },
      ],
    },
    { key: 'startDate', label: 'Start Date', type: 'date' },
    { key: 'endDate', label: 'End Date', type: 'date' },
  ];

  ngOnInit(): void {
    this.store.loadLogs({});
  }

  onFilterChange(filters: Record<string, any>): void {
    this.store.loadLogs(filters);
  }

  onPageChange(event: { page: number; limit: number }): void {
    this.store.setPage(event.page);
    this.store.loadLogs(this.store.filters());
  }

  formatActionType(action: string): string {
    return action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }

  getActionBadgeVariant(action: string): string {
    if (action.includes('SUSPENDED') || action.includes('LOCKED') || action.includes('REJECTED')) {
      return 'error';
    }
    if (action.includes('APPROVED') || action.includes('RESOLVED') || action.includes('UNLOCKED')) {
      return 'success';
    }
    if (action.includes('ESCALATED')) {
      return 'warning';
    }
    return 'info';
  }
}

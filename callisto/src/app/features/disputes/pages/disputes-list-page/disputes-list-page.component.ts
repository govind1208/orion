import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DisputesStore } from '../store/disputes.store';
import { DataTableComponent, TableColumn } from 'src/app/shared/ui/molecules/data-table/data-table.component';
import { FilterBarComponent, FilterConfig } from 'src/app/shared/ui/molecules/filter-bar/filter-bar.component';
import { ActionMenuComponent, ActionMenuItem } from 'src/app/shared/ui/molecules/action-menu/action-menu.component';
import { BadgeComponent } from 'src/app/shared/ui/atoms/badge/badge.component';
import { StatCardComponent } from 'src/app/shared/ui/molecules/stat-card/stat-card.component';
import { DisputeStatus, DisputeResolution } from 'src/app/core/services/admin-api.service';

@Component({
  selector: 'app-disputes-list-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DataTableComponent,
    FilterBarComponent,
    ActionMenuComponent,
    BadgeComponent,
    StatCardComponent,
  ],
  template: `
    <div class="disputes-page">
      <header class="page-header">
        <h1>Dispute Management</h1>
      </header>

      <!-- Stats Overview -->
      <div class="stats-row">
        <app-stat-card
          label="Open"
          [value]="store.openCount()"
          icon="📋"
          variant="orange"
        ></app-stat-card>
        <app-stat-card
          label="Escalated"
          [value]="store.escalatedCount()"
          icon="🚨"
          variant="red"
        ></app-stat-card>
      </div>

      <app-filter-bar
        [filters]="filterConfig"
        (filterChange)="onFilterChange($event)"
      ></app-filter-bar>

      <app-data-table
        [columns]="columns"
        [data]="store.disputes()"
        [loading]="store.loading()"
        [page]="store.page()"
        [limit]="store.limit()"
        [total]="store.total()"
        [hasActions]="true"
        (pageChange)="onPageChange($event)"
      >
        <ng-template #cellTemplate let-row let-column="column">
          <ng-container [ngSwitch]="column.key">
            <span *ngSwitchCase="'status'">
              <app-badge
                [text]="row.status"
                [variant]="getStatusBadgeVariant(row.status)"
              ></app-badge>
            </span>
            <span *ngSwitchCase="'type'">
              <app-badge [text]="row.type" variant="gray"></app-badge>
            </span>
            <span *ngSwitchCase="'priority'">
              {{ '⚡'.repeat(row.priority) }}
            </span>
            <span *ngSwitchCase="'createdAt'">
              {{ row.createdAt | date:'mediumDate' }}
            </span>
            <span *ngSwitchDefault>{{ row[column.key] }}</span>
          </ng-container>
        </ng-template>

        <ng-template #actionsTemplate let-row>
          <app-action-menu
            [items]="getActionItems(row)"
            (actionSelected)="onAction($event, row)"
          ></app-action-menu>
        </ng-template>
      </app-data-table>
    </div>

    <!-- Resolve Modal -->
    <div *ngIf="showResolveModal" class="modal-overlay" (click)="closeModal()">
      <div class="modal" (click)="$event.stopPropagation()">
        <h3>Resolve Dispute</h3>
        <div class="form-group">
          <label>Resolution:</label>
          <select [(ngModel)]="resolution">
            <option value="">Select resolution...</option>
            <option value="FAVOR_CLIENT">Favor Client</option>
            <option value="FAVOR_CONTRACTOR">Favor Contractor</option>
            <option value="MUTUAL_AGREEMENT">Mutual Agreement</option>
            <option value="PARTIAL_REFUND">Partial Refund</option>
            <option value="NO_ACTION">No Action</option>
          </select>
        </div>
        <div class="form-group">
          <label>Notes:</label>
          <textarea
            [(ngModel)]="resolveNotes"
            placeholder="Resolution notes..."
            rows="3"
          ></textarea>
        </div>
        <div class="modal-actions">
          <button class="btn-cancel" (click)="closeModal()">Cancel</button>
          <button
            class="btn-confirm"
            [disabled]="!resolution || !resolveNotes.trim()"
            (click)="confirmResolve()"
          >
            Resolve
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .disputes-page { padding: 1.5rem; }
    .page-header { margin-bottom: 1rem; }
    .page-header h1 {
      font-size: 1.5rem;
      font-weight: 700;
      margin: 0;
    }
    .stats-row {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 1rem;
      margin-bottom: 1rem;
    }
    .modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100;
    }
    .modal {
      background: white;
      padding: 1.5rem;
      border-radius: 0.5rem;
      width: 100%;
      max-width: 450px;
    }
    .modal h3 { margin: 0 0 1rem 0; }
    .form-group { margin-bottom: 1rem; }
    .form-group label {
      display: block;
      font-size: 0.875rem;
      font-weight: 500;
      margin-bottom: 0.25rem;
    }
    .form-group select,
    .form-group textarea {
      width: 100%;
      padding: 0.5rem;
      border: 1px solid #d1d5db;
      border-radius: 0.375rem;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.5rem;
    }
    .btn-cancel, .btn-confirm {
      padding: 0.5rem 1rem;
      border-radius: 0.375rem;
      cursor: pointer;
    }
    .btn-cancel {
      border: 1px solid #d1d5db;
      background: white;
    }
    .btn-confirm {
      background: #2563eb;
      color: white;
      border: none;
    }
    .btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }
  `],
})
export class DisputesListPageComponent implements OnInit {
  readonly store = inject(DisputesStore);

  showResolveModal = false;
  resolution = '';
  resolveNotes = '';
  targetDisputeId = '';

  columns: TableColumn[] = [
    { key: 'subject', label: 'Subject', sortable: true },
    { key: 'type', label: 'Type' },
    { key: 'status', label: 'Status', sortable: true },
    { key: 'priority', label: 'Priority', sortable: true },
    { key: 'createdAt', label: 'Created', sortable: true },
  ];

  filterConfig: FilterConfig[] = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'OPEN', label: 'Open' },
        { value: 'UNDER_REVIEW', label: 'Under Review' },
        { value: 'ESCALATED', label: 'Escalated' },
        { value: 'RESOLVED', label: 'Resolved' },
      ],
    },
    {
      key: 'type',
      label: 'Type',
      type: 'select',
      options: [
        { value: 'PAYMENT', label: 'Payment' },
        { value: 'QUALITY', label: 'Quality' },
        { value: 'DEADLINE', label: 'Deadline' },
        { value: 'COMMUNICATION', label: 'Communication' },
        { value: 'SCOPE', label: 'Scope' },
      ],
    },
  ];

  ngOnInit(): void {
    this.store.loadDisputes({});
    this.store.loadDisputeStats();
  }

  onFilterChange(filters: Record<string, any>): void {
    this.store.loadDisputes(filters);
  }

  onPageChange(event: { page: number; limit: number }): void {
    this.store.setPage(event.page);
    this.store.loadDisputes(this.store.filters());
  }

  getActionItems(dispute: any): ActionMenuItem[] {
    const items: ActionMenuItem[] = [
      { label: 'View Details', icon: '👁️', action: 'view' },
    ];

    if (dispute.status !== 'RESOLVED') {
      items.push({ label: 'Resolve', icon: '✅', action: 'resolve' });
      if (dispute.status !== 'ESCALATED') {
        items.push({ label: 'Escalate', icon: '⬆️', action: 'escalate', variant: 'danger' });
      }
    }

    return items;
  }

  onAction(action: string, dispute: any): void {
    this.targetDisputeId = dispute.id;

    switch (action) {
      case 'view':
        this.store.loadDisputeDetails(dispute.id);
        break;
      case 'resolve':
        this.showResolveModal = true;
        break;
      case 'escalate':
        this.store.escalateDispute({
          disputeId: dispute.id,
          reason: 'Escalated by admin',
        });
        break;
    }
  }

  confirmResolve(): void {
    this.store.resolveDispute({
      disputeId: this.targetDisputeId,
      resolution: this.resolution as DisputeResolution,
      notes: this.resolveNotes,
    });
    this.closeModal();
  }

  closeModal(): void {
    this.showResolveModal = false;
    this.resolution = '';
    this.resolveNotes = '';
    this.targetDisputeId = '';
  }

  getStatusBadgeVariant(status: string): string {
    const map: Record<string, string> = {
      OPEN: 'warning',
      UNDER_REVIEW: 'blue',
      ESCALATED: 'error',
      RESOLVED: 'success',
      CLOSED: 'gray',
    };
    return map[status] || 'gray';
  }
}

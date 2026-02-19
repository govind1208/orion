import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stat-card" [class]="'stat-card--' + variant">
      <div class="stat-header">
        <span class="stat-icon">{{ icon }}</span>
        <span class="stat-label">{{ label }}</span>
      </div>
      <div class="stat-value">{{ value }}</div>
      <div *ngIf="subtext" class="stat-subtext">{{ subtext }}</div>
    </div>
  `,
  styles: [`
    .stat-card {
      background: white;
      border-radius: 0.5rem;
      padding: 1.25rem;
      border: 1px solid #e5e7eb;
      box-shadow: 0 1px 2px rgba(0,0,0,0.05);
    }
    .stat-header {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin-bottom: 0.75rem;
    }
    .stat-icon {
      font-size: 1.25rem;
    }
    .stat-label {
      font-size: 0.875rem;
      color: #6b7280;
      font-weight: 500;
    }
    .stat-value {
      font-size: 1.875rem;
      font-weight: 700;
      color: #111827;
    }
    .stat-subtext {
      font-size: 0.75rem;
      color: #9ca3af;
      margin-top: 0.25rem;
    }
    .stat-card--blue { border-left: 3px solid #2563eb; }
    .stat-card--green { border-left: 3px solid #16a34a; }
    .stat-card--orange { border-left: 3px solid #ea580c; }
    .stat-card--purple { border-left: 3px solid #7c3aed; }
    .stat-card--red { border-left: 3px solid #dc2626; }
  `],
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number = 0;
  @Input() icon = '📊';
  @Input() subtext = '';
  @Input() variant: 'blue' | 'green' | 'orange' | 'purple' | 'red' = 'blue';
}

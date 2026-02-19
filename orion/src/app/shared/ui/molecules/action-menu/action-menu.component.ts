import { Component, Input, Output, EventEmitter, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface ActionMenuItem {
  label: string;
  icon?: string;
  action: string;
  variant?: 'default' | 'danger';
  disabled?: boolean;
}

@Component({
  selector: 'app-action-menu',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="action-menu">
      <button class="trigger" (click)="toggleMenu($event)">
        ⋮
      </button>
      <div *ngIf="isOpen" class="dropdown">
        <button
          *ngFor="let item of items"
          [class.danger]="item.variant === 'danger'"
          [disabled]="item.disabled"
          (click)="onAction(item, $event)"
        >
          <span *ngIf="item.icon" class="icon">{{ item.icon }}</span>
          {{ item.label }}
        </button>
      </div>
    </div>
  `,
  styles: [`
    .action-menu { position: relative; display: inline-block; }
    .trigger {
      background: transparent;
      border: none;
      padding: 0.25rem 0.5rem;
      font-size: 1.25rem;
      cursor: pointer;
      border-radius: 0.25rem;
      color: #6b7280;
    }
    .trigger:hover { background: #f3f4f6; }
    .dropdown {
      position: absolute;
      right: 0;
      top: 100%;
      margin-top: 0.25rem;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 0.375rem;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      min-width: 150px;
      z-index: 50;
    }
    .dropdown button {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      width: 100%;
      padding: 0.5rem 0.75rem;
      text-align: left;
      background: none;
      border: none;
      font-size: 0.875rem;
      cursor: pointer;
      color: #374151;
    }
    .dropdown button:hover { background: #f9fafb; }
    .dropdown button:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .dropdown button.danger { color: #dc2626; }
    .dropdown button.danger:hover { background: #fef2f2; }
    .icon { font-size: 1rem; }
  `],
})
export class ActionMenuComponent {
  @Input() items: ActionMenuItem[] = [];
  @Output() actionSelected = new EventEmitter<string>();

  isOpen = false;

  constructor(private elementRef: ElementRef) {}

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen = false;
    }
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen = !this.isOpen;
  }

  onAction(item: ActionMenuItem, event: MouseEvent): void {
    event.stopPropagation();
    if (!item.disabled) {
      this.actionSelected.emit(item.action);
      this.isOpen = false;
    }
  }
}

import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

interface NavItem {
    path: string;
    label: string;
    shortLabel: string;
}

@Component({
    selector: 'app-shell',
    standalone: true,
    imports: [RouterOutlet, RouterLink, RouterLinkActive],
    styles: [`
      :host {
        --neu-bg: #eef2f6;
        --neu-light: #ffffff;
        --neu-dark: #d1d9e6;
        --neu-text: #334155;
        --neu-muted: #64748b;
        --neu-accent: #059669;
      }

      .neu-surface {
        background-color: var(--neu-bg);
        color: var(--neu-text);
      }

      .neu-flat {
        background-color: var(--neu-bg);
        box-shadow: 6px 6px 12px var(--neu-dark), -6px -6px 12px var(--neu-light);
      }

      .neu-btn {
        background-color: var(--neu-bg);
        color: var(--neu-muted);
        box-shadow: 4px 4px 8px var(--neu-dark), -4px -4px 8px var(--neu-light);
        transition: all 160ms ease;
      }

      .neu-btn:hover {
        color: var(--neu-text);
      }

      .neu-btn:active,
      .neu-active {
        color: var(--neu-accent) !important;
        box-shadow: inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light);
      }

      .neu-badge {
        background-color: var(--neu-bg);
        color: var(--neu-muted);
        box-shadow: inset 2px 2px 5px var(--neu-dark), inset -2px -2px 5px var(--neu-light);
      }

      .neu-dot {
        background-color: #10b981;
        box-shadow: 0 0 0 3px var(--neu-bg), 0 0 8px rgba(16, 185, 129, 0.45);
      }
    `],
    template: `
    <div class="min-h-screen neu-surface flex flex-col">
      <!-- Barre supérieure (tablette / bureau) -->
      <header class="sticky top-0 z-40 neu-surface/95 backdrop-blur-md">
        <div class="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <a
            routerLink="/app/taches-du-jour"
            class="flex items-center gap-2.5 rounded-xl px-3 py-2 font-bold text-sm tracking-tight text-slate-700 shrink-0 neu-btn"
          >
            <span class="h-2.5 w-2.5 rounded-full neu-dot"></span>
            <span>Espace Perso</span>
            <span class="hidden sm:inline rounded-md neu-badge px-2 py-0.5 text-[10px] font-semibold">
              Hors ligne
            </span>
          </a>

          <nav aria-label="Navigation principale" class="hidden md:flex items-center gap-2.5">
            @for (item of navItems; track item.path) {
              <a
                [routerLink]="item.path"
                routerLinkActive="neu-active"
                [routerLinkActiveOptions]="{ exact: true }"
                class="rounded-xl px-3.5 py-2 text-xs font-semibold neu-btn"
              >
                {{ item.label }}
              </a>
            }
          </nav>
        </div>
      </header>

      <!-- Contenu de la route active -->
      <main class="flex-1 pb-24 md:pb-8">
        <router-outlet />
      </main>

      <!-- Barre inférieure (mobile / Capacitor) -->
      <nav
        aria-label="Navigation mobile"
        class="md:hidden fixed bottom-0 inset-x-0 z-40 neu-surface/95 backdrop-blur-md px-2 py-2"
      >
        <div class="grid grid-cols-4 gap-2 h-14 max-w-md mx-auto">
          @for (item of navItems; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="neu-active"
              [routerLinkActiveOptions]="{ exact: true }"
              class="flex flex-col items-center justify-center rounded-xl px-1 text-[11px] font-semibold neu-btn"
            >
              <span>{{ item.shortLabel }}</span>
            </a>
          }
        </div>
      </nav>
    </div>
  `,
})
export class AppShellComponent {
    readonly navItems: NavItem[] = [
        { path: '/app/taches-du-jour', label: 'Tâches du jour', shortLabel: 'Tâches' },
        { path: '/app/engagements', label: 'Engagements', shortLabel: 'Cap' },
        { path: '/app/competences-revenus', label: 'Compétences', shortLabel: 'Journal' },
        { path: '/app/objectifs', label: 'Objectifs', shortLabel: 'Objectifs' },
    ];
}

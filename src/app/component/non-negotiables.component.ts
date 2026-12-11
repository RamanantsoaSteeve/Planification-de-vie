import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LocalStorageService } from '../services/local-storage.service';

interface DailyCommitmentLog {
  date: string; // YYYY-MM-DD
  deepWorkHours: number;
  deepWorkTargetHours: number;
  budgetRespected: boolean;
  zeroUselessDistraction: boolean;
  note: string;
}

@Component({
  selector: 'app-non-negotiables',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  styles: [`
      :host {
        --neu-bg: #eef2f6;
        --neu-light: #ffffff;
        --neu-dark: #d1d9e6;
        --neu-text: #334155;
        --neu-muted: #64748b;
        --neu-accent: #d97706;
        --neu-success: #059669;
        --neu-info: #0284c7;
        --neu-danger: #e11d48;
      }

      .neu-page {
        background-color: var(--neu-bg);
        color: var(--neu-text);
      }

      .neu-card {
        background-color: var(--neu-bg);
        box-shadow: 8px 8px 16px var(--neu-dark), -8px -8px 16px var(--neu-light);
      }

      .neu-inset {
        background-color: var(--neu-bg);
        box-shadow: inset 3px 3px 7px var(--neu-dark), inset -3px -3px 7px var(--neu-light);
      }

      .neu-btn {
        background-color: var(--neu-bg);
        color: var(--neu-text);
        box-shadow: 4px 4px 8px var(--neu-dark), -4px -4px 8px var(--neu-light);
        transition: all 150ms ease;
      }

      .neu-btn:hover {
        color: var(--neu-accent);
      }

      .neu-btn:active {
        box-shadow: inset 3px 3px 6px var(--neu-dark), inset -3px -3px 6px var(--neu-light);
      }

      .neu-btn-primary {
        background-color: var(--neu-accent);
        color: #ffffff;
        box-shadow: 5px 5px 10px var(--neu-dark), -5px -5px 10px var(--neu-light);
        transition: all 150ms ease;
      }

      .neu-btn-primary:hover {
        filter: brightness(1.06);
      }

      .neu-btn-primary:active {
        box-shadow: inset 3px 3px 6px rgba(146, 64, 14, 0.45), inset -3px -3px 6px rgba(253, 230, 138, 0.55);
      }

      .neu-btn-danger {
        background-color: var(--neu-bg);
        color: var(--neu-danger);
        box-shadow: 3px 3px 6px var(--neu-dark), -3px -3px 6px var(--neu-light);
        transition: all 150ms ease;
      }

      .neu-btn-danger:active {
        box-shadow: inset 2px 2px 5px var(--neu-dark), inset -2px -2px 5px var(--neu-light);
      }

      .neu-pill-ok {
        background-color: var(--neu-bg);
        color: var(--neu-success);
        box-shadow: inset 2px 2px 5px var(--neu-dark), inset -2px -2px 5px var(--neu-light);
      }

      .neu-pill-warn {
        background-color: var(--neu-bg);
        color: var(--neu-danger);
        box-shadow: inset 2px 2px 5px var(--neu-dark), inset -2px -2px 5px var(--neu-light);
      }

      .neu-input {
        background-color: var(--neu-bg);
        color: var(--neu-text);
        box-shadow: inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light);
      }

      .neu-input:focus {
        outline: 2px solid rgba(217, 119, 6, 0.35);
        outline-offset: 1px;
      }
    `],
  template: `
    <section class="min-h-screen neu-page p-4 sm:p-6">
      <div class="max-w-4xl mx-auto space-y-6">
        <header class="flex flex-wrap items-center justify-between gap-3 rounded-2xl neu-card px-5 py-4">
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-800">Engagements non négociables</h1>
            <p class="text-xs text-slate-500">Travail profond • Respect du budget • Zéro distraction inutile</p>
          </div>
          <button
            type="button"
            (click)="openModalForToday()"
            class="rounded-xl neu-btn-primary px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Vérifier ma journée
          </button>
        </header>

        <!-- Indicateurs de régularité -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="rounded-2xl neu-card p-4">
            <p class="text-xs font-semibold text-slate-500">Journées validées (100%)</p>
            <p class="mt-1 text-2xl font-bold text-amber-600">{{ fullComplianceDays() }} / {{ logs().length }}</p>
            <p class="mt-1 text-xs text-slate-500">Taux de régularité : {{ consistencyRate() }}%</p>
          </div>
          <div class="rounded-2xl neu-card p-4">
            <p class="text-xs font-semibold text-slate-500">Série active (jours consécutifs)</p>
            <p class="mt-1 text-2xl font-bold text-emerald-600">{{ currentStreak() }} j</p>
            <p class="mt-1 text-xs text-slate-500">Tous les 3 piliers tenus</p>
          </div>
          <div class="rounded-2xl neu-card p-4">
            <p class="text-xs font-semibold text-slate-500">Travail profond cumulé</p>
            <p class="mt-1 text-2xl font-bold text-sky-600">{{ totalDeepWorkHours() }} h</p>
            <p class="mt-1 text-xs text-slate-500">Heures concentrées enregistrées</p>
          </div>
        </div>

        <!-- Historique journalier -->
        <div class="space-y-3.5">
          <h2 class="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">Historique de régularité</h2>
          @for (entry of logs(); track entry.date) {
            <div class="rounded-2xl neu-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="space-y-1.5">
                <div class="flex items-center gap-2.5">
                  <span class="font-mono text-sm font-bold text-slate-800">{{ entry.date }}</span>
                  @if (isFullCompliance(entry)) {
                    <span class="rounded-full neu-pill-ok px-2.5 py-0.5 text-xs font-semibold">
                      Respecté
                    </span>
                  } @else {
                    <span class="rounded-full neu-pill-warn px-2.5 py-0.5 text-xs font-semibold">
                      À renforcer
                    </span>
                  }
                </div>
                <div class="flex flex-wrap gap-3 text-xs font-medium text-slate-600">
                  <span>Deep Work : <strong class="text-slate-800">{{ entry.deepWorkHours }}h</strong> / {{ entry.deepWorkTargetHours }}h</span>
                  <span>Budget : <strong class="text-slate-800">{{ entry.budgetRespected ? 'OK' : 'Dépassé' }}</strong></span>
                  <span>Distractions : <strong class="text-slate-800">{{ entry.zeroUselessDistraction ? 'Zéro' : 'Présentes' }}</strong></span>
                </div>
                @if (entry.note) {
                  <p class="text-xs text-slate-500 italic">« {{ entry.note }} »</p>
                }
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  (click)="openModalForEntry(entry)"
                  class="rounded-xl neu-btn px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Modifier
                </button>
                <button
                  type="button"
                  (click)="deleteLog(entry.date)"
                  class="rounded-xl neu-btn-danger px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Supprimer
                </button>
              </div>
            </div>
          } @empty {
            <div class="rounded-2xl neu-inset p-8 text-center text-sm text-slate-500">
              Aucun bilan journalier enregistré. Cliquez sur « Vérifier ma journée ».
            </div>
          }
        </div>
      </div>

      <!-- Modale de bilan journalier -->
      @if (modalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs p-4">
          <div class="w-full max-w-lg rounded-2xl neu-card p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-800">Bilan des engagements non négociables</h3>
            <form [formGroup]="form" (ngSubmit)="saveEntry()" class="space-y-3.5">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5">Date *</label>
                  <input
                    type="date"
                    formControlName="date"
                    class="w-full rounded-xl neu-input px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5">Heures Deep Work *</label>
                  <input
                    type="number"
                    step="0.5"
                    formControlName="deepWorkHours"
                    class="w-full rounded-xl neu-input px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5">Objectif (h) *</label>
                  <input
                    type="number"
                    step="0.5"
                    formControlName="deepWorkTargetHours"
                    class="w-full rounded-xl neu-input px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div class="rounded-xl neu-inset p-3 space-y-2">
                <label class="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                  <input type="checkbox" formControlName="budgetRespected" class="h-4 w-4 rounded accent-amber-600 cursor-pointer" />
                  Budget du jour respecté
                </label>
                <label class="flex items-center gap-2.5 text-sm font-medium text-slate-700 cursor-pointer">
                  <input type="checkbox" formControlName="zeroUselessDistraction" class="h-4 w-4 rounded accent-amber-600 cursor-pointer" />
                  Zéro distraction inutile
                </label>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1.5">Observation rapide</label>
                <input
                  type="text"
                  formControlName="note"
                  placeholder="Ex: Coupure des notifications jusqu'à 12h"
                  class="w-full rounded-xl neu-input px-3 py-2 text-sm placeholder:text-slate-400"
                />
              </div>

              @if (submitted() && form.invalid) {
                <p class="text-xs font-medium text-rose-600">Vérifiez la date et saisissez des heures positives ou nulles.</p>
              }

              <div class="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="modalOpen.set(false)"
                  class="rounded-xl neu-btn px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  class="rounded-xl neu-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Valider la journée
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </section>
  `,
})
export class NonNegotiablesComponent implements OnInit {
  private readonly storage = inject(LocalStorageService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly storageKey = 'offline_non_negotiables_v1';

  readonly logs = signal<DailyCommitmentLog[]>([]);
  readonly modalOpen = signal<boolean>(false);
  readonly submitted = signal<boolean>(false);

  readonly form = this.fb.group({
    date: [this.todayIso(), [Validators.required]],
    deepWorkHours: [2, [Validators.required, Validators.min(0), Validators.max(24)]],
    deepWorkTargetHours: [2, [Validators.required, Validators.min(0.5), Validators.max(24)]],
    budgetRespected: [true],
    zeroUselessDistraction: [true],
    note: [''],
  });

  readonly fullComplianceDays = computed(() =>
    this.logs().filter((l) => this.isFullCompliance(l)).length
  );

  readonly consistencyRate = computed(() => {
    const total = this.logs().length;
    if (!total) return 0;
    return Math.round((this.fullComplianceDays() / total) * 100);
  });

  readonly totalDeepWorkHours = computed(() =>
    Number(this.logs().reduce((acc, l) => acc + Number(l.deepWorkHours || 0), 0).toFixed(1))
  );

  readonly currentStreak = computed(() => {
    const sorted = [...this.logs()].sort((a, b) => b.date.localeCompare(a.date));
    let streak = 0;
    for (const item of sorted) {
      if (this.isFullCompliance(item)) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  });

  async ngOnInit(): Promise<void> {
    const data = await this.storage.load<DailyCommitmentLog[]>(this.storageKey, []);
    this.logs.set(data.sort((a, b) => b.date.localeCompare(a.date)));
  }

  isFullCompliance(entry: DailyCommitmentLog): boolean {
    return (
      entry.deepWorkHours >= entry.deepWorkTargetHours &&
      entry.budgetRespected &&
      entry.zeroUselessDistraction
    );
  }

  openModalForToday(): void {
    this.submitted.set(false);
    const today = this.todayIso();
    const existing = this.logs().find((l) => l.date === today);
    if (existing) {
      this.openModalForEntry(existing);
    } else {
      this.form.reset({
        date: today,
        deepWorkHours: 2,
        deepWorkTargetHours: 2,
        budgetRespected: true,
        zeroUselessDistraction: true,
        note: '',
      });
      this.modalOpen.set(true);
    }
  }

  openModalForEntry(entry: DailyCommitmentLog): void {
    this.submitted.set(false);
    this.form.reset(entry);
    this.modalOpen.set(true);
  }

  async saveEntry(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    const entry: DailyCommitmentLog = {
      ...raw,
      deepWorkHours: Number(raw.deepWorkHours),
      deepWorkTargetHours: Number(raw.deepWorkTargetHours),
      note: raw.note.trim(),
    };
    const filtered = this.logs().filter((l) => l.date !== entry.date);
    const next = [entry, ...filtered].sort((a, b) => b.date.localeCompare(a.date));
    this.logs.set(next);
    await this.storage.save(this.storageKey, next);
    this.modalOpen.set(false);
  }

  async deleteLog(date: string): Promise<void> {
    const next = this.logs().filter((l) => l.date !== date);
    this.logs.set(next);
    await this.storage.save(this.storageKey, next);
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }
}

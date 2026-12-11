import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LocalStorageService } from '../services/local-storage.service';

type RevenueSkill = 'Vente' | 'Négociation' | 'Gestion' | 'Création' | 'Technique';

interface SkillPracticeEntry {
  id: string;
  date: string;
  skill: RevenueSkill;
  minutes: number;
  concreteLearning: string;
}

@Component({
  selector: 'app-income-skills-journal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  styles: [`
      :host {
        --neu-bg: #eef2f6;
        --neu-light: #ffffff;
        --neu-dark: #d1d9e6;
        --neu-text: #334155;
        --neu-muted: #64748b;
        --neu-accent: #0284c7;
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

      .neu-tile {
        background-color: var(--neu-bg);
        box-shadow: 5px 5px 10px var(--neu-dark), -5px -5px 10px var(--neu-light);
        transition: all 150ms ease;
      }

      .neu-tile:hover {
        transform: translateY(-1px);
      }

      .neu-tile-active {
        background-color: var(--neu-bg);
        box-shadow: inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light);
        outline: 1.5px solid rgba(2, 132, 199, 0.45);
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
        box-shadow: inset 3px 3px 6px rgba(3, 105, 161, 0.45), inset -3px -3px 6px rgba(125, 211, 252, 0.5);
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

      .neu-pill {
        background-color: var(--neu-bg);
        color: var(--neu-accent);
        box-shadow: inset 2px 2px 5px var(--neu-dark), inset -2px -2px 5px var(--neu-light);
      }

      .neu-input {
        background-color: var(--neu-bg);
        color: var(--neu-text);
        box-shadow: inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light);
      }

      .neu-input:focus {
        outline: 2px solid rgba(2, 132, 199, 0.35);
        outline-offset: 1px;
      }
    `],
  template: `
    <section class="min-h-screen neu-page p-4 sm:p-6">
      <div class="max-w-4xl mx-auto space-y-6">
        <header class="flex flex-wrap items-center justify-between gap-3 rounded-2xl neu-card px-5 py-4">
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-800">Journal des compétences revenus</h1>
            <p class="text-xs text-slate-500">Vente • Négociation • Gestion • Création • Technique</p>
          </div>
          <button
            type="button"
            (click)="openCreateModal()"
            class="rounded-xl neu-btn-primary px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            + Noter une pratique
          </button>
        </header>

        <!-- Répartition du temps par compétence -->
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          @for (item of skillStats(); track item.skill) {
            <button
              type="button"
              (click)="toggleSkillFilter(item.skill)"
              [class]="selectedSkill() === item.skill
                ? 'rounded-2xl neu-tile-active p-3.5 text-left cursor-pointer'
                : 'rounded-2xl neu-tile p-3.5 text-left cursor-pointer'"
            >
              <p class="text-xs font-semibold text-slate-600">{{ item.skill }}</p>
              <p class="mt-1 text-lg font-bold text-slate-800">{{ item.hours }} h</p>
              <p class="text-[11px] font-medium text-slate-500">{{ item.minutes }} min</p>
            </button>
          }
        </div>

        @if (selectedSkill()) {
          <div class="flex items-center justify-between rounded-xl neu-inset px-4 py-2.5 text-xs">
            <span class="font-medium text-slate-600">
              Filtre actif : <strong class="text-sky-700">{{ selectedSkill() }}</strong>
            </span>
            <button
              type="button"
              (click)="selectedSkill.set(null)"
              class="rounded-lg neu-btn px-2.5 py-1 font-semibold cursor-pointer"
            >
              Réinitialiser
            </button>
          </div>
        }

        <!-- Entrées du journal -->
        <div class="space-y-3.5">
          @for (entry of filteredEntries(); track entry.id) {
            <article class="rounded-2xl neu-card p-4 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                  <span class="rounded-lg neu-pill px-2.5 py-1 text-xs font-semibold">
                    {{ entry.skill }}
                  </span>
                  <span class="text-xs font-medium text-slate-500">{{ entry.date }} • {{ entry.minutes }} min</span>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="openEditModal(entry)"
                    class="rounded-lg neu-btn px-2.5 py-1 text-xs font-semibold cursor-pointer"
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    (click)="deleteEntry(entry.id)"
                    class="rounded-lg neu-btn-danger px-2.5 py-1 text-xs font-semibold cursor-pointer"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
              <p class="text-sm font-medium text-slate-700 leading-relaxed">{{ entry.concreteLearning }}</p>
            </article>
          } @empty {
            <div class="rounded-2xl neu-inset p-8 text-center text-sm text-slate-500">
              Aucune session de pratique notée pour le moment.
            </div>
          }
        </div>
      </div>

      <!-- Modale -->
      @if (modalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs p-4">
          <div class="w-full max-w-lg rounded-2xl neu-card p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-800">
              {{ editingId() ? 'Modifier la session' : 'Nouvelle session de pratique' }}
            </h3>
            <form [formGroup]="form" (ngSubmit)="saveEntry()" class="space-y-3.5">
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5">Compétence *</label>
                  <select
                    formControlName="skill"
                    class="w-full rounded-xl neu-input px-3 py-2 text-sm"
                  >
                    @for (sk of skills; track sk) {
                      <option [value]="sk">{{ sk }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5">Durée (min) *</label>
                  <input
                    type="number"
                    formControlName="minutes"
                    class="w-full rounded-xl neu-input px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-600 mb-1.5">Date *</label>
                  <input
                    type="date"
                    formControlName="date"
                    class="w-full rounded-xl neu-input px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1.5">Ce que j'ai appris de concret *</label>
                <textarea
                  rows="3"
                  formControlName="concreteLearning"
                  placeholder="Ex: Reformuler l'offre autour du gain de temps plutôt que des fonctionnalités..."
                  class="w-full rounded-xl neu-input px-3 py-2 text-sm placeholder:text-slate-400"
                ></textarea>
              </div>

              @if (submitted() && form.invalid) {
                <p class="text-xs font-medium text-rose-600">Durée ≥ 5 min et apprentissage concret (5 caractères min) requis.</p>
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
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </section>
  `,
})
export class IncomeSkillsJournalComponent implements OnInit {
  private readonly storage = inject(LocalStorageService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly storageKey = 'offline_income_skills_v1';

  readonly skills: RevenueSkill[] = ['Vente', 'Négociation', 'Gestion', 'Création', 'Technique'];
  readonly entries = signal<SkillPracticeEntry[]>([]);
  readonly selectedSkill = signal<RevenueSkill | null>(null);
  readonly modalOpen = signal<boolean>(false);
  readonly editingId = signal<string | null>(null);
  readonly submitted = signal<boolean>(false);

  readonly form = this.fb.group({
    skill: ['Vente' as RevenueSkill, [Validators.required]],
    minutes: [45, [Validators.required, Validators.min(5), Validators.max(1440)]],
    date: [new Date().toISOString().slice(0, 10), [Validators.required]],
    concreteLearning: ['', [Validators.required, Validators.minLength(5)]],
  });

  readonly skillStats = computed(() =>
    this.skills.map((skill) => {
      const minutes = this.entries()
        .filter((e) => e.skill === skill)
        .reduce((sum, e) => sum + Number(e.minutes || 0), 0);
      return {
        skill,
        minutes,
        hours: Number((minutes / 60).toFixed(1)),
      };
    })
  );

  readonly filteredEntries = computed(() => {
    const active = this.selectedSkill();
    return active ? this.entries().filter((e) => e.skill === active) : this.entries();
  });

  async ngOnInit(): Promise<void> {
    const saved = await this.storage.load<SkillPracticeEntry[]>(this.storageKey, []);
    this.entries.set(saved.sort((a, b) => b.date.localeCompare(a.date)));
  }

  toggleSkillFilter(skill: RevenueSkill): void {
    this.selectedSkill.set(this.selectedSkill() === skill ? null : skill);
  }

  openCreateModal(): void {
    this.editingId.set(null);
    this.submitted.set(false);
    this.form.reset({
      skill: 'Vente',
      minutes: 45,
      date: new Date().toISOString().slice(0, 10),
      concreteLearning: '',
    });
    this.modalOpen.set(true);
  }

  openEditModal(entry: SkillPracticeEntry): void {
    this.editingId.set(entry.id);
    this.submitted.set(false);
    this.form.reset(entry);
    this.modalOpen.set(true);
  }

  async saveEntry(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) return;
    const raw = this.form.getRawValue();
    const id = this.editingId();
    const payload: SkillPracticeEntry = {
      id: id ?? crypto.randomUUID(),
      skill: raw.skill,
      minutes: Number(raw.minutes),
      date: raw.date,
      concreteLearning: raw.concreteLearning.trim(),
    };
    const next = id
      ? this.entries().map((e) => (e.id === id ? payload : e))
      : [payload, ...this.entries()];
    const sorted = next.sort((a, b) => b.date.localeCompare(a.date));
    this.entries.set(sorted);
    await this.storage.save(this.storageKey, sorted);
    this.modalOpen.set(false);
  }

  async deleteEntry(id: string): Promise<void> {
    const next = this.entries().filter((e) => e.id !== id);
    this.entries.set(next);
    await this.storage.save(this.storageKey, next);
  }
}

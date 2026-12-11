import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LocalStorageService } from '../services/local-storage.service';

type BigGoalType =
  | 'Lancer une offre'
  | 'Constituer une réserve de sécurité'
  | 'Solder une dette'
  | 'Développer un canal de clients';

interface ActionStep {
  id: string;
  horizon: 'Semaine' | 'Jour';
  label: string;
  done: boolean;
}

interface BigGoalPlan {
  id: string;
  goalType: BigGoalType;
  customTitle: string;
  steps: ActionStep[];
}

@Component({
  selector: 'app-goal-breakdown',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  styles: [`
      :host {
        --neu-bg: #eef2f6;
        --neu-light: #ffffff;
        --neu-dark: #d1d9e6;
        --neu-text: #334155;
        --neu-muted: #64748b;
        --neu-accent: #7c3aed;
        --neu-accent-soft: #ede9fe;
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
        box-shadow: inset 4px 4px 8px var(--neu-dark), inset -4px -4px 8px var(--neu-light);
      }

      .neu-item {
        background-color: var(--neu-bg);
        box-shadow: 4px 4px 8px var(--neu-dark), -4px -4px 8px var(--neu-light);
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
        box-shadow: inset 3px 3px 6px rgba(76, 29, 149, 0.45), inset -3px -3px 6px rgba(196, 181, 253, 0.5);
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
        outline: 2px solid rgba(124, 58, 237, 0.35);
        outline-offset: 1px;
      }
    `],
  template: `
    <section class="min-h-screen neu-page p-4 sm:p-6">
      <div class="max-w-4xl mx-auto space-y-6">
        <header class="flex flex-wrap items-center justify-between gap-3 rounded-2xl neu-card px-5 py-4">
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-800">Découpage d'objectifs</h1>
            <p class="text-xs text-slate-500">Grand objectif → Actions de la semaine → Actions du jour</p>
          </div>
          <button
            type="button"
            (click)="openGoalModal()"
            class="rounded-xl neu-btn-primary px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            + Nouvel objectif
          </button>
        </header>

        <div class="space-y-5">
          @for (plan of plans(); track plan.id) {
            <div class="rounded-2xl neu-card p-5 space-y-4">
              <div class="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-300/70">
                <div>
                  <span class="inline-block rounded-full neu-pill px-3 py-1 text-xs font-semibold">
                    {{ plan.goalType }}
                  </span>
                  <h2 class="mt-2 text-lg font-bold text-slate-800">{{ plan.customTitle }}</h2>
                </div>
                <button
                  type="button"
                  (click)="deletePlan(plan.id)"
                  class="rounded-xl neu-btn-danger px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Supprimer l'objectif
                </button>
              </div>

              <!-- Actions Semaine & Jour -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                @for (horizon of ['Semaine', 'Jour']; track horizon) {
                  <div class="rounded-2xl neu-inset p-4 space-y-3">
                    <div class="flex items-center justify-between gap-2">
                      <h3 class="text-xs font-bold uppercase tracking-wider text-violet-700">
                        Actions de la {{ horizon === 'Semaine' ? 'semaine' : 'journée' }}
                      </h3>
                      <button
                        type="button"
                        (click)="openStepModal(plan.id, horizon === 'Semaine' ? 'Semaine' : 'Jour')"
                        class="rounded-lg neu-btn px-2.5 py-1 text-xs font-semibold cursor-pointer"
                      >
                        + Action
                      </button>
                    </div>

                    <ul class="space-y-2.5">
                      @for (step of stepsByHorizon(plan, horizon === 'Semaine' ? 'Semaine' : 'Jour'); track step.id) {
                        <li class="flex items-center justify-between gap-2 rounded-xl neu-item px-3 py-2.5">
                          <label class="flex items-center gap-2.5 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              [checked]="step.done"
                              (change)="toggleStep(plan.id, step.id)"
                              class="h-4 w-4 rounded accent-violet-600 cursor-pointer"
                            />
                            <span [class]="step.done ? 'line-through text-slate-400 text-xs' : 'text-slate-700 font-medium text-xs'">
                              {{ step.label }}
                            </span>
                          </label>
                          <button
                            type="button"
                            (click)="deleteStep(plan.id, step.id)"
                            class="rounded-lg neu-btn-danger px-2 py-1 text-xs font-bold cursor-pointer"
                          >
                            ✕
                          </button>
                        </li>
                      } @empty {
                        <p class="text-xs text-slate-500 py-2">Aucune action définie sur cet horizon.</p>
                      }
                    </ul>
                  </div>
                }
              </div>
            </div>
          } @empty {
            <div class="rounded-2xl neu-inset p-8 text-center text-sm text-slate-500">
              Créez un grand objectif pour le découper en étapes concrètes.
            </div>
          }
        </div>
      </div>

      <!-- Modale Objectif -->
      @if (goalModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs p-4">
          <div class="w-full max-w-md rounded-2xl neu-card p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-800">Nouvel objectif</h3>
            <form [formGroup]="goalForm" (ngSubmit)="createPlan()" class="space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1.5">Catégorie d'objectif *</label>
                <select
                  formControlName="goalType"
                  class="w-full rounded-xl neu-input px-3 py-2.5 text-sm"
                >
                  @for (type of goalTypes; track type) {
                    <option [value]="type">{{ type }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1.5">Titre précis de l'objectif *</label>
                <input
                  type="text"
                  formControlName="customTitle"
                  placeholder="Ex: Épargner 3 mois de charges ou signer 5 clients"
                  class="w-full rounded-xl neu-input px-3 py-2.5 text-sm placeholder:text-slate-400"
                />
                @if (goalSubmitted() && goalForm.invalid) {
                  <p class="mt-1.5 text-xs font-medium text-rose-600">Titre requis (3 caractères minimum).</p>
                }
              </div>
              <div class="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="goalModalOpen.set(false)"
                  class="rounded-xl neu-btn px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  class="rounded-xl neu-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modale Action Semaine / Jour -->
      @if (stepModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 backdrop-blur-xs p-4">
          <div class="w-full max-w-md rounded-2xl neu-card p-5 space-y-4">
            <h3 class="text-base font-bold text-slate-800">
              Nouvelle action ({{ activeHorizon() === 'Semaine' ? 'Semaine' : 'Journée' }})
            </h3>
            <form [formGroup]="stepForm" (ngSubmit)="addStep()" class="space-y-3.5">
              <div>
                <label class="block text-xs font-semibold text-slate-600 mb-1.5">Action concrète *</label>
                <input
                  type="text"
                  formControlName="label"
                  placeholder="Ex: Envoyer 10 messages directs ciblés"
                  class="w-full rounded-xl neu-input px-3 py-2.5 text-sm placeholder:text-slate-400"
                />
                @if (stepSubmitted() && stepForm.invalid) {
                  <p class="mt-1.5 text-xs font-medium text-rose-600">Action requise (2 caractères minimum).</p>
                }
              </div>
              <div class="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="stepModalOpen.set(false)"
                  class="rounded-xl neu-btn px-3.5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  class="rounded-xl neu-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Ajouter l'action
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </section>
  `,
})
export class GoalBreakdownComponent implements OnInit {
  private readonly storage = inject(LocalStorageService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly storageKey = 'offline_goal_breakdown_v1';

  readonly goalTypes: BigGoalType[] = [
    'Lancer une offre',
    'Constituer une réserve de sécurité',
    'Solder une dette',
    'Développer un canal de clients',
  ];

  readonly plans = signal<BigGoalPlan[]>([]);
  readonly goalModalOpen = signal<boolean>(false);
  readonly stepModalOpen = signal<boolean>(false);
  readonly goalSubmitted = signal<boolean>(false);
  readonly stepSubmitted = signal<boolean>(false);
  readonly activePlanId = signal<string | null>(null);
  readonly activeHorizon = signal<'Semaine' | 'Jour'>('Semaine');

  readonly goalForm = this.fb.group({
    goalType: ['Lancer une offre' as BigGoalType, [Validators.required]],
    customTitle: ['', [Validators.required, Validators.minLength(3)]],
  });

  readonly stepForm = this.fb.group({
    label: ['', [Validators.required, Validators.minLength(2)]],
  });

  async ngOnInit(): Promise<void> {
    const saved = await this.storage.load<BigGoalPlan[]>(this.storageKey, []);
    this.plans.set(saved);
  }

  stepsByHorizon(plan: BigGoalPlan, horizon: 'Semaine' | 'Jour'): ActionStep[] {
    return plan.steps.filter((s) => s.horizon === horizon);
  }

  openGoalModal(): void {
    this.goalSubmitted.set(false);
    this.goalForm.reset({ goalType: 'Lancer une offre', customTitle: '' });
    this.goalModalOpen.set(true);
  }

  async createPlan(): Promise<void> {
    this.goalSubmitted.set(true);
    if (this.goalForm.invalid) return;
    const { goalType, customTitle } = this.goalForm.getRawValue();
    const next: BigGoalPlan[] = [
      {
        id: crypto.randomUUID(),
        goalType,
        customTitle: customTitle.trim(),
        steps: [],
      },
      ...this.plans(),
    ];
    await this.persist(next);
    this.goalModalOpen.set(false);
  }

  openStepModal(planId: string, horizon: 'Semaine' | 'Jour'): void {
    this.activePlanId.set(planId);
    this.activeHorizon.set(horizon);
    this.stepSubmitted.set(false);
    this.stepForm.reset({ label: '' });
    this.stepModalOpen.set(true);
  }

  async addStep(): Promise<void> {
    this.stepSubmitted.set(true);
    if (this.stepForm.invalid) return;
    const planId = this.activePlanId();
    if (!planId) return;
    const { label } = this.stepForm.getRawValue();
    const newStep: ActionStep = {
      id: crypto.randomUUID(),
      horizon: this.activeHorizon(),
      label: label.trim(),
      done: false,
    };
    const next = this.plans().map((p) =>
      p.id === planId ? { ...p, steps: [...p.steps, newStep] } : p
    );
    await this.persist(next);
    this.stepModalOpen.set(false);
  }

  async toggleStep(planId: string, stepId: string): Promise<void> {
    const next = this.plans().map((p) =>
      p.id === planId
        ? { ...p, steps: p.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) }
        : p
    );
    await this.persist(next);
  }

  async deleteStep(planId: string, stepId: string): Promise<void> {
    const next = this.plans().map((p) =>
      p.id === planId ? { ...p, steps: p.steps.filter((s) => s.id !== stepId) } : p
    );
    await this.persist(next);
  }

  async deletePlan(planId: string): Promise<void> {
    const next = this.plans().filter((p) => p.id !== planId);
    await this.persist(next);
  }

  private async persist(next: BigGoalPlan[]): Promise<void> {
    this.plans.set(next);
    await this.storage.save(this.storageKey, next);
  }
}

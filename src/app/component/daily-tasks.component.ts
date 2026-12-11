import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { LocalStorageService } from '../services/local-storage.service';

interface DailyTask {
  id: string;
  title: string;
  section: string;
  done: boolean;
}

@Component({
  selector: 'app-daily-tasks',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="min-h-screen bg-[#e6eaf0] text-[#2d3748] p-4 sm:p-8 antialiased">
      <div class="max-w-3xl mx-auto space-y-6">
        <!-- En-tête neumorphique -->
        <header class="rounded-3xl bg-[#e6eaf0] p-5 shadow-[8px_8px_18px_#c5cbd3,-8px_-8px_18px_#ffffff] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-[#1e293b]">Tâches du jour</h1>
            <p class="text-xs font-medium text-[#64748b] mt-0.5">
              Hors ligne • {{ completedCount() }} / {{ tasks().length }} terminées
            </p>
          </div>
          <button
            type="button"
            (click)="openSectionModal()"
            class="rounded-2xl bg-[#e6eaf0] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#0284c7] shadow-[5px_5px_12px_#c5cbd3,-5px_-5px_12px_#ffffff] hover:text-[#0369a1] active:shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] transition cursor-pointer"
          >
            + Nouvelle rubrique
          </button>
        </header>

        <!-- Ajout éclair (champs creusés) -->
        <form
          [formGroup]="quickForm"
          (ngSubmit)="addQuickTask()"
          class="rounded-3xl bg-[#e6eaf0] p-4 shadow-[7px_7px_15px_#c5cbd3,-7px_-7px_15px_#ffffff] flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            formControlName="title"
            placeholder="Ajouter une action en un instant..."
            class="flex-1 rounded-2xl bg-[#e6eaf0] px-4 py-2.5 text-sm text-[#1e293b] placeholder-[#7c8798] shadow-[inset_4px_4px_9px_#c5cbd3,inset_-4px_-4px_9px_#ffffff] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/40 transition"
          />
          <input
            type="text"
            formControlName="section"
            list="rubriques-list"
            placeholder="Rubrique"
            class="sm:w-48 rounded-2xl bg-[#e6eaf0] px-4 py-2.5 text-sm text-[#1e293b] placeholder-[#7c8798] shadow-[inset_4px_4px_9px_#c5cbd3,inset_-4px_-4px_9px_#ffffff] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/40 transition"
          />
          <datalist id="rubriques-list">
            @for (sec of sections(); track sec) {
              <option [value]="sec"></option>
            }
          </datalist>
          <button
            type="submit"
            class="rounded-2xl bg-[#e6eaf0] px-5 py-2.5 text-sm font-semibold text-[#1e293b] shadow-[5px_5px_11px_#c5cbd3,-5px_-5px_11px_#ffffff] hover:text-[#0284c7] active:shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] transition cursor-pointer shrink-0"
          >
            Ajouter
          </button>
        </form>
        @if (quickSubmitted() && quickForm.invalid) {
          <p class="text-xs font-medium text-[#dc2626] px-2">
            Le titre de la tâche est requis (2 caractères minimum).
          </p>
        }

        <!-- Filtre par rubrique -->
        <div class="flex flex-wrap gap-2.5">
          <button
            type="button"
            (click)="selectedSection.set('ALL')"
            [class]="selectedSection() === 'ALL'
              ? 'rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-semibold text-[#0284c7] shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] transition cursor-pointer'
              : 'rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-medium text-[#475569] shadow-[5px_5px_10px_#c5cbd3,-5px_-5px_10px_#ffffff] hover:text-[#1e293b] active:shadow-[inset_3px_3px_7px_#c5cbd3,inset_-3px_-3px_7px_#ffffff] transition cursor-pointer'"
          >
            Toutes ({{ tasks().length }})
          </button>
          @for (sec of sections(); track sec) {
            <button
              type="button"
              (click)="selectSection(sec)"
              [class]="isSectionSelected(sec)
                ? 'rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-semibold text-[#0284c7] shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] transition cursor-pointer'
                : 'rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-medium text-[#475569] shadow-[5px_5px_10px_#c5cbd3,-5px_-5px_10px_#ffffff] hover:text-[#1e293b] active:shadow-[inset_3px_3px_7px_#c5cbd3,inset_-3px_-3px_7px_#ffffff] transition cursor-pointer'"
            >
              {{ sec }} ({{ countBySection(sec) }})
            </button>
          }
        </div>

        <!-- Groupement par rubrique -->
        <div class="space-y-5">
          @for (group of groupedTasks(); track group.section) {
            <div class="rounded-3xl bg-[#e6eaf0] p-5 shadow-[8px_8px_18px_#c5cbd3,-8px_-8px_18px_#ffffff] space-y-3">
              <div class="flex items-center justify-between pb-2 border-b border-[#cbd5e1]/60">
                <h2 class="text-xs font-bold uppercase tracking-wider text-[#0284c7]">
                  {{ group.section }}
                </h2>
                <span class="rounded-xl bg-[#e6eaf0] px-2.5 py-1 text-xs font-semibold text-[#64748b] shadow-[inset_2px_2px_5px_#c5cbd3,inset_-2px_-2px_5px_#ffffff]">
                  {{ group.items.length }}
                </span>
              </div>

              <ul class="space-y-2.5">
                @for (task of group.items; track task.id) {
                  <li class="rounded-2xl bg-[#e6eaf0] px-3.5 py-2.5 shadow-[4px_4px_9px_#c5cbd3,-4px_-4px_9px_#ffffff] flex items-center justify-between gap-3">
                    <label class="flex items-center gap-3 flex-1 cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        [checked]="task.done"
                        (change)="toggleDone(task.id)"
                        class="h-4 w-4 rounded-md border-[#94a3b8] text-[#0284c7] focus:ring-[#0284c7]/30 cursor-pointer shrink-0"
                      />
                      <span
                        [class]="task.done
                          ? 'line-through text-[#94a3b8] text-sm truncate'
                          : 'text-[#1e293b] font-medium text-sm truncate'"
                      >
                        {{ task.title }}
                      </span>
                    </label>
                    <div class="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        (click)="openEditModal(task)"
                        class="rounded-xl bg-[#e6eaf0] px-3 py-1.5 text-xs font-medium text-[#475569] shadow-[3px_3px_7px_#c5cbd3,-3px_-3px_7px_#ffffff] hover:text-[#0284c7] active:shadow-[inset_2px_2px_5px_#c5cbd3,inset_-2px_-2px_5px_#ffffff] transition cursor-pointer"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        (click)="deleteTask(task.id)"
                        class="rounded-xl bg-[#e6eaf0] px-3 py-1.5 text-xs font-medium text-[#dc2626] shadow-[3px_3px_7px_#c5cbd3,-3px_-3px_7px_#ffffff] hover:text-[#b91c1c] active:shadow-[inset_2px_2px_5px_#c5cbd3,inset_-2px_-2px_5px_#ffffff] transition cursor-pointer"
                      >
                        Supprimer
                      </button>
                    </div>
                  </li>
                } @empty {
                  <li class="rounded-2xl bg-[#e6eaf0] px-4 py-3 text-xs text-[#64748b] shadow-[inset_3px_3px_6px_#c5cbd3,inset_-3px_-3px_6px_#ffffff]">
                    Aucune tâche dans cette rubrique pour l'instant.
                  </li>
                }
              </ul>
            </div>
          } @empty {
            <div class="rounded-3xl bg-[#e6eaf0] p-10 text-center text-sm text-[#64748b] shadow-[inset_5px_5px_12px_#c5cbd3,inset_-5px_-5px_12px_#ffffff]">
              Aucune tâche ou rubrique enregistrée. Ajoutez une action ou créez une rubrique.
            </div>
          }
        </div>
      </div>

      <!-- Modale Nouvelle rubrique -->
      @if (sectionModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-[#cbd5e1]/60 backdrop-blur-xs p-4">
          <div class="w-full max-w-md rounded-3xl bg-[#e6eaf0] p-6 space-y-4 shadow-[12px_12px_24px_#b8bec7,-12px_-12px_24px_#ffffff]">
            <h3 class="text-lg font-bold text-[#1e293b]">Nouvelle rubrique</h3>
            <form [formGroup]="sectionForm" (ngSubmit)="createSection()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-[#475569] mb-1.5">Nom de la rubrique *</label>
                <input
                  type="text"
                  formControlName="sectionName"
                  placeholder="Ex: Prospection, Finance, Perso"
                  class="w-full rounded-2xl bg-[#e6eaf0] px-3.5 py-2.5 text-sm text-[#1e293b] placeholder-[#7c8798] shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/40"
                />
                @if (sectionSubmitted() && sectionForm.controls.sectionName.invalid) {
                  <p class="mt-1 text-xs font-medium text-[#dc2626]">
                    Le nom de la rubrique est requis (2 caractères minimum).
                  </p>
                }
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#475569] mb-1.5">Première tâche (optionnel)</label>
                <input
                  type="text"
                  formControlName="firstTaskTitle"
                  placeholder="Ex: Appeler 3 prospects"
                  class="w-full rounded-2xl bg-[#e6eaf0] px-3.5 py-2.5 text-sm text-[#1e293b] placeholder-[#7c8798] shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/40"
                />
              </div>
              <div class="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="sectionModalOpen.set(false)"
                  class="rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-semibold text-[#475569] shadow-[4px_4px_9px_#c5cbd3,-4px_-4px_9px_#ffffff] active:shadow-[inset_3px_3px_6px_#c5cbd3,inset_-3px_-3px_6px_#ffffff] transition cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  class="rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-semibold text-[#0284c7] shadow-[4px_4px_9px_#c5cbd3,-4px_-4px_9px_#ffffff] active:shadow-[inset_3px_3px_6px_#c5cbd3,inset_-3px_-3px_6px_#ffffff] transition cursor-pointer"
                >
                  Créer la rubrique
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Modale Édition de tâche -->
      @if (editModalOpen()) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-[#cbd5e1]/60 backdrop-blur-xs p-4">
          <div class="w-full max-w-md rounded-3xl bg-[#e6eaf0] p-6 space-y-4 shadow-[12px_12px_24px_#b8bec7,-12px_-12px_24px_#ffffff]">
            <h3 class="text-lg font-bold text-[#1e293b]">Corriger la tâche</h3>
            <form [formGroup]="editForm" (ngSubmit)="saveEditedTask()" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-[#475569] mb-1.5">Action à faire *</label>
                <input
                  type="text"
                  formControlName="title"
                  class="w-full rounded-2xl bg-[#e6eaf0] px-3.5 py-2.5 text-sm text-[#1e293b] shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/40"
                />
                @if (editSubmitted() && editForm.controls.title.invalid) {
                  <p class="mt-1 text-xs font-medium text-[#dc2626]">Minimum 2 caractères requis.</p>
                }
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#475569] mb-1.5">Rubrique *</label>
                <input
                  type="text"
                  formControlName="section"
                  list="rubriques-list"
                  class="w-full rounded-2xl bg-[#e6eaf0] px-3.5 py-2.5 text-sm text-[#1e293b] shadow-[inset_4px_4px_8px_#c5cbd3,inset_-4px_-4px_8px_#ffffff] focus:outline-none focus:ring-2 focus:ring-[#0284c7]/40"
                />
                @if (editSubmitted() && editForm.controls.section.invalid) {
                  <p class="mt-1 text-xs font-medium text-[#dc2626]">La rubrique est obligatoire.</p>
                }
              </div>
              <div class="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  (click)="closeEditModal()"
                  class="rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-semibold text-[#475569] shadow-[4px_4px_9px_#c5cbd3,-4px_-4px_9px_#ffffff] active:shadow-[inset_3px_3px_6px_#c5cbd3,inset_-3px_-3px_6px_#ffffff] transition cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  class="rounded-2xl bg-[#e6eaf0] px-4 py-2 text-xs font-semibold text-[#0284c7] shadow-[4px_4px_9px_#c5cbd3,-4px_-4px_9px_#ffffff] active:shadow-[inset_3px_3px_6px_#c5cbd3,inset_-3px_-3px_6px_#ffffff] transition cursor-pointer"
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
export class DailyTasksComponent implements OnInit {
  private readonly storage = inject(LocalStorageService);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly tasksKey = 'offline_daily_tasks_v1';
  private readonly sectionsKey = 'offline_daily_task_sections_v1';

  readonly tasks = signal<DailyTask[]>([]);
  readonly customSections = signal<string[]>([]);
  readonly selectedSection = signal<string>('ALL');

  readonly sectionModalOpen = signal<boolean>(false);
  readonly editModalOpen = signal<boolean>(false);
  readonly editingId = signal<string | null>(null);

  readonly quickSubmitted = signal<boolean>(false);
  readonly sectionSubmitted = signal<boolean>(false);
  readonly editSubmitted = signal<boolean>(false);

  readonly quickForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    section: ['Général', [Validators.required, Validators.minLength(1)]],
  });

  readonly sectionForm = this.fb.group({
    sectionName: ['', [Validators.required, Validators.minLength(2)]],
    firstTaskTitle: [''],
  });

  readonly editForm = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(2)]],
    section: ['', [Validators.required, Validators.minLength(1)]],
  });

  readonly sections = computed(() => {
    const ordered: string[] = [];
    const seen = new Set<string>();

    const addIfNew = (raw: string) => {
      const clean = this.normalizeSection(raw);
      const key = clean.toLocaleLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        ordered.push(clean);
      }
    };

    for (const s of this.customSections()) addIfNew(s);
    for (const t of this.tasks()) addIfNew(t.section);

    return ordered;
  });

  readonly completedCount = computed(() => this.tasks().filter((t) => t.done).length);

  readonly groupedTasks = computed(() => {
    const activeFilter = this.selectedSection();
    const targetSections =
      activeFilter === 'ALL'
        ? this.sections()
        : this.sections().filter(
          (s) => s.toLocaleLowerCase() === this.normalizeSection(activeFilter).toLocaleLowerCase()
        );

    return targetSections.map((section) => ({
      section,
      items: this.tasks().filter(
        (t) => this.normalizeSection(t.section).toLocaleLowerCase() === section.toLocaleLowerCase()
      ),
    }));
  });

  async ngOnInit(): Promise<void> {
    const [savedTasks, savedSections] = await Promise.all([
      this.storage.load<DailyTask[]>(this.tasksKey, []),
      this.storage.load<string[]>(this.sectionsKey, []),
    ]);
    this.tasks.set(savedTasks);
    this.customSections.set(savedSections);
  }

  isSectionSelected(section: string): boolean {
    return (
      this.selectedSection() !== 'ALL' &&
      this.normalizeSection(this.selectedSection()).toLocaleLowerCase() === section.toLocaleLowerCase()
    );
  }

  selectSection(section: string): void {
    this.selectedSection.set(this.normalizeSection(section));
  }

  countBySection(section: string): number {
    return this.tasks().filter(
      (t) => this.normalizeSection(t.section).toLocaleLowerCase() === section.toLocaleLowerCase()
    ).length;
  }

  async addQuickTask(): Promise<void> {
    this.quickSubmitted.set(true);
    if (this.quickForm.invalid) return;

    const { title, section } = this.quickForm.getRawValue();
    const cleanSection = this.normalizeSection(section);

    await this.ensureSectionSaved(cleanSection);

    const next: DailyTask[] = [
      {
        id: crypto.randomUUID(),
        title: title.trim(),
        section: cleanSection,
        done: false,
      },
      ...this.tasks(),
    ];

    await this.persistTasks(next);
    this.quickForm.patchValue({ title: '', section: cleanSection });
    this.quickSubmitted.set(false);
  }

  openSectionModal(): void {
    this.sectionSubmitted.set(false);
    this.sectionForm.reset({ sectionName: '', firstTaskTitle: '' });
    this.sectionModalOpen.set(true);
  }

  async createSection(): Promise<void> {
    this.sectionSubmitted.set(true);
    if (this.sectionForm.invalid) return;

    const { sectionName, firstTaskTitle } = this.sectionForm.getRawValue();
    const cleanSection = this.normalizeSection(sectionName);
    const cleanFirstTask = firstTaskTitle.trim();

    await this.ensureSectionSaved(cleanSection);

    if (cleanFirstTask.length >= 2) {
      const nextTasks: DailyTask[] = [
        {
          id: crypto.randomUUID(),
          title: cleanFirstTask,
          section: cleanSection,
          done: false,
        },
        ...this.tasks(),
      ];
      await this.persistTasks(nextTasks);
    }

    this.selectedSection.set(cleanSection);
    this.quickForm.patchValue({ section: cleanSection });
    this.sectionModalOpen.set(false);
  }

  openEditModal(task: DailyTask): void {
    this.editingId.set(task.id);
    this.editSubmitted.set(false);
    this.editForm.reset({
      title: task.title,
      section: this.normalizeSection(task.section),
    });
    this.editModalOpen.set(true);
  }

  closeEditModal(): void {
    this.editModalOpen.set(false);
    this.editingId.set(null);
  }

  async saveEditedTask(): Promise<void> {
    this.editSubmitted.set(true);
    if (this.editForm.invalid) return;

    const id = this.editingId();
    if (!id) return;

    const { title, section } = this.editForm.getRawValue();
    const cleanSection = this.normalizeSection(section);

    await this.ensureSectionSaved(cleanSection);

    const next = this.tasks().map((t) =>
      t.id === id ? { ...t, title: title.trim(), section: cleanSection } : t
    );

    await this.persistTasks(next);
    this.closeEditModal();
  }

  async toggleDone(id: string): Promise<void> {
    const next = this.tasks().map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    await this.persistTasks(next);
  }

  async deleteTask(id: string): Promise<void> {
    const next = this.tasks().filter((t) => t.id !== id);
    await this.persistTasks(next);
  }

  private normalizeSection(raw: string): string {
    const trimmed = raw.trim().replace(/\s+/g, ' ');
    return trimmed || 'Général';
  }

  private async ensureSectionSaved(section: string): Promise<void> {
    const exists = this.customSections().some(
      (s) => s.toLocaleLowerCase() === section.toLocaleLowerCase()
    );
    if (!exists) {
      const nextSections = [...this.customSections(), section];
      this.customSections.set(nextSections);
      await this.storage.save(this.sectionsKey, nextSections);
    }
  }

  private async persistTasks(next: DailyTask[]): Promise<void> {
    this.tasks.set(next);
    await this.storage.save(this.tasksKey, next);
  }
}

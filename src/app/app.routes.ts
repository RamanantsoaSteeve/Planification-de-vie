import { Routes } from '@angular/router';
import { AppShellComponent } from './component/app-shell.component';

export const routes: Routes = [
    {
        path: '',
        component: AppShellComponent,
        children: [
            {
                path: '',
                redirectTo: 'app/taches-du-jour',
                pathMatch: 'full',
            },
            {
                path: 'app/taches-du-jour',
                loadComponent: () =>
                    import('./component/daily-tasks.component').then((m) => m.DailyTasksComponent),
            },
            {
                path: 'app/engagements',
                loadComponent: () =>
                    import('./component/non-negotiables.component').then((m) => m.NonNegotiablesComponent),
            },
            {
                path: 'app/competences-revenus',
                loadComponent: () =>
                    import('./component/income-skills-journal.component').then(
                        (m) => m.IncomeSkillsJournalComponent
                    ),
            },
            {
                path: 'app/objectifs',
                loadComponent: () =>
                    import('./component/goal-breakdown.component').then((m) => m.GoalBreakdownComponent),
            },
        ],
    },
    {
        path: '**',
        redirectTo: '',
    },
];

change seulement le service client de mon angular en RxDB pour que l'utilisateur peux utiliser le pas meme hors ligne le cose pas mon composante et tu n'a pas le droit de le modifier fait tout pour que seulement dans le service que tu change mais le app marce tres bien comme meme  touts les donne que tu besoin tu dois seulement changer le serviceClient export interface EspaceModel {
  id: string;
  nameSpace: String;
  description?: String;
}

export interface TaskType {
  id: string;
  nametask: string;
  spaceAdmin: string;
  date: string;
  description: string;
  status: "urgent" | "in_progress" | "todo" | "done";
  priorite: "medium" | "high" | "low";
} le type le service a changer import { HttpClient } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { EspaceModel, TaskType } from '../model/model/model-module';
import { map, Observable, take } from 'rxjs';

@Service()
export class ServiceClient {
    readonly http = inject(HttpClient);
    private readonly url = "http://localhost:3000";

    ChoseMode() {
        // 2. Appliquer ou retirer la classe 'dark' sur la balise <html>
        if (localStorage.getItem('isDark') === "true") {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }

    createNewSpaceService(nameSpace: String, description?: String) {
        return this.http.post(`${this.url}/space`, { nameSpace, description });
    }

    createNewTaskService(
        nametask: String,
        spaceAdmin: string,
        date: number,
        description: string,
        status: TaskType['status'],
        priorite: TaskType['priorite']) {
        return this.http.post(`${this.url}/tasks`, { nametask, spaceAdmin, date, description, status, priorite });
    }

    getTask(): Observable<TaskType[]> {
        return this.http.get<TaskType[]>(`${this.url}/tasks`);
    };

    getSpace(): Observable<EspaceModel[]> {
        return this.http.get<EspaceModel[]>(`${this.url}/space`);
    };

    remove(table: string, id: string) {
        return this.http.delete(`${this.url}/${table}/${id}`);
    }

    editTaskStatus(id: string, status: string) {
        return this.http.patch(`${this.url}/tasks/${id}`, { status });
    }

    editTaskName(id: string, nametask: string) {
        return this.http.patch(`${this.url}/tasks/${id}`, { nametask });
    }
}
 mon app app shell import { Component, effect, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NetworkStatus } from "../network-status/network-status";
import { ProjectModal } from "../project-modal/project-modal";
import { TaskModal } from '../task-modal/task-modal';
import { ThemeService } from '../../core/theme/theme';
import { ServiceClient } from '../../core/service/service';
import { EspaceModel, TaskType } from '../../core/model/model/model-module';

@Component({
  selector: 'app-app-shell',
  imports: [NetworkStatus, ProjectModal, TaskModal, FormsModule],
  templateUrl: './app-shell.html',
  styles: ``,
})
export class AppShell implements OnInit {
  public readonly theme = inject(ThemeService);
  public readonly serviceClient = inject(ServiceClient);

  public readonly NewEspace = signal(false);
  public readonly NewTask = signal(false);
  public status = signal<TaskType["status"]>("urgent");
  public Spaces = signal<EspaceModel[]>([]);
  public Tasks = signal<TaskType[]>([]);
  public spaceLastChosen = signal("");

  public readonly Espace = input<EspaceModel[]>();

  classTailwindcss = {
    high: " bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20",
    medium: "text-orange-600 dark:text-orange-400 border border-orange-500/20",
    low: "text-green-600 dark:text-green-400 border border-green-500/20",
  };

  constructor() {
    effect(() => {
      this.serviceClient.getTask().subscribe((res) => {
        this.Tasks.set(res);
        this.Tasks.set(this.Tasks().filter(task => task.spaceAdmin === this.spaceLastChosen()));
      });
    });
  }

  ngOnInit(): void {
    this.spaceLastChosen.set(localStorage.getItem('id')!);
    this.serviceClient.ChoseMode();
    this.serviceClient.getSpace().subscribe((res) => {
      this.Spaces.set(res);
    });
  }

  NewEspaceClick(event: boolean) {
    this.NewEspace.set(event);
  }

  NewTaskClick(event: boolean) {
    this.NewTask.set(event);
  }

  deleteEspace(id: string) {
    this.Spaces.set(this.Spaces().filter(i => i.id != id));
    this.serviceClient.remove("space", id).subscribe();
  }

  filterStatus(statusClick: TaskType["status"]) {
    this.status.set(statusClick);
  }

  changeStatus(id: string, nametask: string, event: Event) {
    const newProperty = event.target as HTMLSelectElement;
    this.Tasks().map(current => {
      current.nametask === nametask ? { ...current, status: newProperty } : current;
    });
    this.serviceClient.editTaskStatus(id, newProperty.value).subscribe();
  }

  deleteTask(id: string) {
    this.Tasks.set(this.Tasks().filter(i => i.id != id));
    this.serviceClient.remove("tasks", id).subscribe();
  }

  changeSpace(id: string) {
    localStorage.setItem('id', id);
  }

  editTask() {

  }
}
le theme ts import { inject, Service, signal } from '@angular/core';
import { ServiceClient } from '../service/service';

@Service()
export class ThemeService {
    private serviceClient = inject(ServiceClient);
    // Un "signal" pour savoir si le mode dark est actif ou non (false par défaut)
    isDarkMode = signal<boolean>(false);
    public readonly NewEspace = signal(false);


    toggleTheme() {
        // 1. Inverser la valeur (si false devient true, et inversement)
        this.isDarkMode.update(currentState => !currentState);
        localStorage.setItem('isDark', String(this.isDarkMode()));
        this.serviceClient.ChoseMode();
    }
} le projet model ts import { Component, inject, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ServiceClient } from '../../core/service/service';

@Component({
  selector: 'app-project-modal',
  imports: [ReactiveFormsModule],
  templateUrl: './project-modal.html',
  styles: ``,
})
export class ProjectModal {
  readonly service = inject(ServiceClient);
  readonly closePopup = output<boolean>();

  isClosepopup() {
    this.closePopup.emit(false);
  }

  form = new FormGroup({
    namespace: new FormControl('', { nonNullable: true }),
    projectcolor: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
  });

  submit() {
    this.closePopup.emit(false);
    const rawForm = this.form.getRawValue();
    this.service.createNewSpaceService(rawForm.namespace, rawForm.description).subscribe();

  }
}
le task modal ts import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ServiceClient } from '../../core/service/service';
import { EspaceModel, TaskType } from '../../core/model/model/model-module';

@Component({
  selector: 'app-task-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './task-modal.html',
  styles: ``,
})
export class TaskModal implements OnInit {
  private service = inject(ServiceClient);

  readonly space = input.required<EspaceModel[]>();
  closePopup = output<boolean>();

  ngOnInit(): void {
    console.log(this.space());
  }

  form = new FormGroup({
    nametask: new FormControl('', { nonNullable: true }),
    spaceAdmin: new FormControl('', { nonNullable: true }),
    status: new FormControl<TaskType['status']>('todo', { nonNullable: true }),
    priorite: new FormControl<TaskType['priorite']>('medium', { nonNullable: true }),
    date: new FormControl(Date.now(), { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
  });

  onSubmit() {
    const rawvalue = this.form.getRawValue();
    this.service.createNewTaskService(rawvalue.nametask, rawvalue.spaceAdmin, rawvalue.date, rawvalue.description, rawvalue.status, rawvalue.priorite).subscribe();
  }

  isClosePopup() {
    this.closePopup.emit(false);
  }

}






































import { Injectable } from '@angular/core';
import { createRxDatabase, addRxPlugin } from 'rxdb';
import { getRxStorageDexie } from 'rxdb/plugins/storage-dexie';
import { wrappedValidateAjvStorage } from 'rxdb/plugins/validate-ajv';
import { RxDB领导Plugin } from 'rxdb/plugins/leader-election';
import { from, Observable, map, switchMap, of } from 'rxjs';
import { EspaceModel, TaskType } from '../model/model/model-module';

// Schéma RxDB pour la collection 'space'
const spaceSchema = {
    title: 'space schema',
    version: 0,
    primaryKey: 'id',
    type: 'object',
    properties: {
        id: { type: 'string', maxLength: 100 },
        nameSpace: { type: 'string' },
        description: { type: 'string' }
    },
    required: ['id', 'nameSpace']
};

// Schéma RxDB pour la collection 'tasks'
const taskSchema = {
    title: 'task schema',
    version: 0,
    primaryKey: 'id',
    type: 'object',
    properties: {
        id: { type: 'string', maxLength: 100 },
        nametask: { type: 'string' },
        spaceAdmin: { type: 'string' },
        date: { type: ['number', 'string'] },
        description: { type: 'string' },
        status: { type: 'string', enum: ['urgent', 'in_progress', 'todo', 'done'] },
        priorite: { type: 'string', enum: ['medium', 'high', 'low'] }
    },
    required: ['id', 'nametask', 'spaceAdmin', 'status', 'priorite']
};

@Injectable({
    providedIn: 'root'
})
export class ServiceClient {
    private dbPromise: Promise<any>;

    constructor() {
        this.dbPromise = this.initDB();
    }

    private async initDB() {
        const db = await createRxDatabase({
            name: 'offlineappdb',
            storage: getRxStorageDexie(),
            multiInstance: true,
            ignoreDuplicate: true
        });

        await db.addCollections({
            space: { schema: spaceSchema },
            tasks: { schema: taskSchema }
        });

        return db;
    }

    ChoseMode() {
        if (localStorage.getItem('isDark') === "true") {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }

    createNewSpaceService(nameSpace: String, description?: String): Observable<any> {
        const id = 'space_' + Date.now() + Math.random().toString(36).substring(2, 9);
        return from(this.dbPromise).pipe(
            switchMap(db => db.space.insert({ id, nameSpace, description }))
        );
    }

    createNewTaskService(
        nametask: String,
        spaceAdmin: string,
        date: number,
        description: string,
        status: TaskType['status'],
        priorite: TaskType['priorite']
    ): Observable<any> {
        const id = 'task_' + Date.now() + Math.random().toString(36).substring(2, 9);
        return from(this.dbPromise).pipe(
            switchMap(db => db.tasks.insert({
                id,
                nametask,
                spaceAdmin,
                date,
                description,
                status,
                priorite
            }))
        );
    }

    getTask(): Observable<TaskType[]> {
        return from(this.dbPromise).pipe(
            switchMap(db => db.tasks.find().changes$()),
            map((rows: any[]) => rows.map(row => row.toJSON ? row.toJSON() : row))
        );
    }

    getSpace(): Observable<EspaceModel[]> {
        return from(this.dbPromise).pipe(
            switchMap(db => db.space.find().changes$()),
            map((rows: any[]) => rows.map(row => row.toJSON ? row.toJSON() : row))
        );
    }

    remove(table: string, id: string): Observable<any> {
        return from(this.dbPromise).pipe(
            switchMap(async db => {
                const doc = await db[table].findOne(id).exec();
                if (doc) {
                    await doc.remove();
                }
                return true;
            })
        );
    }

    editTaskStatus(id: string, status: string): Observable<any> {
        return from(this.dbPromise).pipe(
            switchMap(async db => {
                const doc = await db.tasks.findOne(id).exec();
                if (doc) {
                    await doc.patch({ status });
                }
                return true;
            })
        );
    }

    editTaskName(id: string, nametask: string): Observable<any> {
        return from(this.dbPromise).pipe(
            switchMap(async db => {
                const doc = await db.tasks.findOne(id).exec();
                if (doc) {
                    await doc.patch({ nametask });
                }
                return true;
            })
        );
    }
}# maps-2

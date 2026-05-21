import { Task } from "../models/Task.js";
import { TaskRepository } from "./TaskRepository.js";

export class LocalStorageTaskRepository implements TaskRepository {
  private storageKey = "task_manager_data";

  getTasks(): Task[] {
    const data = localStorage.getItem(this.storageKey);
    if (!data) return [];

    const parsed = JSON.parse(data);
    return parsed.map((t: any) => ({
      ...t,
      createdAt: new Date(t.createdAt),
      dueDate: t.dueDate ? new Date(t.dueDate) : undefined,
    }));
  }

  addTask(task: Task): void {
    const tasks = this.getTasks();
    tasks.push(task);
    this.save(tasks);
  }

  updateTask(id: string, updates: Partial<Omit<Task, "id">>): boolean {
    const tasks = this.getTasks();
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) return false;

    tasks[index] = { ...tasks[index], ...updates };
    this.save(tasks);
    return true;
  }

  deleteTask(id: string): boolean {
    const tasks = this.getTasks();
    const updated = tasks.filter((t) => t.id !== id);
    this.save(updated);
    return tasks.length !== updated.length;
  }

  private save(tasks: Task[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(tasks));
  }
}
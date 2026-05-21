import { Task } from "../models/Task";

export interface TaskRepository {
  getTasks(): Task[];
  addTask(task: Task): void;
  updateTask(id: string, updates: Partial<Omit<Task, "id">>): boolean;
  deleteTask(id: string): boolean;
}
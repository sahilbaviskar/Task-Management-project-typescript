import { Task } from "../models/Task";

export interface TaskView {
  render(tasks: Task[]): void;
  showEmptyState(show: boolean): void;
  updateStats(total: number, completed: number): void;
}
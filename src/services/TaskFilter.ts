import { Task } from "../models/Task.js";

export class TaskFilter {
  static filterTasks(tasks: Task[], filter: string): Task[] {
    switch (filter) {
      case "completed":
        return tasks.filter((task) => task.completed);
      case "pending":
        return tasks.filter((task) => !task.completed);
      default:
        return tasks;
    }
  }
}
import { Task } from "../models/Task.js";

export class TaskSorter {
  static sort(tasks: Task[], sortType: string): Task[] {
    switch (sortType) {
      case "dueDate":
        return [...tasks].sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.getTime() - b.dueDate.getTime();
        });

      case "priority":
        const priorityOrder = { high: 1, medium: 2, low: 3 };
        return [...tasks].sort(
          (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
        );

      default:
        return [...tasks].sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
    }
  }
}
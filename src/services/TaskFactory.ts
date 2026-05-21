import { Task } from "../models/Task.js";

export class TaskFactory {
  static createTask(
    title: string,
    description: string,
    priority: "low" | "medium" | "high",
    dueDate?: string
  ): Task {
    return {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      completed: false,
      createdAt: new Date(),
    };
  }
}
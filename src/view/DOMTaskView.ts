// SOLID: Single Responsibility Principle - Handle DOM operations and UI rendering
import { Task } from "../models/Task.js";
import { TaskView } from "./TaskView.js";
export class DOMTaskView implements TaskView {
  private taskListElement: HTMLElement;
  private emptyStateElement: HTMLElement;
  private statsElement: HTMLElement;

  constructor() {
    // KISS: Simple element selection with error handling
    this.taskListElement = this.getRequiredElement("taskList");
    this.emptyStateElement = this.getRequiredElement("emptyState");
    this.statsElement = this.getRequiredElement("taskStats");
  }

  render(tasks: Task[]): void {
    this.taskListElement.innerHTML = "";

    if (tasks.length === 0) {
      this.showEmptyState(true);
      return;
    }

    this.showEmptyState(false);

    // DRY: Use fragment for efficient DOM manipulation
    const fragment = document.createDocumentFragment();

    tasks.forEach((task) => {
      const taskElement = this.createTaskElement(task);
      fragment.appendChild(taskElement);
    });

    this.taskListElement.appendChild(fragment);
  }

  showEmptyState(show: boolean): void {
    this.emptyStateElement.classList.toggle("hidden", !show);
  }

  updateStats(total: number, completed: number): void {
    const remaining = total - completed;
    const text = remaining === 1 ? "task remaining" : "tasks remaining";
    this.statsElement.textContent = `${remaining} ${text}`;
  }

  // DRY: Reusable task element creation
  private createTaskElement(task: Task): HTMLElement {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;
    li.dataset.taskId = task.id;
    const formattedDate = task.dueDate
      ? new Date(task.dueDate).toLocaleDateString()
      : "";

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = task.dueDate ? new Date(task.dueDate) : null;

    let isOverdue = false;

    if (dueDate && !task.completed) {
      dueDate.setHours(0, 0, 0, 0);
      isOverdue = dueDate < today;
    }

    let daysInfo = "";

    if (!task.completed && task.dueDate) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      isOverdue = dueDate < today;
      daysInfo = this.getDaysInfo(dueDate);
    }

    const checkboxId = `checkbox-${task.id}`;

    li.innerHTML = `
        <div class="checkbox-wrapper">
            <input 
                type="checkbox"
                id="${checkboxId}"
                class="task-checkbox"
                ${task.completed ? "checked" : ""}
                data-action="toggle"
            />
            <label for="${checkboxId}" class="sr-only">
                Mark ${this.escapeHtml(task.title)} as completed
            </label>
        </div>

        <div class="task-content">
            
            <div class="task-header">
                <span class="task-title">
                    ${this.escapeHtml(task.title)}
                </span>
            </div>

            ${
              task.description
                ? `<div class="task-description">
                    ${this.escapeHtml(task.description)}
                  </div>`
                : ""
            }

            <div class="task-meta">
                <span class="priority ${task.priority}">
                    ${task.priority.toUpperCase()}
                </span>

                ${
                  daysInfo
                    ? `<span class="due-date ${isOverdue ? "due-overdue" : ""}">
                        Due: ${daysInfo}
                      </span>`
                    : ""
                }

                ${isOverdue ? `<span class="overdue-badge">OVERDUE</span>` : ""}
            </div>

        </div>

        <div class="task-actions">
            <button class="btn btn-primary" data-action="edit">
                Edit
            </button>
            <button class="btn btn-danger" data-action="delete">
                Delete
            </button>
        </div>
    `;
    // Add fade-in animation
    li.classList.add("fade-in");

    return li;
  }

  private getDaysInfo(dueDate: Date): string {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const target = new Date(dueDate);
    target.setHours(0, 0, 0, 0);

    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    // ✅ Overdue
    if (diffDays < 0) {
      return `${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? "s" : ""} overdue`;
    }

    // ✅ Today / Tomorrow
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";

    // ✅ Only show up to 5 days
    if (diffDays <= 5) return `${diffDays} days left`;

    // ❌ More than 5 days → show actual date
    return target.toLocaleDateString();
  }

  // KISS: Simple HTML escaping for security
  private escapeHtml(text: string): string {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  // DRY: Reusable element selection with error handling
  private getRequiredElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Required element with id '${id}' not found`);
    }
    return element;
  }
}

// SOLID: Single Responsibility Principle - Coordinate between components (main controller)
import { Task } from "../models/Task.js";
import { TaskRepository } from "../repository/TaskRepository.js";
import { TaskFilter } from "../services/TaskFilter.js";
import { TaskSorter } from "../services/TaskSorter.js";
import { TaskFactory } from "../services/TaskFactory.js";
import { TaskView } from "../view/TaskView.js";
export class TaskManager {
  private repository: TaskRepository;
  private view: TaskView;
  private currentFilter: string = "all";
  private editingTaskId: string | null = null;
  private searchQuery: string = "";
  private currentSort: string = "created";

  constructor(repository: TaskRepository, view: TaskView) {
    this.repository = repository;
    this.view = view;
    this.initialize();
  }

  // KISS: Simple initialization method
  private initialize(): void {
    this.setupEventListeners();
    this.refreshView();
    this.setupEditModal();
    this.setupSearch();
    this.setupSorting();
  }

  // DRY: Centralized event listener setup
  private setupEventListeners(): void {
    this.setupTaskFormListener();
    this.setupTaskListListener();
    this.setupFilterListener();
  }

  private setupTaskFormListener(): void {
    const form = document.getElementById("taskForm") as HTMLFormElement;
    const input = document.getElementById("taskInput") as HTMLInputElement;
    const descInput = document.getElementById(
      "taskDescription",
    ) as HTMLTextAreaElement;

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const title = input.value.trim();
      const description = descInput.value.trim();
      const prioritySelect = document.getElementById(
        "taskPriority",
      ) as HTMLSelectElement;
      const dueDateInput = document.getElementById(
        "taskDueDate",
      ) as HTMLInputElement;

      if (!title) return;

      const task = TaskFactory.createTask(
        title,
        description,
        prioritySelect.value as "low" | "high" | "medium",
        dueDateInput.value,
      );
      this.repository.addTask(task);

      input.value = "";
      descInput.value = "";

      this.refreshView();
    });
  }

  private setupSearch(): void {
    const searchInput = document.getElementById(
      "taskSearch",
    ) as HTMLInputElement;

    searchInput.addEventListener("input", () => {
      this.searchQuery = searchInput.value.toLowerCase();
      this.refreshView();
    });
  }

  private setupSorting(): void {
    const sortSelect = document.getElementById("taskSort") as HTMLSelectElement;

    sortSelect.addEventListener("change", () => {
      this.currentSort = sortSelect.value;
      this.refreshView();
    });
  }

  private setupEditModal(): void {
    const saveBtn = document.getElementById("saveEdit")!;
    const cancelBtn = document.getElementById("cancelEdit")!;
    const modal = document.getElementById("editModal")!;

    saveBtn.addEventListener("click", () => {
      if (!this.editingTaskId) return;

      const titleInput = document.getElementById(
        "editTitle",
      ) as HTMLInputElement;
      const descInput = document.getElementById(
        "editDescription",
      ) as HTMLTextAreaElement;
      const prioritySelect = document.getElementById(
        "editPriority",
      ) as HTMLSelectElement;
      const dueDateInput = document.getElementById(
        "editDueDate",
      ) as HTMLInputElement;

      this.repository.updateTask(this.editingTaskId, {
        title: titleInput.value.trim(),
        description: descInput.value.trim(),
        priority: prioritySelect.value as "low" | "medium" | "high",
        dueDate: dueDateInput.value ? new Date(dueDateInput.value) : undefined,
      });

      this.editingTaskId = null;
      modal.classList.add("hidden");
      this.refreshView();
    });

    cancelBtn.addEventListener("click", () => {
      this.editingTaskId = null;
      modal.classList.add("hidden");
    });
  }

  private setupTaskListListener(): void {
    const taskList = document.getElementById("taskList");

    // KISS: Use event delegation for better performance
    taskList?.addEventListener("click", (e) => {
      const target = e.target as HTMLElement;
      const taskItem = target.closest(".task-item") as HTMLElement;

      if (!taskItem) return;

      const taskId = taskItem.dataset.taskId;
      if (!taskId) return;

      const action = target.dataset.action;

      switch (action) {
        case "toggle":
          this.toggleTask(taskId);
          break;
        case "delete":
          this.deleteTask(taskId);
          break;
        case "edit":
          this.editTask(taskId);
          break;
      }
    });
  }

  private setupFilterListener(): void {
    const filterButtons = document.querySelectorAll(".filter-btn");

    filterButtons.forEach((button) => {
      button.addEventListener("click", (e) => {
        const target = e.target as HTMLElement;
        const filter = target.dataset.filter;

        if (filter) {
          this.setFilter(filter);
          this.updateActiveFilterButton(target);
        }
      });
    });
  }

  // SOLID: Open/Closed Principle - Easy to extend with new task operations
  addTask(
    title: string,
    description: string,
    priority: "low" | "medium" | "high",
    dueDate?: string,
  ): void {
    if (!this.isValidTaskTitle(title)) {
      this.showError("Task title cannot be empty");
      return;
    }

    const task = TaskFactory.createTask(title, description, priority, dueDate);
    this.repository.addTask(task);
    this.refreshView();
    this.showSuccess("Task added successfully!");
  }

  toggleTask(taskId: string): void {
    const tasks = this.repository.getTasks();
    const task = tasks.find((t) => t.id === taskId);

    if (task) {
      const success = this.repository.updateTask(taskId, {
        completed: !task.completed,
      });

      if (success) {
        this.refreshView();
      }
    }
  }

  deleteTask(taskId: string): void {
    const success = this.repository.deleteTask(taskId);

    if (success) {
      this.refreshView();
      this.showSuccess("Task deleted successfully!");
    }
  }

  setFilter(filter: string): void {
    this.currentFilter = filter;
    this.refreshView();
  }

  // DRY: Centralized view refresh logic
  private refreshView(): void {
    const allTasks = this.repository.getTasks();
    let filteredTasks = TaskFilter.filterTasks(allTasks, this.currentFilter);

    // 🔍 Apply search filter
    if (this.searchQuery) {
      filteredTasks = filteredTasks.filter(
        (task) =>
          task.title.toLowerCase().includes(this.searchQuery) ||
          task.description.toLowerCase().includes(this.searchQuery),
      );
    }
    // filteredTasks = this.applySorting(filteredTasks);
    filteredTasks = TaskSorter.sort(filteredTasks, this.currentSort);

    this.view.render(filteredTasks);
    this.updateStats(allTasks);
    this.updateProgress(allTasks);
    this.updateStatsDashboard(allTasks);
  }

  private updateStats(tasks: Task[]): void {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.completed).length;
    this.view.updateStats(total, completed);
  }

  private updateActiveFilterButton(activeButton: HTMLElement): void {
    // Remove active class from all buttons
    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.classList.remove("active");
    });

    // Add active class to clicked button
    activeButton.classList.add("active");
  }

  // KISS: Simple validation
  private isValidTaskTitle(title: string): boolean {
    return title.trim().length > 0;
  }

  // DRY: Reusable success message display
  private showSuccess(message: string): void {
    this.showMessage(message, "success");
  }

  // DRY: Reusable error message display
  private showError(message: string): void {
    this.showMessage(message, "error");
  }

  // KISS: Simple message display system
  private showMessage(message: string, type: "success" | "error"): void {
    const existingMessage = document.querySelector(".message");
    if (existingMessage) {
      existingMessage.remove();
    }

    const messageElement = document.createElement("div");
    messageElement.className = `message ${type}-message`;
    messageElement.textContent = message;

    const container = document.querySelector(".container");
    const header = document.querySelector("header");

    if (container && header) {
      container.insertBefore(messageElement, header.nextSibling);

      // Auto-remove message after 3 seconds
      setTimeout(() => {
        messageElement.remove();
      }, 3000);
    }
  }

  private editTask(taskId: string): void {
    const tasks = this.repository.getTasks();
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    this.editingTaskId = taskId;

    const modal = document.getElementById("editModal")!;
    const titleInput = document.getElementById("editTitle") as HTMLInputElement;
    const descInput = document.getElementById(
      "editDescription",
    ) as HTMLTextAreaElement;
    const prioritySelect = document.getElementById(
      "editPriority",
    ) as HTMLSelectElement;
    const dueDateInput = document.getElementById(
      "editDueDate",
    ) as HTMLInputElement;

    titleInput.value = task.title;
    descInput.value = task.description;
    prioritySelect.value = task.priority;

    // Format date properly for input[type=date]
    if (task.dueDate) {
      const date = new Date(task.dueDate);
      dueDateInput.value = date.toISOString().split("T")[0];
    } else {
      dueDateInput.value = "";
    }

    modal.classList.remove("hidden");
  }

  private applySorting(tasks: Task[]): Task[] {
    switch (this.currentSort) {
      case "dueDate":
        return [...tasks].sort((a, b) => {
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        });

      case "priority":
        const priorityOrder = { high: 1, medium: 2, low: 3 };
        return [...tasks].sort(
          (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority],
        );

      case "created":
      default:
        return [...tasks].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
    }
  }

  private updateProgress(tasks: Task[]): void {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;

    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    const fill = document.getElementById("progressFill") as HTMLElement;
    const text = document.getElementById("progressText") as HTMLElement;

    fill.style.width = `${percentage}%`;
    text.textContent = `${percentage}% Completed`;
  }

  private updateStatsDashboard(tasks: Task[]): void {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const overdue = tasks.filter(
      (t) =>
        !t.completed &&
        t.dueDate &&
        new Date(t.dueDate).setHours(0, 0, 0, 0) < today.getTime(),
    ).length;

    const high = tasks.filter((t) => t.priority === "high").length;

    document.getElementById("statTotal")!.textContent = total.toString();
    document.getElementById("statCompleted")!.textContent =
      completed.toString();
    document.getElementById("statPending")!.textContent = pending.toString();
    document.getElementById("statOverdue")!.textContent = overdue.toString();
    document.getElementById("statHigh")!.textContent = high.toString();
  }
}

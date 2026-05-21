console.log("App JS Loaded");
// SOLID: Single Responsibility Principle - Each interface has one clear purpose
interface Task {
  readonly id: string;
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  dueDate?: Date;
  completed: boolean;
  createdAt: Date;
}

// SOLID: Interface Segregation Principle - Lean interface for task operations
interface TaskRepository {
  getTasks(): Task[];
  addTask(task: Task): void;
  updateTask(id: string, updates: Partial<Omit<Task, "id">>): boolean; // Fix: Exclude 'id' from updates
  deleteTask(id: string): boolean;
}

// SOLID: Interface Segregation Principle - Separate interface for UI operations
interface TaskView {
  render(tasks: Task[]): void;
  showEmptyState(show: boolean): void;
  updateStats(total: number, completed: number): void;
}

// SOLID: Single Responsibility Principle - Task creation and validation
class TaskFactory {
  // KISS: Simple task creation with minimal required data
  static createTask(
    title: string,
    description: string,
    priority: "low" | "medium" | "high",
    dueDate?: string,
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

  // DRY: Centralized ID generation logic
  private static generateId(): string {
    return `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// SOLID: Single Responsibility Principle - Handle task data operations
class LocalStorageTaskRepository implements TaskRepository {
  private storageKey = "task_manager_data";

  getTasks(): Task[] {
    const data = localStorage.getItem(this.storageKey);
    if (!data) return [];

    const parsed = JSON.parse(data);
    return parsed.map((t: any) => ({
      ...t,
      createdAt: new Date(t.createdAt),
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

    tasks[index] = {
      ...tasks[index],
      ...updates,
    };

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

// SOLID: Single Responsibility Principle - Handle DOM operations and UI rendering
class DOMTaskView implements TaskView {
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

    li.innerHTML = `
        <input 
            type="checkbox" 
            class="task-checkbox" 
            ${task.completed ? "checked" : ""}
            data-action="toggle"
        >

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
            <button class="btn btn-primary" data-action="edit">Edit</button>
            <button class="btn btn-danger" data-action="delete">Delete</button>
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

// SOLID: Single Responsibility Principle - Handle task filtering logic
class TaskFilter {
  static filterTasks(tasks: Task[], filter: string): Task[] {
    switch (filter) {
      case "completed":
        return tasks.filter((task) => task.completed);
      case "pending":
        return tasks.filter((task) => !task.completed);
      case "all":
      default:
        return tasks;
    }
  }
}

// SOLID: Single Responsibility Principle - Coordinate between components (main controller)
class TaskManager {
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
    filteredTasks = this.applySorting(filteredTasks);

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

// SOLID: Dependency Inversion Principle - Main app depends on abstractions, not concretions
class App {
  private taskManager!: TaskManager; // Fix: Use definite assignment assertion

  constructor() {
    // KISS: Simple dependency injection setup
    this.initializeApp();
  }

  private initializeApp(): void {
    try {
      // SOLID: Dependency Inversion - Depend on abstractions
      const repository: TaskRepository = new LocalStorageTaskRepository();
      const view: TaskView = new DOMTaskView();

      // Initialize the main controller
      this.taskManager = new TaskManager(repository, view);

      console.log("Task Management App initialized successfully");
    } catch (error) {
      console.error("Failed to initialize app:", error);
      this.showInitializationError();
    }
  }

  // KISS: Simple error handling for initialization failures
  private showInitializationError(): void {
    document.body.innerHTML = `
            <div style="
                display: flex; 
                justify-content: center; 
                align-items: center; 
                height: 100vh; 
                text-align: center;
                font-family: system-ui;
                color: #dc2626;
            ">
                <div>
                    <h1>⚠️ Application Error</h1>
                    <p>Failed to initialize the Task Management App.</p>
                    <p>Please refresh the page and try again.</p>
                </div>
            </div>
        `;
  }
}

// YAGNI: Only initialize when DOM is ready - no complex loading states needed yet
document.addEventListener("DOMContentLoaded", () => {
  new App();
});

/*
SOLID Principles Applied:

1. Single Responsibility Principle (SRP):
   - TaskFactory: Only creates tasks
   - InMemoryTaskRepository: Only manages task data
   - DOMTaskView: Only handles DOM rendering
   - TaskFilter: Only filters tasks
   - TaskManager: Only coordinates between components
   - App: Only initializes the application

2. Open/Closed Principle (OCP):
   - TaskRepository interface allows different storage implementations
   - TaskView interface allows different UI implementations
   - TaskManager can be extended with new operations without modification

3. Liskov Substitution Principle (LSP):
   - Any TaskRepository implementation can replace InMemoryTaskRepository
   - Any TaskView implementation can replace DOMTaskView

4. Interface Segregation Principle (ISP):
   - TaskRepository interface only contains data operations
   - TaskView interface only contains UI operations
   - Interfaces are focused and lean

5. Dependency Inversion Principle (DIP):
   - TaskManager depends on TaskRepository and TaskView abstractions
   - High-level modules don't depend on low-level modules

KISS Principle Applied:
- Simple, readable code structure
- Minimal complexity in each method
- Clear naming conventions
- Straightforward error handling

DRY Principle Applied:
- CSS custom properties for consistent styling
- Reusable utility methods (escapeHtml, getRequiredElement)
- Centralized ID generation in TaskFactory
- Shared message display system
- Event delegation for task list interactions

YAGNI Principle Applied:
- No complex state management (just simple in-memory storage)
- No unnecessary abstraction layers
- Filtering feature included only because it adds clear user value
- No over-engineered persistence layer
- Simple initialization without complex loading states

Key Fixes Made:
1. Fixed TaskRepository interface to use Partial<Omit<Task, 'id'>> for updates
2. Used definite assignment assertion (!) for taskManager property
3. Properly typed the updateTask method to maintain Task type integrity
*/

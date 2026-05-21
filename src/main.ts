console.log("Creating TaskManager...");
import { LocalStorageTaskRepository } from "./repository/LocalStorageTaskRepository.js";
import { DOMTaskView } from "./view/DOMTaskView.js";
import { TaskManager } from "./controllers/TaskManager.js";
document.addEventListener("DOMContentLoaded", () => {
  const repository = new LocalStorageTaskRepository();
  const view = new DOMTaskView();
  new TaskManager(repository, view);
});
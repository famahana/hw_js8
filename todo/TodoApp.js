import { TodoItem } from "./TodoItem.js";

export class TodoApp {
  constructor(root) {
    this.root = root;
    this.apiUrl = "http://localhost:3000/todos"; 
    this.todos = [];
    this.filter = "all";

    // DOM элементы
    this.input = root.querySelector("#newInput");
    this.addBtn = root.querySelector("#addBtn");
    this.listEl = root.querySelector("#list");
    this.countEl = root.querySelector("#count");
    this.filterBtns = Array.from(root.querySelectorAll(".filter-btn"));
    this.clearCompletedBtn = root.querySelector("#clearCompleted");

    this.bind();
    this.load(); 
  }

  bind() {
    this.addBtn.addEventListener("click", () => this.handleAdd());
    this.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this.handleAdd();
    });

    this.listEl.addEventListener("click", (e) => this.handleListClick(e));
    this.listEl.addEventListener("dblclick", (e) => this.handleDblClick(e));
    this.listEl.addEventListener("focusout", (e) => this.finishEdit(e), true);

    this.filterBtns.forEach((b) =>
      b.addEventListener("click", (e) => this.changeFilter(e))
    );

    this.clearCompletedBtn.addEventListener("click", () =>
      this.clearCompleted()
    );
  }

  
  async load() {
    try {
      const res = await fetch(this.apiUrl);
      const data = await res.json();
      
      this.todos = data.map((t) => new TodoItem(t));
      this.render();
    } catch (e) {
      console.warn("Failed to load todos", e);
    }
  }


  async handleAdd() {
    const text = this.input.value.trim();
    if (!text) return;

    const payload = { text, done: false };

    try {
      const res = await fetch(this.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const newTodo = await res.json();
      this.todos.unshift(new TodoItem(newTodo)); 
      this.input.value = "";
      this.render();
    } catch (e) {
      console.error("Failed to add todo", e);
    }
  }

  findById(id) {
    return this.todos.find((t) => t.id == id); 
  }


  async handleListClick(e) {
    const el = e.target;
    const itemEl = el.closest(".item");
    if (!itemEl) return;
    const id = itemEl.dataset.id;

 
    if (el.matches('[data-action="delete"]')) {
      try {
        await fetch(`${this.apiUrl}/${id}`, { method: "DELETE" });
        this.todos = this.todos.filter((t) => t.id != id);
        this.render();
      } catch (e) {
        console.error("Failed to delete todo", e);
      }
      return;
    }

    
    if (el.matches('[data-action="toggle"]')) {
      const t = this.findById(id);
      if (!t) return;

      t.done = !t.done;
      try {
        await fetch(`${this.apiUrl}/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ done: t.done }),
        });
        this.render();
      } catch (e) {
        console.error("Failed to toggle todo", e);
      }
    }
  }

  
  handleDblClick(e) {
    const itemEl = e.target.closest(".item");
    if (!itemEl) return;

    const id = itemEl.dataset.id;
    const textEl = itemEl.querySelector(".text");
    const t = this.findById(id);
    if (!t) return;

    const input = document.createElement("input");
    input.className = "edit-input";
    input.value = t.text;
    input.dataset.id = id;
    textEl.replaceWith(input);
    input.focus();
    input.select();

    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") input.blur();
      if (ev.key === "Escape") {
        input.value = t.text;
        input.blur();
      }
    });
  }


  async finishEdit(e) {
    const el = e.target;
    if (!el.classList?.contains("edit-input")) return;

    const id = el.dataset.id;
    const t = this.findById(id);
    if (!t) return;

    const newText = el.value.trim();
    if (newText) {
      t.text = newText;
      try {
        await fetch(`${this.apiUrl}/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: newText }),
        });
      } catch (e) {
        console.error("Failed to edit todo", e);
      }
    }
    this.render();
  }


  changeFilter(e) {
    const btn = e.currentTarget;
    this.filter = btn.dataset.filter;
    this.filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
    this.render();
  }

 
  async clearCompleted() {
    const completed = this.todos.filter((t) => t.done);
    for (const t of completed) {
      try {
        await fetch(`${this.apiUrl}/${t.id}`, { method: "DELETE" });
      } catch (e) {
        console.error("Failed to delete completed todo", e);
      }
    }
    this.todos = this.todos.filter((t) => !t.done);
    this.render();
  }


  render() {
    this.listEl.innerHTML = "";
    const toShow = this.todos.filter((t) => {
      if (this.filter === "active") return !t.done;
      if (this.filter === "completed") return t.done;
      return true;
    });

    for (const t of toShow) {
      const li = document.createElement("li");
      li.className = "item";
      li.dataset.id = t.id;
      li.innerHTML = `
        <input type="checkbox" data-action="toggle" ${
          t.done ? "checked" : ""
        } aria-label="toggle">
        <div class="text ${t.done ? "completed" : ""}">${t.text}</div>
        <div class="controls">
          <button class="icon-btn" data-action="delete" title="Delete">✕</button>
        </div>
      `;
      this.listEl.appendChild(li);
    }

    const total = this.todos.length;
    const active = this.todos.filter((t) => !t.done).length;
    this.countEl.textContent = `${active} active / ${total} total`;
  }
}

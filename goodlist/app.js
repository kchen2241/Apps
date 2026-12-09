(() => {
  "use strict";

  const STORAGE_KEY = "goodlist.data.v1";
  const defaultState = {
    activeListId: "groceries",
    viewMode: "single",
    lists: [{ id: "groceries", name: "Groceries", items: [] }]
  };
  const freshDefaultState = () => ({
    activeListId: defaultState.activeListId,
    viewMode: defaultState.viewMode,
    lists: defaultState.lists.map(list => ({ ...list, items: [] }))
  });

  const elements = {
    tabs: document.querySelector("#list-tabs"),
    viewButtons: document.querySelectorAll(".view-button"),
    shell: document.querySelector(".app-shell"),
    shoppingCard: document.querySelector(".shopping-card"),
    singleScreen: document.querySelector("#single-list-screen"),
    overviewScreen: document.querySelector("#overview-screen"),
    overviewLists: document.querySelector("#overview-lists"),
    checkedSection: document.querySelector("#checked-items-section"),
    checkedItems: document.querySelector("#checked-items-list"),
    activeName: document.querySelector("#active-list-name"),
    activeManageList: document.querySelector("#active-manage-list"),
    itemInput: document.querySelector("#item-input"),
    addForm: document.querySelector("#add-form"),
    items: document.querySelector("#items-list"),
    empty: document.querySelector("#empty-state"),
    clear: document.querySelector("#clear-checked"),
    newList: document.querySelector("#new-list-button"),
    dialog: document.querySelector("#list-dialog"),
    createForm: document.querySelector("#create-list-form"),
    listNameInput: document.querySelector("#list-name-input"),
    cancelDialog: document.querySelector("#cancel-dialog"),
    manageDialog: document.querySelector("#manage-list-dialog"),
    renameForm: document.querySelector("#rename-list-form"),
    renameInput: document.querySelector("#rename-list-input"),
    cancelManageDialog: document.querySelector("#cancel-manage-dialog"),
    deleteList: document.querySelector("#delete-list-button"),
    deleteListNote: document.querySelector("#delete-list-note"),
    deleteConfirmDialog: document.querySelector("#delete-confirm-dialog"),
    deleteConfirmMessage: document.querySelector("#delete-confirm-message"),
    cancelDeleteConfirm: document.querySelector("#cancel-delete-confirm"),
    confirmDeleteList: document.querySelector("#confirm-delete-list"),
    announcements: document.querySelector("#announcements")
  };

  let state = loadState();
  let managedListId = null;

  function makeId() {
    return globalThis.crypto && typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }

  function normalizeState(value) {
    if (!value || !Array.isArray(value.lists)) return freshDefaultState();
    const lists = value.lists
      .filter(list => list && typeof list.name === "string" && Array.isArray(list.items))
      .map(list => ({
        id: typeof list.id === "string" ? list.id : makeId(),
        name: list.name.trim().slice(0, 32) || "Untitled list",
        items: list.items
          .filter(item => item && typeof item.name === "string")
          .map(item => ({
            id: typeof item.id === "string" ? item.id : makeId(),
            name: item.name.trim().slice(0, 80),
            checked: item.checked === true
          }))
          .filter(item => item.name)
      }));
    if (!lists.length) return freshDefaultState();
    const activeListId = lists.some(list => list.id === value.activeListId)
      ? value.activeListId
      : lists[0].id;
    return {
      activeListId,
      viewMode: value.viewMode === "overview" ? "overview" : "single",
      lists
    };
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? normalizeState(JSON.parse(saved)) : freshDefaultState();
    } catch (error) {
      console.error("Could not load Goodlist data:", error);
      return freshDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error("Could not save Goodlist data:", error);
      announce("Could not save your changes. Check available device storage.");
    }
  }

  function activeList() {
    return state.lists.find(list => list.id === state.activeListId) || state.lists[0];
  }

  function selectList(listId) {
    if (state.activeListId === listId || !state.lists.some(list => list.id === listId)) return;
    state.activeListId = listId;
    saveState();
    render();
    elements.shell.scrollTop = 0;
  }

  function selectAdjacentList(direction) {
    const activeIndex = state.lists.findIndex(list => list.id === state.activeListId);
    const nextList = state.lists[activeIndex + direction];
    if (!nextList) return;
    selectList(nextList.id);
    announce(`${nextList.name} list selected.`);
  }

  function setViewMode(viewMode) {
    if (viewMode !== "single" && viewMode !== "overview") return;
    if (state.viewMode === viewMode) return;
    state.viewMode = viewMode;
    saveState();
    render();
    elements.shell.scrollTop = 0;
  }

  function announce(message) {
    elements.announcements.textContent = "";
    requestAnimationFrame(() => { elements.announcements.textContent = message; });
  }

  function toggleItem(list, item) {
    item.checked = !item.checked;
    saveState();
    render();
    announce(`${item.name} ${item.checked ? "checked" : "unchecked"}.`);
  }

  function removeCheckedItems(list) {
    const removed = list.items.filter(item => item.checked).length;
    if (!removed) return;
    list.items = list.items.filter(item => !item.checked);
    saveState();
    render();
    announce(`${removed} checked ${removed === 1 ? "item" : "items"} removed from ${list.name}.`);
  }

  function openManageListDialog(listId) {
    const list = state.lists.find(candidate => candidate.id === listId);
    if (!list) return;
    managedListId = list.id;
    elements.renameForm.reset();
    elements.renameInput.value = list.name;
    elements.renameInput.setCustomValidity("");
    const canDelete = state.lists.length > 1;
    elements.deleteList.disabled = !canDelete;
    elements.deleteListNote.hidden = canDelete;
    elements.manageDialog.showModal();
    elements.renameInput.focus();
  }

  function createManageListButton(list) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "manage-list-button";
    button.textContent = "⋯";
    button.setAttribute("aria-label", `Manage ${list.name}`);
    button.addEventListener("click", () => openManageListDialog(list.id));
    return button;
  }

  function moveItem(list, item, delta) {
    const group = list.items.filter(candidate => candidate.checked === item.checked);
    const index = group.findIndex(candidate => candidate.id === item.id);
    const nextIndex = index + delta;
    if (index < 0 || nextIndex < 0 || nextIndex >= group.length) return;
    [group[index], group[nextIndex]] = [group[nextIndex], group[index]];
    let groupIndex = 0;
    list.items = list.items.map(candidate =>
      candidate.checked === item.checked ? group[groupIndex++] : candidate);
    saveState();
    render();
    Array.from(document.querySelectorAll(".drag-handle"))
      .find(handle => handle.dataset.itemId === item.id)
      ?.focus();
    announce(`${item.name} moved to position ${nextIndex + 1} of ${group.length}.`);
  }

  let draggedItem = null;

  function finishItemDrag() {
    if (!draggedItem) return;
    const drag = draggedItem;
    draggedItem = null;
    drag.row.classList.remove("is-dragging");
    drag.row.style.pointerEvents = "";
    drag.listElement.classList.remove("is-dragging");

    const list = state.lists.find(candidate => candidate.id === drag.listId);
    if (!list) return;
    const itemById = new Map(list.items.map(item => [item.id, item]));
    const reorderedGroup = Array.from(drag.listElement.children)
      .map(row => itemById.get(row.dataset.itemId))
      .filter(Boolean);
    const originalGroup = list.items.filter(item => item.checked === drag.checked);
    if (reorderedGroup.length !== originalGroup.length) return;

    const changed = reorderedGroup.some((item, index) => item.id !== originalGroup[index].id);
    if (!changed) return;
    let groupIndex = 0;
    list.items = list.items.map(item =>
      item.checked === drag.checked ? reorderedGroup[groupIndex++] : item);
    saveState();
    render();
    const position = reorderedGroup.findIndex(item => item.id === drag.itemId) + 1;
    announce(`${drag.itemName} moved to position ${position} of ${reorderedGroup.length}.`);
  }

  document.addEventListener("pointermove", event => {
    if (!draggedItem || event.pointerId !== draggedItem.pointerId) return;
    event.preventDefault();
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".item-row");
    if (!target || target === draggedItem.row || target.parentElement !== draggedItem.listElement) return;
    const rect = target.getBoundingClientRect();
    const insertAfter = event.clientY > rect.top + rect.height / 2;
    draggedItem.listElement.insertBefore(draggedItem.row, insertAfter ? target.nextSibling : target);

    if (event.clientY < 48) window.scrollBy(0, -10);
    else if (event.clientY > window.innerHeight - 48) window.scrollBy(0, 10);
  }, { passive: false });

  document.addEventListener("pointerup", event => {
    if (draggedItem && event.pointerId === draggedItem.pointerId) finishItemDrag();
  });
  document.addEventListener("pointercancel", event => {
    if (draggedItem && event.pointerId === draggedItem.pointerId) finishItemDrag();
  });

  function createShoppingItemRow(list, item) {
    const row = document.createElement("li");
    row.className = `item-row${item.checked ? " is-checked" : ""}`;
    row.dataset.itemId = item.id;

    const check = document.createElement("button");
    check.type = "button";
    check.className = "item-check";
    check.setAttribute("aria-pressed", String(item.checked));
    check.setAttribute("aria-label", `${item.checked ? "Uncheck" : "Check"} ${item.name}`);
    check.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    check.addEventListener("click", () => toggleItem(list, item));

    const name = document.createElement("span");
    name.className = "item-name";
    name.textContent = item.name;

    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "drag-handle";
    handle.dataset.itemId = item.id;
    handle.setAttribute("aria-label", `Drag to reorder ${item.name}. Use up or down arrow keys.`);
    handle.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown");
    handle.title = "Drag to reorder";
    handle.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 5h10M4 9h10M4 13h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0 || draggedItem) return;
      event.preventDefault();
      draggedItem = {
        listId: list.id,
        itemId: item.id,
        itemName: item.name,
        checked: item.checked,
        pointerId: event.pointerId,
        row,
        listElement: row.parentElement
      };
      row.classList.add("is-dragging");
      row.style.pointerEvents = "none";
      row.parentElement.classList.add("is-dragging");
    });
    handle.addEventListener("keydown", event => {
      if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
      event.preventDefault();
      moveItem(list, item, event.key === "ArrowUp" ? -1 : 1);
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-item";
    remove.setAttribute("aria-label", `Remove ${item.name}`);
    remove.textContent = "×";
    remove.addEventListener("click", () => {
      list.items = list.items.filter(candidate => candidate.id !== item.id);
      saveState();
      render();
      announce(`${item.name} removed.`);
    });

    row.append(check, name, handle, remove);
    return row;
  }

  function renderOverview() {
    elements.overviewLists.replaceChildren();
    state.lists.forEach(list => {
      const card = document.createElement("article");
      card.className = "overview-card";

      const header = document.createElement("header");
      header.className = "overview-card-header";
      const titleGroup = document.createElement("div");
      titleGroup.className = "overview-title-group";
      const title = document.createElement("h2");
      title.textContent = list.name;
      titleGroup.append(title);
      const tools = document.createElement("div");
      tools.className = "overview-card-tools";
      tools.append(createManageListButton(list));
      header.append(titleGroup, tools);

      const items = document.createElement("ul");
      items.className = "overview-items";
      const uncheckedItems = list.items.filter(item => !item.checked);
      const checkedItems = list.items.filter(item => item.checked);
      uncheckedItems.forEach(item => {
        const row = document.createElement("li");
        row.className = "overview-item";
        const check = document.createElement("button");
        check.type = "button";
        check.className = "item-check";
        check.setAttribute("aria-pressed", "false");
        check.setAttribute("aria-label", `Check ${item.name}`);
        check.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        check.addEventListener("click", () => toggleItem(list, item));
        const name = document.createElement("span");
        name.className = "item-name";
        name.textContent = item.name;
        row.append(check, name);
        items.append(row);
      });
      if (!list.items.length) {
        const empty = document.createElement("li");
        empty.className = "overview-empty";
        empty.textContent = "No items yet";
        items.append(empty);
      }

      const checkedSection = document.createElement("section");
      checkedSection.className = "overview-checked-section";
      checkedSection.hidden = checkedItems.length === 0;
      checkedSection.setAttribute("aria-label", "Checked items");
      const checkedHeading = document.createElement("h3");
      checkedHeading.className = "overview-checked-heading";
      checkedHeading.textContent = "Checked";
      const checkedList = document.createElement("ul");
      checkedList.className = "overview-items overview-checked-items";
      checkedItems.forEach(item => {
        const row = document.createElement("li");
        row.className = "overview-item is-checked";
        const check = document.createElement("button");
        check.type = "button";
        check.className = "item-check";
        check.setAttribute("aria-pressed", "true");
        check.setAttribute("aria-label", `Uncheck ${item.name}`);
        check.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8 3 3 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        check.addEventListener("click", () => toggleItem(list, item));
        const name = document.createElement("span");
        name.className = "item-name";
        name.textContent = item.name;
        row.append(check, name);
        checkedList.append(row);
      });
      checkedSection.append(checkedHeading, checkedList);

      const openButton = document.createElement("button");
      openButton.type = "button";
      openButton.className = "open-list-button";
      openButton.textContent = "Open list";
      openButton.addEventListener("click", () => {
        state.activeListId = list.id;
        state.viewMode = "single";
        saveState();
        render();
        elements.itemInput.focus();
      });

      const clearButton = document.createElement("button");
      clearButton.type = "button";
      clearButton.className = "overview-clear-button";
      const checkedCount = list.items.filter(item => item.checked).length;
      clearButton.textContent = "Remove checked";
      clearButton.disabled = checkedCount === 0;
      clearButton.setAttribute("aria-label", `Remove checked items from ${list.name}`);
      clearButton.addEventListener("click", () => removeCheckedItems(list));

      const actions = document.createElement("div");
      actions.className = "overview-card-actions";
      actions.append(openButton, clearButton);
      card.append(header, items, checkedSection, actions);
      elements.overviewLists.append(card);
    });
  }

  function render() {
    const list = activeList();
    const checkedCount = list.items.filter(item => item.checked).length;

    elements.viewButtons.forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.view === state.viewMode));
    });
    elements.singleScreen.hidden = state.viewMode !== "single";
    elements.overviewScreen.hidden = state.viewMode !== "overview";
    renderOverview();

    elements.tabs.replaceChildren();
    state.lists.forEach(current => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "list-tab";
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", String(current.id === list.id));
      tab.setAttribute("aria-controls", "items-list");
      const name = document.createElement("span");
      name.textContent = current.name;
      tab.append(name);
      tab.addEventListener("click", () => selectList(current.id));
      elements.tabs.append(tab);
    });

    elements.activeName.textContent = list.name;
    elements.activeManageList.setAttribute("aria-label", `Manage ${list.name}`);
    elements.items.replaceChildren();
    elements.checkedItems.replaceChildren();
    const uncheckedItems = list.items.filter(item => !item.checked);
    const checkedItems = list.items.filter(item => item.checked);
    uncheckedItems.forEach(item => elements.items.append(createShoppingItemRow(list, item)));
    checkedItems.forEach(item => elements.checkedItems.append(createShoppingItemRow(list, item)));
    elements.checkedSection.hidden = checkedItems.length === 0;

    elements.empty.hidden = list.items.length > 0;
    elements.clear.disabled = checkedCount === 0;
  }

  let swipeStart = null;
  elements.shoppingCard.addEventListener("touchstart", event => {
    if (state.lists.length < 2 || event.touches.length !== 1) {
      swipeStart = null;
      return;
    }
    if (event.target.closest("button, input, select, textarea, a")) {
      swipeStart = null;
      return;
    }
    const touch = event.touches[0];
    swipeStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  elements.shoppingCard.addEventListener("touchend", event => {
    if (!swipeStart || event.changedTouches.length !== 1) {
      swipeStart = null;
      return;
    }
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - swipeStart.x;
    const deltaY = touch.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.25) return;
    selectAdjacentList(deltaX < 0 ? 1 : -1);
  }, { passive: true });

  elements.shoppingCard.addEventListener("touchcancel", () => {
    swipeStart = null;
  }, { passive: true });

  let outsideSwipeStart = null;
  elements.shell.addEventListener("touchstart", event => {
    if (event.touches.length !== 1 ||
        event.target.closest("button, input, select, textarea, a, [contenteditable='true'], .shopping-card")) {
      outsideSwipeStart = null;
      return;
    }
    const touch = event.touches[0];
    outsideSwipeStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  elements.shell.addEventListener("touchend", event => {
    if (!outsideSwipeStart || event.changedTouches.length !== 1) {
      outsideSwipeStart = null;
      return;
    }
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - outsideSwipeStart.x;
    const deltaY = touch.clientY - outsideSwipeStart.y;
    outsideSwipeStart = null;
    if (Math.abs(deltaX) < 55 || Math.abs(deltaX) <= Math.abs(deltaY) * 1.25) return;
    const nextView = state.viewMode === "single" ? "overview" : "single";
    setViewMode(nextView);
    announce(nextView === "overview" ? "All lists shown." : "One list shown.");
  }, { passive: true });

  elements.shell.addEventListener("touchcancel", () => {
    outsideSwipeStart = null;
  }, { passive: true });

  elements.viewButtons.forEach(button => {
    button.addEventListener("click", () => {
      setViewMode(button.dataset.view);
    });
  });

  elements.addForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = elements.itemInput.value.trim();
    if (!name) return;
    activeList().items.push({ id: makeId(), name, checked: false });
    saveState();
    elements.addForm.reset();
    render();
    elements.itemInput.focus();
    announce(`${name} added.`);
  });

  elements.clear.addEventListener("click", () => {
    removeCheckedItems(activeList());
  });

  elements.newList.addEventListener("click", () => {
    elements.createForm.reset();
    elements.dialog.showModal();
    elements.listNameInput.focus();
  });

  elements.cancelDialog.addEventListener("click", () => elements.dialog.close());

  elements.activeManageList.addEventListener("click", () => openManageListDialog(activeList().id));
  elements.cancelManageDialog.addEventListener("click", () => elements.manageDialog.close());

  elements.renameForm.addEventListener("submit", event => {
    event.preventDefault();
    const list = state.lists.find(candidate => candidate.id === managedListId);
    const name = elements.renameInput.value.trim();
    if (!list || !name) return;
    const duplicate = state.lists.some(candidate =>
      candidate.id !== list.id && candidate.name.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (duplicate) {
      elements.renameInput.setCustomValidity("You already have a list with that name.");
      elements.renameInput.reportValidity();
      return;
    }
    elements.renameInput.setCustomValidity("");
    list.name = name;
    saveState();
    elements.manageDialog.close();
    managedListId = null;
    render();
    announce(`${name} list renamed.`);
  });

  elements.renameInput.addEventListener("input", () => elements.renameInput.setCustomValidity(""));

  elements.deleteList.addEventListener("click", () => {
    const list = state.lists.find(candidate => candidate.id === managedListId);
    if (!list || state.lists.length <= 1) return;
    elements.deleteConfirmMessage.textContent =
      `Delete "${list.name}" and its items? This can't be undone.`;
    elements.manageDialog.close();
    elements.deleteConfirmDialog.showModal();
    elements.cancelDeleteConfirm.focus();
  });

  elements.cancelDeleteConfirm.addEventListener("click", () => elements.deleteConfirmDialog.close());

  elements.deleteConfirmDialog.addEventListener("close", () => {
    if (!managedListId || !state.lists.some(list => list.id === managedListId)) return;
    elements.manageDialog.showModal();
    elements.deleteList.focus();
  });

  elements.confirmDeleteList.addEventListener("click", () => {
    const list = state.lists.find(candidate => candidate.id === managedListId);
    if (!list || state.lists.length <= 1) {
      elements.deleteConfirmDialog.close();
      return;
    }
    state.lists = state.lists.filter(candidate => candidate.id !== list.id);
    if (state.activeListId === list.id) state.activeListId = state.lists[0].id;
    saveState();
    managedListId = null;
    elements.deleteConfirmDialog.close();
    render();
    announce(`${list.name} list deleted.`);
  });

  elements.createForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = elements.listNameInput.value.trim();
    if (!name) return;
    const duplicate = state.lists.some(list => list.name.toLocaleLowerCase() === name.toLocaleLowerCase());
    if (duplicate) {
      elements.listNameInput.setCustomValidity("You already have a list with that name.");
      elements.listNameInput.reportValidity();
      return;
    }
    elements.listNameInput.setCustomValidity("");
    const list = { id: makeId(), name, items: [] };
    state.lists.push(list);
    state.activeListId = list.id;
    saveState();
    elements.dialog.close();
    render();
    announce(`${name} list created.`);
  });

  elements.listNameInput.addEventListener("input", () => elements.listNameInput.setCustomValidity(""));

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(error => {
        console.error("Could not register the offline service worker:", error);
      });
    });
  }

  render();
})();

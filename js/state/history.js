(function (D) {
  "use strict";

  // Snapshots include the week and legend, but never file handles or DOM nodes.
  function createHistory(initial) {
    const past = [];
    const future = [];
    let current = initial;
    let saved = initial;

    function record(next) {
      if (current === next) return;
      past.push(current);
      if (past.length > 50) past.shift();
      future.length = 0;
      current = next;
    }

    function move(from, to) {
      if (!from.length) return;
      to.push(current);
      current = from.pop();
      return current;
    }

    return {
      get current() {
        return current;
      },
      get dirty() {
        return current !== saved;
      },
      get canUndo() {
        return past.length > 0;
      },
      get canRedo() {
        return future.length > 0;
      },
      record,
      undo() {
        return move(past, future);
      },
      redo() {
        return move(future, past);
      },
      markSaved(snapshot) {
        saved = snapshot;
      },
      load(snapshot) {
        past.length = future.length = 0;
        current = saved = snapshot;
      },
    };
  }
  D.createHistory = createHistory;
})(window.Dienstplan);

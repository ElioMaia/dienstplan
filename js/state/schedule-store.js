(function (D) {
  "use strict";

  function emptySchedule() {
    return {
      schedule: Object.create(null),
      allDayEvents: Object.fromEntries(
        D.Config.weekDays.map((day) => [day, []]),
      ),
    };
  }

  function compareTimes(a, b) {
    const minutes = (value) => D.Time.parseTimeToMinutes(value) ?? Infinity;
    return (
      minutes(a.startTime) - minutes(b.startTime) ||
      minutes(a.endTime) - minutes(b.endTime)
    );
  }

  // An import builds an independent store. Only a successful import replaces the live data.
  function createStore() {
    let data = emptySchedule();

    function remove({ member, day, index }) {
      if (member === undefined) {
        data.allDayEvents[day].splice(index, 1);
        return;
      }
      const days = data.schedule[member];
      days[day].splice(index, 1);
      if (!days[day].length) delete days[day];
      if (!Object.keys(days).length) delete data.schedule[member];
    }

    function saveEntry({ member, day, ...entry }, selection = null) {
      const sameCell = selection?.member === member && selection.day === day;
      if (selection && !sameCell) remove(selection);
      const days = (data.schedule[member] ??= {});
      if (D.BreakRules.isAbsenceEntry(entry)) {
        days[day] = [entry];
        return;
      }
      const entries = days[day] ?? [];
      if (sameCell) entries[selection.index] = entry;
      else entries.push(entry);
      days[day] = entries
        .filter((item) => !D.BreakRules.isAbsenceEntry(item))
        .sort(compareTimes);
    }

    function saveEvent({ day, ...event }, selection = null) {
      if (selection?.day === day) {
        data.allDayEvents[day][selection.index] = event;
      } else {
        if (selection) remove(selection);
        data.allDayEvents[day].push(event);
      }
    }

    return {
      get data() {
        return data;
      },
      saveEntry,
      saveEvent,
      remove,
      clear() {
        data = emptySchedule();
      },
      replace(next) {
        data = next;
      },
      hasEntries() {
        return (
          Object.keys(data.schedule).length > 0 ||
          Object.values(data.allDayEvents).some((events) => events.length > 0)
        );
      },
    };
  }

  D.createStore = createStore;
})(window.Dienstplan);

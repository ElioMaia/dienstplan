(function (D) {
  "use strict";

  const {
    weekDays,
    absenceTypes,
    DEFAULT_FULL_DAY_MINUTES,
    BREAK_DURATION_MINUTES,
  } = D.Config;

  function createEditor(els, store, refresh, workspace) {
    const {
      scheduleForm,
      memberName,
      weekday,
      allDayEvent,
      eventTitle,
      entryType,
      startTime,
      endTime,
      location,
      absenceHours,
      allDaysToggle,
      deleteBtn,
      submitBtn,
      scheduleBody,
    } = els;
    const eventDetails = eventTitle.closest("details");
    let selection = null;
    let initialValues;
    function values() {
      return JSON.stringify(
        Array.from(scheduleForm.elements, (field) =>
          field.type === "checkbox" ? field.checked : field.value,
        ),
      );
    }
    function hasDraft() {
      return values() !== initialValues;
    }
    function canDiscard() {
      return !hasDraft() || confirm("Änderungen im Formular verwerfen?");
    }

    function targetDays() {
      return allDaysToggle.checked ? weekDays : [weekday.value];
    }

    function validateTimes() {
      if (startTime.disabled) return "";
      const error = D.Validation.timeError(startTime.value, endTime.value);
      if (error || allDayEvent.checked) return error;
      const member = memberName.value.trim();
      for (const day of targetDays()) {
        const conflict = D.Validation.overlapError(
          store.data.schedule,
          { member, day, startTime: startTime.value, endTime: endTime.value },
          selection,
        );
        if (conflict) return conflict;
      }
      return "";
    }

    function validate() {
      const timeError = validateTimes();
      endTime.setCustomValidity(timeError);
      endTime.classList.toggle("is-invalid", Boolean(timeError));
      els.timeFeedback.hidden = !timeError;
      els.timeFeedback.textContent = timeError;
      const invalidHours =
        !absenceHours.disabled &&
        !D.Validation.parseHoursToMinutes(absenceHours.value);
      absenceHours.setCustomValidity(
        invalidHours ? "Bitte eine positive Stundenzahl eingeben." : "",
      );
      for (const field of [memberName, eventTitle]) {
        field.setCustomValidity(
          field.required && !field.value.trim()
            ? "Bitte dieses Feld ausfüllen."
            : "",
        );
      }
    }

    function updateMode() {
      const isEvent = allDayEvent.checked;
      const isAbsence = !isEvent && absenceTypes.includes(entryType.value);
      memberName.disabled = isEvent;
      memberName.required = !isEvent;
      eventTitle.disabled = !isEvent;
      eventTitle.required = isEvent;
      entryType.disabled = isEvent;
      location.disabled = isEvent || isAbsence;
      startTime.disabled = endTime.disabled = isAbsence;
      absenceHours.disabled = !isAbsence;
      absenceHours.required = isAbsence;
      allDaysToggle.disabled = isEvent || Boolean(selection);
      if (allDaysToggle.disabled) allDaysToggle.checked = false;
      weekday.required = !allDaysToggle.checked;
      deleteBtn.disabled = !selection;
      const label = isEvent ? "Ereignis" : entryType.value;
      els.editorTitle.textContent =
        label + (selection ? " bearbeiten" : " hinzufügen");
      submitBtn.textContent =
        label + (selection ? " speichern" : " hinzufügen");
      validate();
    }

    function reset(keepMember = true) {
      workspace.hide();
      const name = memberName.value;
      selection = null;
      scheduleBody
        .querySelector(".cell-active")
        ?.classList.remove("cell-active");
      scheduleForm.reset();
      eventDetails.open = false;
      if (keepMember) memberName.value = name;
      absenceHours.value = D.Time.formatHoursDecimalInput(
        DEFAULT_FULL_DAY_MINUTES,
      );
      updateMode();
      initialValues = values();
    }

    function select(target, entry) {
      workspace.show(els.newEntryBtn);
      selection = entry ? target : null;
      weekday.value = target.day;
      allDayEvent.checked = target.member === undefined;
      startTime.value = entry?.startTime ?? "";
      endTime.value = entry?.endTime ?? "";
      if (allDayEvent.checked) {
        eventTitle.value = entry?.title ?? "";
      } else {
        memberName.value = target.member;
        entryType.value = entry?.type ?? "Dienst";
        location.value = entry?.location ?? "";
        absenceHours.value = D.Time.formatHoursDecimalInput(
          entry?.absenceMinutes ?? DEFAULT_FULL_DAY_MINUTES,
        );
      }
      updateMode();
      initialValues = values();
      if (allDayEvent.checked) weekday.focus();
      else if (startTime.disabled) entryType.focus();
      else startTime.focus();
    }

    function start(isEvent) {
      if (!canDiscard()) return;
      reset(!isEvent);
      workspace.show(isEvent ? els.newEventBtn : els.newEntryBtn);
      allDayEvent.checked = isEvent;
      weekday.value = workspace.day;
      updateMode();
      initialValues = values();
      (isEvent ? weekday : memberName).focus();
    }
    function close() {
      if (canDiscard()) reset();
    }
    els.newEntryBtn.addEventListener("click", () => start(false));
    els.newEventBtn.addEventListener("click", () => start(true));
    els.closeEditorBtn.addEventListener("click", close);

    function submit() {
      validate();
      if (!scheduleForm.reportValidity()) return false;
      const times = { startTime: startTime.value, endTime: endTime.value };
      const member = memberName.value.trim();
      const days = targetDays();
      const isEvent = allDayEvent.checked;
      if (isEvent) {
        store.saveEvent(
          { day: weekday.value, title: eventTitle.value.trim(), ...times },
          selection,
        );
      } else {
        const type = entryType.value;
        const details = absenceTypes.includes(type)
          ? {
              absenceMinutes: D.Validation.parseHoursToMinutes(
                absenceHours.value,
              ),
            }
          : { ...times, location: location.value.trim() };
        for (const day of days)
          store.saveEntry({ member, day, type, ...details }, selection);
      }
      reset();
      refresh();
      if (!isEvent) D.Render.flashSubmittedCells({ member, days });
      return true;
    }

    scheduleForm.addEventListener("submit", (event) => {
      event.preventDefault();
      submit();
    });
    scheduleForm.addEventListener("input", validate);
    endTime.addEventListener("invalid", (event) => {
      if (!endTime.validity.customError) return;
      // The inline message already describes the conflict or invalid range.
      event.preventDefault();
      endTime.focus();
    });
    eventTitle.addEventListener("invalid", () => {
      eventDetails.open = true;
    });
    deleteBtn.addEventListener("click", () => {
      if (!selection) return;
      store.remove(selection);
      reset();
      refresh();
    });
    allDayEvent.addEventListener("change", () => {
      selection = null;
      eventTitle.value = startTime.value = endTime.value = "";
      updateMode();
    });
    allDaysToggle.addEventListener("change", updateMode);
    entryType.addEventListener("change", () => {
      if (absenceTypes.includes(entryType.value)) {
        startTime.value = endTime.value = location.value = "";
      }
      updateMode();
    });
    startTime.addEventListener("change", () => {
      if (startTime.disabled || endTime.value || allDayEvent.checked) return;
      const start = D.Time.parseTimeToMinutes(startTime.value);
      if (start === null) return;
      const end = start + DEFAULT_FULL_DAY_MINUTES + BREAK_DURATION_MINUTES;
      if (end < 24 * 60) endTime.value = D.Time.formatTimeFromMinutes(end);
      validate();
    });

    reset(false);
    return {
      get selection() {
        return selection;
      },
      reset,
      select,
      close,
      hasDraft,
      canDiscard,
      commitPendingEdit() {
        return !selection || submit();
      },
    };
  }

  D.createEditor = createEditor;
})(window.Dienstplan);

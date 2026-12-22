(function (D) {
  "use strict";

  const {
    DEFAULT_FULL_DAY_MINUTES,
    BREAK_AFTER_MINUTES,
    BREAK_DURATION_MINUTES,
    MIN_BREAK_GAP_MINUTES,
  } = D.Config;

  function isAbsenceEntry(entry) {
    return D.Config.absenceTypes.includes(entry.type);
  }

  function deductBreak(block) {
    let worked = 0;
    for (const [index, segment] of block.entries()) {
      worked += segment.netMinutes;
      if (worked <= BREAK_AFTER_MINUTES) continue;

      // Mark the crossing once. A short segment may need to share the
      // deduction with earlier segments from the same block.
      segment.showBreak = true;
      let remaining = BREAK_DURATION_MINUTES;
      for (let i = index; i >= 0 && remaining > 0; i--) {
        const deduction = Math.min(remaining, block[i].netMinutes);
        block[i].netMinutes -= deduction;
        remaining -= deduction;
      }
      break;
    }
  }

  function calculateDayTotals(entries = []) {
    const segments = entries.map((entry) => {
      const start = D.Time.parseTimeToMinutes(entry.startTime);
      const end = D.Time.parseTimeToMinutes(entry.endTime);
      let netMinutes = null;
      if (isAbsenceEntry(entry)) {
        netMinutes = entry.absenceMinutes ?? DEFAULT_FULL_DAY_MINUTES;
      } else if (start !== null && end !== null && end >= start) {
        netMinutes = end - start;
      }
      return { entry, start, end, netMinutes, showBreak: false, gapAfter: 0 };
    });

    const shifts = segments
      .filter(
        ({ entry, netMinutes }) =>
          !isAbsenceEntry(entry) && netMinutes !== null,
      )
      .sort((a, b) => a.start - b.start);
    let block = [];
    let blockEnd = 0;
    for (const shift of shifts) {
      const gap = shift.start - blockEnd;
      if (block.length && gap >= MIN_BREAK_GAP_MINUTES) {
        block.at(-1).gapAfter = gap;
        deductBreak(block);
        block = [];
      }
      block.push(shift);
      blockEnd = Math.max(blockEnd, shift.end);
    }
    deductBreak(block);

    return {
      segments,
      netMinutes: segments.reduce(
        (sum, segment) => sum + (segment.netMinutes ?? 0),
        0,
      ),
      hasCountableEntry: segments.some(
        (segment) => segment.netMinutes !== null,
      ),
    };
  }

  D.BreakRules = { calculateDayTotals, isAbsenceEntry };
})(window.Dienstplan);

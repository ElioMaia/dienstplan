(function (D) {
  "use strict";

  function getPixelsPerMillimeter() {
    const probe = document.createElement("div");
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    probe.style.width = "100mm";
    document.body.appendChild(probe);
    const pixelsPerMillimeter = probe.getBoundingClientRect().width / 100;
    probe.remove();
    return pixelsPerMillimeter;
  }

  function preparePdfExport(printContent, printStyles, workspaceStyles) {
    const pixelsPerMillimeter = getPixelsPerMillimeter();
    const printableWidth = (297 - 20) * pixelsPerMillimeter;
    const printableHeight = (210 - 20) * pixelsPerMillimeter;

    document.body.style.setProperty(
      "--print-sheet-width",
      `${printableWidth}px`,
    );
    document.body.style.setProperty("--print-scale", "1");
    // Measure with the same stylesheet the browser will use for printing.
    workspaceStyles.media = "not all";
    printStyles.media = "all";

    const contentWidth = Math.max(printContent.scrollWidth, 1);
    const contentHeight = Math.max(printContent.scrollHeight, 1);
    const scale = Math.min(
      1,
      printableWidth / contentWidth,
      printableHeight / contentHeight,
    );
    const adjustedSheetWidth = printableWidth / scale;

    document.body.style.setProperty(
      "--print-sheet-width",
      `${adjustedSheetWidth}px`,
    );
    document.body.style.setProperty("--print-scale", scale.toFixed(4));

    return () => {
      printStyles.media = "print";
      workspaceStyles.media = "screen";
      document.body.style.removeProperty("--print-scale");
      document.body.style.removeProperty("--print-sheet-width");
    };
  }

  function syncLegendPrintState(legendContent) {
    const legendBlock = legendContent.closest(".legend-block");
    if (!legendBlock) {
      return;
    }
    const hasContent =
      (legendContent.innerText ?? legendContent.textContent).trim().length > 0;
    legendBlock.classList.toggle("is-empty", !hasContent);
  }

  function setupPrint({
    printStyles,
    workspaceStyles,
    pdfBtn,
    legendContent,
    printContent,
    exportFilename,
  }) {
    legendContent.addEventListener("input", () =>
      syncLegendPrintState(legendContent),
    );
    syncLegendPrintState(legendContent);
    pdfBtn.addEventListener("click", () => {
      syncLegendPrintState(legendContent);
      const originalTitle = document.title;
      document.title = D.Files.baseName(exportFilename.value);
      const restorePdfExport = preparePdfExport(
        printContent,
        printStyles,
        workspaceStyles,
      );
      let didCleanup = false;
      const cleanupAfterPrint = () => {
        if (didCleanup) {
          return;
        }
        didCleanup = true;
        window.removeEventListener("afterprint", cleanupAfterPrint);
        document.title = originalTitle;
        restorePdfExport();
      };

      window.addEventListener("afterprint", cleanupAfterPrint, {
        once: true,
      });

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          try {
            window.print();
          } finally {
            setTimeout(cleanupAfterPrint, 1000);
          }
        });
      });
    });
  }

  D.Print = { setupPrint, syncLegendPrintState };
})(window.Dienstplan);

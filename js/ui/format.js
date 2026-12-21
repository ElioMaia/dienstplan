(function (D) {
  "use strict";

  function formatEventTitle(value) {
    const escaped = value
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return escaped
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\r?\n/g, "<br>");
  }

  // Rebuild supported rich text from an inert template. Never copy attributes.
  function formatLegend(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const allowed = new Set([
      "b",
      "strong",
      "i",
      "em",
      "u",
      "s",
      "br",
      "p",
      "div",
      "ul",
      "ol",
      "li",
    ]);
    const result = document.createDocumentFragment();
    function copy(source, target) {
      for (const node of source.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          target.append(node.data);
        } else if (allowed.has(node.localName)) {
          const element = document.createElement(node.localName);
          copy(node, element);
          target.append(element);
        } else if (
          node.nodeType === Node.ELEMENT_NODE &&
          !["style", "script"].includes(node.localName)
        ) {
          copy(node, target);
        }
      }
    }
    copy(template.content, result);
    return result;
  }

  D.Format = { formatEventTitle, formatLegend };
})(window.Dienstplan);

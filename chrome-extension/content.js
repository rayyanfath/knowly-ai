// Floating Quick Action on text selection
let bubble = null;

function removeBubble() {
  if (bubble) {
    bubble.remove();
    bubble = null;
  }
}

document.addEventListener("mouseup", (e) => {
  const selection = window.getSelection();
  const selectedText = selection ? selection.toString().trim() : "";

  if (!selectedText || selectedText.length < 5) {
    removeBubble();
    return;
  }

  removeBubble();

  bubble = document.createElement("div");
  bubble.className = "knowly-floating-bubble";
  bubble.innerHTML = `
    <div class="knowly-bubble-btn">
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
        <line x1="16" y1="13" x2="8" y2="13"></line>
        <line x1="16" y1="17" x2="8" y2="17"></line>
      </svg>
      <span>Tanya Knowly AI</span>
    </div>
  `;

  const rect = selection.getRangeAt(0).getBoundingClientRect();
  bubble.style.left = `${window.scrollX + rect.left + rect.width / 2}px`;
  bubble.style.top = `${window.scrollY + rect.top - 38}px`;

  bubble.addEventListener("mousedown", (ev) => {
    ev.stopPropagation();
    window.open(`https://www.knowly-ai.my.id?prompt=${encodeURIComponent(selectedText)}`, "_blank");
    removeBubble();
  });

  document.body.appendChild(bubble);
});

document.addEventListener("mousedown", (e) => {
  if (bubble && !bubble.contains(e.target)) {
    removeBubble();
  }
});

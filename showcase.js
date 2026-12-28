document.addEventListener("DOMContentLoaded", () => {
  const printBtn = document.getElementById("btn-print-showcase");
  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }
});

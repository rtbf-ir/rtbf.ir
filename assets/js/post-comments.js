const comments = document.querySelector(".post-comments");
const loadButton = comments.querySelector("button");
const status = comments.querySelector(".post-comments-status");
const thread = document.getElementById("disqus_thread");

loadButton.addEventListener("click", () => {
  if (loadButton.getAttribute("aria-disabled") === "true") return;

  loadButton.setAttribute("aria-disabled", "true");
  status.textContent = "در حال بارگذاری دیدگاه‌ها…";

  window.disqus_config = function () {
    this.page.url = comments.dataset.disqusUrl;
    this.page.identifier = Number(comments.dataset.disqusIdentifier);
  };

  const script = document.createElement("script");
  script.src = "https://rtbf-ir.disqus.com/embed.js";
  script.dataset.timestamp = Date.now();

  script.addEventListener("load", () => {
    status.textContent = "";
    if (document.activeElement === loadButton) thread.focus();
    loadButton.hidden = true;
  }, { once: true });

  script.addEventListener("error", () => {
    script.remove();
    loadButton.removeAttribute("aria-disabled");
    loadButton.querySelector(".post-comments-button-text").textContent = "تلاش دوباره";
    status.textContent = "دیدگاه‌ها بارگذاری نشدند. دوباره تلاش کنید.";
  }, { once: true });

  document.head.append(script);
});

loadButton.hidden = false;

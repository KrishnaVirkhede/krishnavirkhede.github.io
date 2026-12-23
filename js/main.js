const FALLBACK_PROJECTS = [
  {
    title: "Faculty Portfolio",
    slug: "faculty-portfolio",
    status: "Live",
    shortDescription: "Academic portfolio for Prof. Sneha Bankar.",
    liveUrl: "https://snehabankar.dypcoeifaculty.in/",
    repoUrl: "",
    techStack: []
  },
  {
    title: "Vedkarya",
    slug: "vedkarya",
    status: "Live",
    shortDescription:
      "Marathi website for a Vedic puja and astrology service with a booking form.",
    liveUrl: "https://vedkarya.com/",
    repoUrl: "",
    techStack: []
  },
  {
    title: "KirayaKalesh",
    slug: "kirayakalesh",
    status: "In Progress",
    shortDescription: "Multiplayer property-trading web game.",
    liveUrl: "",
    repoUrl: "https://github.com/KrishnaVirkhede/KirayaKalesh",
    techStack: []
  },
  {
    title: "Comm-Trace AI",
    slug: "comm-trace-ai",
    status: "In Progress",
    shortDescription: "AI-powered digital forensics intelligence platform.",
    liveUrl: "",
    repoUrl: "",
    techStack: []
  }
];

let allProjects = [];
let activeProjectFilter = "all";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function initNavigation() {
  const navToggle = document.getElementById("navToggle");
  const primaryNav = document.getElementById("primaryNav");
  if (!navToggle || !primaryNav) return;

  navToggle.addEventListener("click", () => {
    const isOpen = primaryNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  primaryNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      primaryNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  // Active nav highlight on scroll
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = primaryNav.querySelectorAll("a");

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navLinks.forEach((a) => {
            a.classList.toggle("active", a.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { rootMargin: "-40% 0px -50% 0px" }
  );

  sections.forEach((sec) => sectionObserver.observe(sec));
}

function initScrollReveal() {
  const reveals = document.querySelectorAll(".reveal");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    reveals.forEach((el) => el.classList.add("visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  reveals.forEach((el) => observer.observe(el));
}

function initSkillFilters() {
  const tabs = document.querySelectorAll("[data-skill-filter]");
  const cards = document.querySelectorAll("[data-skill-category]");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const selected = tab.dataset.skillFilter;
      tabs.forEach((t) => t.classList.toggle("active", t === tab));

      cards.forEach((card) => {
        const match = selected === "all" || card.dataset.skillCategory === selected;
        card.classList.toggle("hidden", !match);
      });
    });
  });
}

function bindTiltCards() {
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (isTouch || reduced) return;

  const cards = document.querySelectorAll(".project-card");
  cards.forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const midX = rect.width / 2;
      const midY = rect.height / 2;

      const rotateY = ((x - midX) / midX) * 7;
      const rotateX = -((y - midY) / midY) * 7;

      card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(6px)`;
      card.style.setProperty("--gx", `${(x / rect.width) * 100}%`);
      card.style.setProperty("--gy", `${(y / rect.height) * 100}%`);
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "rotateX(0deg) rotateY(0deg) translateZ(0)";
    });
  });
}

function renderProjects() {
  const grid = document.getElementById("projectsGrid");
  if (!grid) return;

  const filtered =
    activeProjectFilter === "all"
      ? allProjects
      : allProjects.filter((p) => p.status === activeProjectFilter);

  if (filtered.length === 0) {
    grid.innerHTML = '<p class="section-subtitle">No projects match this filter yet.</p>';
    return;
  }

  grid.innerHTML = filtered
    .map((project) => {
      const statusClass =
        project.status === "In Progress" ? "status-progress" : "status-live";

      const techHtml =
        Array.isArray(project.techStack) && project.techStack.length > 0
          ? `<div class="project-tech">${project.techStack
              .map((t) => `<span>${escapeHtml(t)}</span>`)
              .join("")}</div>`
          : "";

      const liveBtn = project.liveUrl
        ? `<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">Live Site</a>`
        : "";

      const repoBtn = project.repoUrl
        ? `<a href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost">GitHub</a>`
        : "";

      return `
        <article class="project-card">
          <div class="project-glare" aria-hidden="true"></div>
          <div>
            <div class="project-top">
              <h3 class="project-title">${escapeHtml(project.title)}</h3>
              <span class="status-badge ${statusClass}">${escapeHtml(project.status)}</span>
            </div>
            <p class="project-desc">${escapeHtml(project.shortDescription)}</p>
            ${techHtml}
          </div>
          <div class="project-actions">
            <a href="./project.html?slug=${encodeURIComponent(project.slug)}" class="btn btn-secondary" style="padding: 8px 14px; font-size: 0.85rem;">
              View Details
            </a>
            ${liveBtn}
            ${repoBtn}
          </div>
        </article>
      `;
    })
    .join("");

  bindTiltCards();
}

async function loadProjects() {
  const tabs = document.querySelectorAll("[data-project-filter]");
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeProjectFilter = tab.dataset.projectFilter;
      tabs.forEach((t) => t.classList.toggle("active", t === tab));
      renderProjects();
    });
  });

  try {
    const res = await fetch("/api/projects");
    if (!res.ok) throw new Error("Failed to fetch projects");
    const data = await res.json();
    allProjects = Array.isArray(data.projects) && data.projects.length > 0
      ? data.projects
      : FALLBACK_PROJECTS;
  } catch {
    allProjects = FALLBACK_PROJECTS;
  }

  renderProjects();
}

function initContactForm() {
  const form = document.getElementById("contactForm");
  const feedback = document.getElementById("contactFeedback");
  const submitBtn = document.getElementById("contactSubmitBtn");
  if (!form || !feedback || !submitBtn) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedback.textContent = "";
    feedback.className = "form-feedback";

    const payload = {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      subject: form.subject.value.trim() || "Portfolio Inquiry",
      message: form.message.value.trim()
    };

    if (payload.name.length < 2) {
      feedback.textContent = "Please enter your name (at least 2 characters).";
      feedback.classList.add("error");
      return;
    }

    if (payload.message.length < 10) {
      feedback.textContent = "Please write a message of at least 10 characters.";
      feedback.classList.add("error");
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Sending...";

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      if (!res.ok) {
        const detailMsg = data.details?.[0]?.message || data.error || "Could not send message.";
        throw new Error(detailMsg);
      }

      feedback.textContent = data.message || "Message sent successfully!";
      feedback.classList.add("success");
      form.reset();
    } catch (err) {
      feedback.textContent = err.message;
      feedback.classList.add("error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Send Message";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initNavigation();
  initScrollReveal();
  initSkillFilters();
  loadProjects();
  initContactForm();
});


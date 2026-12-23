const container = document.getElementById("projectDetailContainer");
const yearEl = document.getElementById("currentYear");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getSlugFromUrl() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("slug")) return params.get("slug");
  const parts = window.location.pathname.split("/").filter(Boolean);
  return parts[parts.length - 1] || "";
}

async function loadProjectDetail() {
  const slug = getSlugFromUrl();
  if (!slug || slug === "project.html") {
    container.innerHTML = `
      <h1 class="detail-title">Project not specified</h1>
      <p class="detail-body">Return to the portfolio to choose a project.</p>
      <a href="/#projects" class="btn btn-primary">Browse Projects</a>
    `;
    return;
  }

  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`);
    if (!res.ok) throw new Error("Project not found");
    const { project } = await res.json();

    document.title = `${project.title} | Krishna Virkhede`;

    const statusClass =
      project.status === "In Progress" ? "status-progress" : "status-live";

    const techBlock =
      Array.isArray(project.techStack) && project.techStack.length > 0
        ? `
          <div class="detail-meta-block">
            <h2>Technologies</h2>
            <ul class="tag-list">
              ${project.techStack.map((t) => `<li class="tag">${escapeHtml(t)}</li>`).join("")}
            </ul>
          </div>
        `
        : "";

    const links = [];
    if (project.liveUrl) {
      links.push(
        `<a href="${escapeHtml(project.liveUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Visit Live Website</a>`
      );
    }
    if (project.repoUrl) {
      links.push(
        `<a href="${escapeHtml(project.repoUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">View GitHub Repository</a>`
      );
    }

    container.innerHTML = `
      <div class="detail-header">
        <h1 class="detail-title">${escapeHtml(project.title)}</h1>
        <span class="status-badge ${statusClass}">${escapeHtml(project.status)}</span>
      </div>

      <p class="detail-body">${escapeHtml(project.fullDescription || project.shortDescription)}</p>

      ${techBlock}

      <div style="display: flex; flex-wrap: wrap; gap: 14px;">
        ${links.join("")}
        <a href="/#contact" class="btn btn-ghost">Discuss this project</a>
      </div>
    `;
  } catch {
    container.innerHTML = `
      <h1 class="detail-title">Project Not Found</h1>
      <p class="detail-body">The requested project could not be found or may have been removed.</p>
      <a href="/#projects" class="btn btn-primary">Back to Projects</a>
    `;
  }
}

loadProjectDetail();

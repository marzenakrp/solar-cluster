document.addEventListener("DOMContentLoaded", () => {
  setActiveNav();
  initCopyButtons();
  initMobileMenu();
  initFaqAccordions();
  buildToc();
  loadNodesTable();
});

/* ── Active nav highlighting ─────────────────────────── */
const NAV_GROUPS = {
  intro: ["intro", "account"],
  nodes: ["nodes", "monitoring"],
  jupyter: ["jupyter", "vscode", "tmux", "cheatsheet", "cuda"],
};

function setActiveNav() {
  const page = document.body.dataset.page;
  if (!page) return;

  document.querySelectorAll("[data-nav]").forEach((link) => {
    const nav = link.dataset.nav;
    const group = NAV_GROUPS[nav];
    if (nav === page || (group && group.includes(page))) {
      link.classList.add("active");
    }
  });
}

/* ── Copy-to-clipboard on code blocks ────────────────── */
function initCopyButtons() {
  document.querySelectorAll(".code-block").forEach((block) => {
    const pre = block.querySelector("pre");
    if (!pre) return;

    const btn = document.createElement("button");
    btn.className = "copy-btn";
    btn.setAttribute("aria-label", "Copy code");
    btn.innerHTML = '<span class="material-symbols-outlined">content_copy</span>';

    btn.addEventListener("click", () => {
      navigator.clipboard.writeText(pre.textContent.trim()).then(() => {
        btn.classList.add("copied");
        btn.innerHTML = '<span class="material-symbols-outlined">check</span>';
        setTimeout(() => {
          btn.classList.remove("copied");
          btn.innerHTML = '<span class="material-symbols-outlined">content_copy</span>';
        }, 1800);
      });
    });

    block.appendChild(btn);
  });
}

/* ── Mobile sidebar toggle ───────────────────────────── */
function initMobileMenu() {
  const toggle = document.querySelector(".mobile-toggle");
  const sidebar = document.querySelector(".sidebar");
  const overlay = document.querySelector(".sidebar-overlay");
  if (!toggle || !sidebar) return;

  const close = () => {
    sidebar.classList.remove("open");
    if (overlay) overlay.classList.remove("open");
  };

  toggle.addEventListener("click", () => {
    const open = sidebar.classList.toggle("open");
    if (overlay) overlay.classList.toggle("open", open);
  });

  if (overlay) overlay.addEventListener("click", close);
}

/* ── FAQ accordion ───────────────────────────────────── */
function initFaqAccordions() {
  document.querySelectorAll(".faq-question").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const answer = item.querySelector(".faq-answer");
      const inner = answer.querySelector(".faq-answer-inner");
      const isOpen = item.classList.contains("open");

      document.querySelectorAll(".faq-item.open").forEach((other) => {
        if (other !== item) {
          other.classList.remove("open");
          other.querySelector(".faq-answer").style.maxHeight = "0";
        }
      });

      if (isOpen) {
        item.classList.remove("open");
        answer.style.maxHeight = "0";
      } else {
        item.classList.add("open");
        answer.style.maxHeight = inner.scrollHeight + "px";
      }
    });
  });
}

/* ── Auto-generate table of contents ─────────────────── */
function buildToc() {
  const tocList = document.getElementById("toc-list");
  if (!tocList) return;

  const headings = document.querySelectorAll(".doc-section h2[id]");
  if (headings.length === 0) {
    const tocSection = tocList.closest(".sidebar-toc");
    if (tocSection) tocSection.style.display = "none";
    return;
  }

  headings.forEach((h) => {
    const li = document.createElement("li");
    const a = document.createElement("a");
    a.href = "#" + h.id;
    a.textContent = h.textContent;
    li.appendChild(a);
    tocList.appendChild(li);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          tocList.querySelectorAll("a").forEach((a) => a.classList.remove("toc-active"));
          const active = tocList.querySelector(`a[href="#${entry.target.id}"]`);
          if (active) active.classList.add("toc-active");
        }
      });
    },
    { rootMargin: "-80px 0px -60% 0px" }
  );

  headings.forEach((h) => observer.observe(h));
}

/* ── Nodes table (CSV) ───────────────────────────────── */
function parseCsvLine(line) {
  const values = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i++;
      continue;
    }
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (ch === "," && !inQuotes) { values.push(current.trim()); current = ""; continue; }
    current += ch;
  }
  values.push(current.trim());
  return values;
}

async function loadNodesTable() {
  const host = document.getElementById("nodes-table");
  if (!host) return;

  try {
    const res = await fetch("../Solar%20Cluster%20-%20Nodes.csv");
    const text = await res.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 4) throw new Error("Insufficient rows");

    const rows = [];
    for (let i = 3; i < lines.length; i++) {
      const line = lines[i];
      if (/^,\s*,\s*,/.test(line)) break;
      const c = parseCsvLine(line);
      const node = c[1];
      if (!node) continue;
      rows.push({
        node: `cs-${node}`,
        ram: c[4] || "-",
        gpuType: c[5] || "None",
        gpuCount: c[6] || "0",
        vramPerGpu: c[7] || "-",
        totalVram: c[8] || "-",
        cpuCores: c[9] || "-",
        contributor: c[10] || "-",
        configured: c[13] || "NO",
        notes: c[14] || "",
      });
    }

    renderNodes(rows);
    buildGpuFilter(rows);
    setupFilters(rows);
  } catch {
    host.innerHTML = "<p>Could not load node data.</p>";
  }
}

function renderNodes(rows) {
  const tbody = document.querySelector("#nodes-table tbody");
  if (!tbody) return;
  tbody.innerHTML = rows
    .map((r) => {
      const badge = r.configured === "YES"
        ? '<span class="status-badge ready">Ready</span>'
        : '<span class="status-badge limited">Limited</span>';
      return `<tr>
        <td><strong>${r.node}</strong></td>
        <td>${r.gpuType}</td>
        <td>${r.gpuCount}</td>
        <td>${r.vramPerGpu}</td>
        <td>${r.cpuCores}</td>
        <td>${r.ram}</td>
        <td>${r.contributor}</td>
        <td>${badge}</td>
        <td>${r.notes || "-"}</td>
      </tr>`;
    })
    .join("");
}

function buildGpuFilter(rows) {
  const sel = document.getElementById("gpu-filter");
  if (!sel) return;
  const types = [...new Set(rows.map((r) => r.gpuType))].sort();
  sel.innerHTML =
    '<option value="all">All GPU types</option>' +
    types.map((t) => `<option value="${t}">${t}</option>`).join("");
}

function setupFilters(allRows) {
  const search = document.getElementById("node-search");
  const gpu = document.getElementById("gpu-filter");
  if (!search || !gpu) return;

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    const g = gpu.value;
    renderNodes(
      allRows.filter(
        (r) => r.node.toLowerCase().includes(q) && (g === "all" || r.gpuType === g)
      )
    );
  };

  search.addEventListener("input", apply);
  gpu.addEventListener("change", apply);
}

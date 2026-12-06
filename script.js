document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initSearch();
  setActiveNav();
  initCopyButtons();
  initMobileMenu();
  initFaqAccordions();
  initLabCards();
  buildToc();
  loadNodesTable();
});

/* ── Dark mode ─────────────────────────────────────── */
function initTheme() {
  const saved = localStorage.getItem("solar-theme");
  if (saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
    document.documentElement.classList.add("dark");
  }
  updateThemeIcons();

  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const isDark = document.documentElement.classList.toggle("dark");
      localStorage.setItem("solar-theme", isDark ? "dark" : "light");
      updateThemeIcons();
    });
  });
}

function updateThemeIcons() {
  const isDark = document.documentElement.classList.contains("dark");
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.querySelector(".material-symbols-outlined").textContent = isDark ? "light_mode" : "dark_mode";
    btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  });
}

/* ── Client-side search ────────────────────────────── */
const SEARCH_INDEX = [
  { title: "Introduction", section: "Getting Started", keywords: "introduction overview cluster head node cs-star2 saturn ssh workflow etiquette beegfs", href: "introduction.html" },
  { title: "Request Account", section: "Getting Started", keywords: "account access checklist sfu slack lab admin login ssh credentials apex delta schulte mpcs theia nl", href: "account-access.html" },
  { title: "Slurm Guide", section: "Running Jobs", keywords: "slurm salloc sbatch srun squeue sinfo scancel sacct interactive batch job gpu partition cs-gpu-research debug short long priority preemption requeue job_submit multi-gpu ddp distributed gres slurm_tmpdir", href: "slurm.html" },
  { title: "Nodes", section: "Running Jobs", keywords: "nodes venus bd-01 gpu1 gpu3 a100 a40 l40s rtx_a5000 a6000 2080_ti quadro_rtx_6000 rtx_6000_ada blackwell rtx_pro_6000 titan_x hardware inventory gres", href: "nodes.html" },
  { title: "Monitoring", section: "Running Jobs", keywords: "monitoring grafana gpu utilization dashboard nvidia-smi sacct sinfo squeue", href: "monitoring.html" },
  { title: "Storage & Software", section: "Environment", keywords: "storage home beegfs project datasets localscratch slurm_tmpdir xdg_cache_home quota rsync scp transfer conda miniconda pip environment python pytorch module avail cvmfs singularity cedar fir drac globus nfs file transfer compute canada", href: "storage-software.html" },
  { title: "CUDA & GPU Drivers", section: "Environment", keywords: "cuda nvidia driver 580 595 gpu architecture compute capability blackwell sm120 ada ampere turing pascal mixed precision bf16 fp16 fp8 pytorch tensorflow nvcc module load", href: "cuda.html" },
  { title: "Jupyter Notebooks", section: "Guides", keywords: "jupyter notebook lab ssh tunnel port forward gpu browser", href: "jupyter.html" },
  { title: "VSCode Remote SSH", section: "Guides", keywords: "vscode visual studio code remote ssh config proxyjump extension cs-venus", href: "vscode.html" },
  { title: "tmux & Screen", section: "Guides", keywords: "tmux screen terminal multiplexer session detach attach pane window", href: "tmux.html" },
  { title: "Quick Reference", section: "Guides", keywords: "cheatsheet cheat sheet quick reference commands template sbatch salloc gpu gres partition storage", href: "cheatsheet.html" },
  { title: "FAQ & Troubleshooting", section: "Help", keywords: "faq frequently asked questions troubleshooting out of memory oom error cancelled job preemption requeue gres pending help rsync scp cedar fir globus transfer sacct", href: "faq.html" },
  { title: "Admin Guide", section: "Administration", keywords: "admin administrator sacctmgr scontrol slurm config configless dynamic nodeset job_submit.lua prolog node drain resume add user group account ansible cgroups deployment puppet github pages", href: "admin.html" },
];

function initSearch() {
  const overlay = document.querySelector(".search-overlay");
  const toggles = document.querySelectorAll(".search-toggle");
  if (!overlay) return;

  const input = overlay.querySelector(".search-input");
  const results = overlay.querySelector(".search-results");

  const isInPages = window.location.pathname.includes("/pages/");
  const prefix = isInPages ? "./" : "./pages/";

  const open = () => {
    overlay.classList.add("open");
    input.value = "";
    results.innerHTML = "";
    results.classList.remove("no-match");
    setTimeout(() => input.focus(), 50);
  };

  const close = () => {
    overlay.classList.remove("open");
  };

  toggles.forEach((btn) => btn.addEventListener("click", open));
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  overlay.querySelector(".search-esc")?.addEventListener("click", close);

  document.addEventListener("keydown", (e) => {
    if ((e.key === "/" || (e.key === "k" && (e.metaKey || e.ctrlKey))) && !overlay.classList.contains("open")) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      open();
    }
    if (e.key === "Escape" && overlay.classList.contains("open")) close();
  });

  let activeIdx = -1;

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    if (!q) {
      results.innerHTML = "";
      results.classList.remove("no-match");
      activeIdx = -1;
      return;
    }

    const tokens = q.split(/\s+/);
    const matches = SEARCH_INDEX.filter((item) => {
      const haystack = (item.title + " " + item.keywords + " " + item.section).toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });

    if (matches.length === 0) {
      results.innerHTML = "";
      results.classList.add("no-match");
      activeIdx = -1;
      return;
    }

    results.classList.remove("no-match");
    results.innerHTML = matches
      .map((m, i) => {
        let title = m.title;
        tokens.forEach((t) => {
          const re = new RegExp(`(${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
          title = title.replace(re, "<mark>$1</mark>");
        });
        return `<a class="search-result${i === 0 ? " active" : ""}" href="${prefix}${m.href}">
          <div class="search-result-title">${title}</div>
          <div class="search-result-section">${m.section}</div>
        </a>`;
      })
      .join("");
    activeIdx = 0;
  });

  input.addEventListener("keydown", (e) => {
    const items = results.querySelectorAll(".search-result");
    if (!items.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = Math.min(activeIdx + 1, items.length - 1);
      items.forEach((el, i) => el.classList.toggle("active", i === activeIdx));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = Math.max(activeIdx - 1, 0);
      items.forEach((el, i) => el.classList.toggle("active", i === activeIdx));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const active = items[activeIdx];
      if (active) window.location.href = active.href;
    }
  });
}

/* ── Active nav highlighting ───────────────────────── */
const NAV_GROUPS = {
  intro: ["intro", "account"],
  nodes: ["nodes", "monitoring"],
  jupyter: ["jupyter", "vscode", "tmux", "cheatsheet", "cuda"],
};

function setActiveNav() {
  const page = document.body.dataset.page;
  if (!page) return;

  document.querySelectorAll(".header-nav [data-nav]").forEach((link) => {
    const nav = link.dataset.nav;
    const group = NAV_GROUPS[nav];
    if (nav === page || (group && group.includes(page))) {
      link.classList.add("active");
    }
  });

  document.querySelectorAll(".sidebar-links [data-nav]").forEach((link) => {
    if (link.dataset.nav === page) link.classList.add("active");
  });
}

/* ── Copy-to-clipboard on code blocks ──────────────── */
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

/* ── Mobile sidebar toggle ─────────────────────────── */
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

/* ── FAQ accordion ─────────────────────────────────── */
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

/* ── Lab flip cards ────────────────────────────────── */
function initLabCards() {
  document.querySelectorAll(".lab-card").forEach((card) => {
    const toggle = () => card.classList.toggle("flipped");
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });
}

/* ── Auto-generate table of contents ───────────────── */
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

/* ── Nodes table (CSV) ─────────────────────────────── */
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
    if (lines.length < 3) throw new Error("Insufficient rows");

    const rows = [];
    for (let i = 2; i < lines.length; i++) {
      const line = lines[i];
      if (/^,\s*,\s*,/.test(line)) break;
      const c = parseCsvLine(line);
      const rawNode = c[1];
      if (!rawNode) continue;
      const nodeName = rawNode.startsWith("cs-") || rawNode.includes("(") ? rawNode : `cs-${rawNode}`;
      rows.push({
        node: nodeName,
        ram: c[4] || "-",
        gpuType: c[5] || "None",
        gpuCount: c[6] || "0",
        vramPerGpu: c[7] || "-",
        totalVram: c[8] || "-",
        cpuCores: c[9] || "-",
        contributor: c[10] || "-",
        configured: (c[13] || "NO").toUpperCase(),
        notes: c[14] || "",
        gres: c[15] || "",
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
      let badge;
      if (r.configured === "YES") {
        badge = '<span class="status-badge ready">Ready</span>';
      } else if (r.configured === "OFFLINE") {
        badge = '<span class="status-badge offline">Offline</span>';
      } else {
        badge = '<span class="status-badge limited">Not in Slurm</span>';
      }
      const gresCell = r.gres ? `<code>${r.gres}</code>` : "-";
      return `<tr>
        <td><strong>${r.node}</strong></td>
        <td>${r.gpuType}</td>
        <td>${gresCell}</td>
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
        (r) =>
          (r.node.toLowerCase().includes(q) ||
            r.contributor.toLowerCase().includes(q) ||
            r.gres.toLowerCase().includes(q)) &&
          (g === "all" || r.gpuType === g)
      )
    );
  };

  search.addEventListener("input", apply);
  gpu.addEventListener("change", apply);
}

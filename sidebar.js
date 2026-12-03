(function () {
  "use strict";

  //
  const SIDEBAR_ICONS = {
    brand: '<path d="M12 3l2.2 6.8H21l-5.5 4 2.1 6.7L12 16.4 6.4 20.5 8.5 13 3 9.8h6.8L12 3z"/>',
    dashboard: '<path d="M4 13h6V4H4v9zm10 7h6v-9h-6v9zM4 20h6v-3H4v3zm10-10h6V4h-6v6z"/>',
    crm: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm12 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    project: '<path d="M4 7h16v13H4zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M4 12h16M10 12v2h4v-2"/>',
    finance: '<path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z M16 14h.01 M20 7V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2"/>',
    marketing: '<path d="M3 11v2a2 2 0 0 0 2 2h2l4 6h2l-2.5-6H19a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2H10L5 6v5z"/>',
    bot: '<path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2zM9 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm6 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    plug: '<path d="M8 12l4-4m-6 8 4-4m6-8v4m0 0h4m-4 0a5 5 0 0 1-5 5H9a5 5 0 0 0 0 10h4"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    settings: '<path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    chevron: '<polyline points="9 18 15 12 9 6"></polyline>',
    hr: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  };

  function svg(name, className = "") {
    const p = SIDEBAR_ICONS[name] || "";
    return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  }

  // Detect current directory context
  function getPathPrefix() {
    const p = window.location.pathname.toLowerCase().replace(/\\/g, "/");
    if (p.includes("/mp/vanilla/")) {
      return "../../";
    }
    if (p.includes("/crm/") || p.includes("/finance/") || p.includes("/marketing/") || p.includes("/project/") || p.includes("/hr/") || p.includes("/mp/")) {
      return "../";
    }
    return "";
  }

  // Determine current active module and subpage from URL/DOM
  function detectCurrentContext() {
    // Only proceed if authenticated
    if (typeof window.AstaAuth !== "undefined" && !window.AstaAuth.getUser()) {
      return;
    }

    const p = window.location.pathname.toLowerCase().replace(/\\/g, "/");
    const hash = (window.location.hash || "").replace("#", "");

    let activeModule = "dashboard";
    let activeSubpage = "";

    if (p.includes("crm.html") || p.includes("/crm/")) {
      activeModule = "crm";
      activeSubpage = hash || "dashboard";
    } else if (p.includes("forge pm.html") || p.includes("/project/") || p.includes("/mp/")) {
      activeModule = "project";
      activeSubpage = hash || "project";
    } else if (p.includes("/finance/") || p.includes("finance.html")) {
      activeModule = "finance";
      activeSubpage = hash || "dashboard";
    } else if (p.includes("marketing.html") || p.includes("/marketing/")) {
      activeModule = "marketing";
      activeSubpage = hash || "marketing-ops";
    } else if (p.includes("hr.html") || p.includes("/hr/")) {
      activeModule = "hr";
      activeSubpage = hash || "beranda";
    } else {
      // In Root index.html
      activeModule = hash && ["aikanban", "analytics", "integrations", "rbac", "settings"].includes(hash) ? hash : "dashboard";
      activeSubpage = hash || "dashboard";
    }

    return { activeModule, activeSubpage };
  }

  // Master Render Function
  window.renderDynamicSidebar = function (config = {}) {
    const context = detectCurrentContext();
    const hash = (window.location.hash || "").replace("#", "");
    const activeModule = config.activePage || context.activeModule;
    const activeSubpage = activeModule === context.activeModule && hash ? hash : config.activeSubpage || context.activeSubpage;
    const prefix = getPathPrefix();

    // Get current auth session if available
    let sessionUser = {
      name: 'Aldyana (Admin)',
      role: 'Super Admin',
      avatar: 'AL'
    };
    if (window.AstaAuth && typeof window.AstaAuth.getUser === "function") {
      const u = window.AstaAuth.getUser();
      if (u) {
        sessionUser = {
          name: u.name || sessionUser.name,
          role: u.role || sessionUser.role,
          avatar: u.avatar || sessionUser.avatar,
        };
      }
    }

    const sidebarHtml = `
      <aside class="sidebar" id="sidebar">
        <!-- Brand Header -->
        <a href="${prefix}index.html#dashboard" class="brand" data-nav="dashboard" data-module="dashboard">
          <div class="brand-mark">
            ${svg("brand")}
          </div>
          <div class="brand-info">
            <h1>ASTACODE ERP</h1>
            <p>Enterprise Operations Platform</p>
          </div>
        </a>

        <!-- Section: Workspace -->
        <div class="nav-label">Workspace</div>
        <nav class="nav" id="sidebar-nav-workspace">
          <!-- 0. Executive Dashboard -->
          <a href="${prefix}index.html#dashboard" class="nav-btn ${activeModule === "dashboard" ? "active" : ""}" data-nav="dashboard" data-module="dashboard">
            ${svg("dashboard")}
            <span>Executive Dashboard</span>
          </a>

          <!-- 1. CRM Module (Accordion) -->
          <div class="nav-group ${activeModule === "crm" ? "open" : ""}" id="crmNavGroup" data-module-group="crm">
            <button type="button" class="nav-btn nav-parent-btn ${activeModule === "crm" ? "active" : ""}" id="crmParentToggle" onclick="window.toggleModuleAccordion('crmNavGroup', event)">
              <div class="nav-left">
                ${svg("crm")}
                <span>CRM Module</span>
              </div>
              ${svg("chevron", "nav-chevron")}
            </button>
            <div class="nav-sub" id="crmSubNav">
              <div class="nav-sub-group-title">CRM & Penjualan</div>
              <a href="${prefix}crm/crm.html#pipeline" class="nav-sub-btn ${activeModule === "crm" && (activeSubpage === "pipeline" || !activeSubpage) ? "active" : ""}" data-module="crm" data-sub="pipeline" onclick="window.navigateToModuleSubpage('crm', 'pipeline', '${prefix}crm/crm.html#pipeline', event)">
                <span class="nav-sub-dot"></span>
                <span>Sales Pipeline</span>
              </a>
              <a href="${prefix}crm/crm.html#customers" class="nav-sub-btn ${activeModule === "crm" && activeSubpage === "customers" ? "active" : ""}" data-module="crm" data-sub="customers" onclick="window.navigateToModuleSubpage('crm', 'customers', '${prefix}crm/crm.html#customers', event)">
                <span class="nav-sub-dot"></span>
                <span>Master Customer</span>
              </a>
              <div class="nav-sub-group-title">ERP & Delivery</div>
              <a href="${prefix}crm/crm.html#projects" class="nav-sub-btn ${activeModule === "crm" && activeSubpage === "projects" ? "active" : ""}" data-module="crm" data-sub="projects" onclick="window.navigateToModuleSubpage('crm', 'projects', '${prefix}crm/crm.html#projects', event)">
                <span class="nav-sub-dot"></span>
                <span>Proyek & Delivery</span>
              </a>
              <div class="nav-sub-group-title">Kontrak & Keuangan</div>
              <a href="${prefix}crm/crm.html#finance_top" class="nav-sub-btn ${activeModule === "crm" && activeSubpage === "finance_top" ? "active" : ""}" data-module="crm" data-sub="finance_top" onclick="window.navigateToModuleSubpage('crm', 'finance_top', '${prefix}crm/crm.html#finance_top', event)">
                <span class="nav-sub-dot"></span>
                <span>Invoice & Setting TOP</span>
              </a>
              <a href="${prefix}crm/crm.html#contracts_legal" class="nav-sub-btn ${activeModule === "crm" && activeSubpage === "contracts_legal" ? "active" : ""}" data-module="crm" data-sub="contracts_legal" onclick="window.navigateToModuleSubpage('crm', 'contracts_legal', '${prefix}crm/crm.html#contracts_legal', event)">
                <span class="nav-sub-dot"></span>
                <span>Kontrak & Legalitas</span>
              </a>
              <div class="nav-sub-group-title">Client Care & AI</div>
              <a href="${prefix}crm/crm.html#client_care" class="nav-sub-btn ${activeModule === "crm" && activeSubpage === "client_care" ? "active" : ""}" data-module="crm" data-sub="client_care" onclick="window.navigateToModuleSubpage('crm', 'client_care', '${prefix}crm/crm.html#client_care', event)">
                <span class="nav-sub-dot"></span>
                <span>WhatsApp Client Care</span>
              </a>
              <div class="nav-sub-group-title">Eksekutif</div>
              <a href="${prefix}crm/crm.html#reports" class="nav-sub-btn ${activeModule === "crm" && activeSubpage === "reports" ? "active" : ""}" data-module="crm" data-sub="reports" onclick="window.navigateToModuleSubpage('crm', 'reports', '${prefix}crm/crm.html#reports', event)">
                <span class="nav-sub-dot"></span>
                <span>Laporan & Analytics</span>
              </a>
            </div>
          </div>

           <!-- 2. Project Management (Forge PM) (Accordion) -->
          <div class="nav-group ${activeModule === "project" ? "open" : ""}" id="projectNavGroup" data-module-group="project">
            <button type="button" class="nav-btn nav-parent-btn ${activeModule === "project" ? "active" : ""}" id="projectParentToggle" onclick="window.toggleModuleAccordion('projectNavGroup', event)">
              <div class="nav-left">
                ${svg("project")}
                <span>Management Project</span>
              </div>
              ${svg("chevron", "nav-chevron")}
            </button>
            <div class="nav-sub" id="projectSubNav">
              <div class="nav-sub-group-title">Perencanaan</div>
              <a href="${prefix}MP/vanilla/index.html#project" class="nav-sub-btn ${activeModule === "project" && (activeSubpage === "project" || activeSubpage === "dashboard" || !activeSubpage) ? "active" : ""}" data-module="project" data-sub="project" onclick="window.navigateToModuleSubpage('project', 'project', '${prefix}MP/vanilla/index.html#project', event)">
                <span class="nav-sub-dot"></span>
                <span>Project</span>
              </a>
              <div class="nav-sub-group-title">Pengembangan & AI</div>
              <a href="${prefix}MP/vanilla/index.html#ai_hub" class="nav-sub-btn ${activeModule === "project" && (activeSubpage === "ai_hub" || activeSubpage === "automation") ? "active" : ""}" data-module="project" data-sub="ai_hub" onclick="window.navigateToModuleSubpage('project', 'ai_hub', '${prefix}MP/vanilla/index.html#ai_hub', event)">
                <span class="nav-sub-dot"></span>
                <span>Otomasi Fix Bug AI</span>
                <span class="nav-badge-accent">AI</span>
              </a>
              <a href="${prefix}MP/vanilla/index.html#github" class="nav-sub-btn ${activeModule === "project" && activeSubpage === "github" ? "active" : ""}" data-module="project" data-sub="github" onclick="window.navigateToModuleSubpage('project', 'github', '${prefix}MP/vanilla/index.html#github', event)">
                <span class="nav-sub-dot"></span>
                <span>GitHub </span>
              </a>
              <div class="nav-sub-group-title">Operasional & Bisnis</div>
              <a href="${prefix}MP/vanilla/index.html#client" class="nav-sub-btn ${activeModule === "project" && (activeSubpage === "client" || activeSubpage === "handover") ? "active" : ""}" data-module="project" data-sub="client" onclick="window.navigateToModuleSubpage('project', 'client', '${prefix}MP/vanilla/index.html#client', event)">
                <span class="nav-sub-dot"></span>
                <span>Service Desk / Klien</span>
              </a>
              <a href="${prefix}MP/vanilla/index.html#team" class="nav-sub-btn ${activeModule === "project" && (activeSubpage === "team" || activeSubpage === "timesheet") ? "active" : ""}" data-module="project" data-sub="team" onclick="window.navigateToModuleSubpage('project', 'team', '${prefix}MP/vanilla/index.html#team', event)">
                <span class="nav-sub-dot"></span>
                <span>Management Team</span>
              </a>
              <a href="${prefix}MP/vanilla/index.html#crm" class="nav-sub-btn ${activeModule === "project" && activeSubpage === "crm" ? "active" : ""}" data-module="project" data-sub="crm" onclick="window.navigateToModuleSubpage('project', 'crm', '${prefix}MP/vanilla/index.html#crm', event)">
                <span class="nav-sub-dot"></span>
                <span>CRM Deals Won</span>
              </a>
            </div>
          </div>

          <!-- 3. Finance V3 Module (Accordion) -->
          <div class="nav-group ${activeModule === "finance" ? "open" : ""}" id="financeNavGroup" data-module-group="finance">
            <button type="button" class="nav-btn nav-parent-btn ${activeModule === "finance" ? "active" : ""}" id="financeParentToggle" onclick="window.toggleModuleAccordion('financeNavGroup', event)">
              <div class="nav-left">
                ${svg("finance")}
                <span>Finance & AR/AP</span>
              </div>
              ${svg("chevron", "nav-chevron")}
            </button>
            <div class="nav-sub" id="financeSubNav">
              <a href="${prefix}finance/index.html#dashboard" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "dashboard" || activeSubpage === "view-dashboard" || !activeSubpage) ? "active" : ""}" data-module="finance" data-sub="dashboard" onclick="window.navigateToModuleSubpage('finance', 'dashboard', '${prefix}finance/index.html#dashboard', event)">
                <span class="nav-sub-dot"></span>
                <span>Cash Flow Overview</span>
              </a>
              <a href="${prefix}finance/index.html#invoices" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "invoices" || activeSubpage === "view-invoices" || activeSubpage === "penagihan" || activeSubpage === "view-penagihan") ? "active" : ""}" data-module="finance" data-sub="invoices" onclick="window.navigateToModuleSubpage('finance', 'invoices', '${prefix}finance/index.html#invoices', event)">
                <span class="nav-sub-dot"></span>
                <span>Pemasukan (AR & Termin)</span>
              </a>
              <a href="${prefix}finance/index.html#messages" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "messages" || activeSubpage === "view-messages") ? "active" : ""}" data-module="finance" data-sub="messages" onclick="window.navigateToModuleSubpage('finance', 'messages', '${prefix}finance/index.html#messages', event)">
                <span class="nav-sub-dot"></span>
                <span>Pusat Pesan (Chat WA)</span>
              </a>
              <a href="${prefix}finance/index.html#expenses" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "expenses" || activeSubpage === "view-expenses" || activeSubpage === "klaim" || activeSubpage === "view-klaim") ? "active" : ""}" data-module="finance" data-sub="expenses" onclick="window.navigateToModuleSubpage('finance', 'expenses', '${prefix}finance/index.html#expenses', event)">
                <span class="nav-sub-dot"></span>
                <span>Klaim & Struk (AI OCR)</span>
              </a>
              <a href="${prefix}finance/index.html#pengeluaran" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "pengeluaran" || activeSubpage === "view-pengeluaran") ? "active" : ""}" data-module="finance" data-sub="pengeluaran" onclick="window.navigateToModuleSubpage('finance', 'pengeluaran', '${prefix}finance/index.html#pengeluaran', event)">
                <span class="nav-sub-dot"></span>
                <span>Pengeluaran</span>
              </a>
              <a href="${prefix}finance/index.html#opex" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "opex" || activeSubpage === "view-opex") ? "active" : ""}" data-module="finance" data-sub="opex" onclick="window.navigateToModuleSubpage('finance', 'opex', '${prefix}finance/index.html#opex', event)">
                <span class="nav-sub-dot"></span>
                <span>Biaya Operasional (OPEX)</span>
              </a>
              <a href="${prefix}finance/index.html#payroll" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "payroll" || activeSubpage === "view-payroll") ? "active" : ""}" data-module="finance" data-sub="payroll" onclick="window.navigateToModuleSubpage('finance', 'payroll', '${prefix}finance/index.html#payroll', event)">
                <span class="nav-sub-dot"></span>
                <span>Penggajian (Payroll)</span>
              </a>
              <a href="${prefix}finance/index.html#vendor" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "vendor" || activeSubpage === "view-vendor") ? "active" : ""}" data-module="finance" data-sub="vendor" onclick="window.navigateToModuleSubpage('finance', 'vendor', '${prefix}finance/index.html#vendor', event)">
                <span class="nav-sub-dot"></span>
                <span>Tagihan Vendor</span>
              </a>
              <a href="${prefix}finance/index.html#freelancer" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "freelancer" || activeSubpage === "view-freelancer") ? "active" : ""}" data-module="finance" data-sub="freelancer" onclick="window.navigateToModuleSubpage('finance', 'freelancer', '${prefix}finance/index.html#freelancer', event)">
                <span class="nav-sub-dot"></span>
                <span>Pembayaran Freelancer</span>
              </a>
              <a href="${prefix}finance/index.html#accounts" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "accounts" || activeSubpage === "view-accounts") ? "active" : ""}" data-module="finance" data-sub="accounts" onclick="window.navigateToModuleSubpage('finance', 'accounts', '${prefix}finance/index.html#accounts', event)">
                <span class="nav-sub-dot"></span>
                <span>Daftar Rekening & Kas</span>
              </a>
              <a href="${prefix}finance/index.html#internal-transfer" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "internal-transfer" || activeSubpage === "view-internal-transfer") ? "active" : ""}" data-module="finance" data-sub="internal-transfer" onclick="window.navigateToModuleSubpage('finance', 'internal-transfer', '${prefix}finance/index.html#internal-transfer', event)">
                <span class="nav-sub-dot"></span>
                <span>Mutasi Internal</span>
              </a>
              <a href="${prefix}finance/index.html#coa" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "coa" || activeSubpage === "view-coa" || activeSubpage === "generic" || activeSubpage === "view-generic") ? "active" : ""}" data-module="finance" data-sub="coa" onclick="window.navigateToModuleSubpage('finance', 'coa', '${prefix}finance/index.html#coa', event)">
                <span class="nav-sub-dot"></span>
                <span>Chart of Accounts (COA)</span>
              </a>
              <a href="${prefix}finance/index.html#journal" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "journal" || activeSubpage === "view-journal") ? "active" : ""}" data-module="finance" data-sub="journal" onclick="window.navigateToModuleSubpage('finance', 'journal', '${prefix}finance/index.html#journal', event)">
                <span class="nav-sub-dot"></span>
                <span>Jurnal Umum</span>
              </a>
              <a href="${prefix}finance/index.html#report-company" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "report-company" || activeSubpage === "view-report-company") ? "active" : ""}" data-module="finance" data-sub="report-company" onclick="window.navigateToModuleSubpage('finance', 'report-company', '${prefix}finance/index.html#report-company', event)">
                <span class="nav-sub-dot"></span>
                <span>Laba Rugi Perusahaan</span>
              </a>
              <a href="${prefix}finance/index.html#report-project" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "report-project" || activeSubpage === "view-report-project" || activeSubpage === "profit" || activeSubpage === "view-profit") ? "active" : ""}" data-module="finance" data-sub="report-project" onclick="window.navigateToModuleSubpage('finance', 'report-project', '${prefix}finance/index.html#report-project', event)">
                <span class="nav-sub-dot"></span>
                <span>Profitabilitas Proyek</span>
              </a>
              <a href="${prefix}finance/index.html#report-customer" class="nav-sub-btn ${activeModule === "finance" && (activeSubpage === "report-customer" || activeSubpage === "view-report-customer") ? "active" : ""}" data-module="finance" data-sub="report-customer" onclick="window.navigateToModuleSubpage('finance', 'report-customer', '${prefix}finance/index.html#report-customer', event)">
                <span class="nav-sub-dot"></span>
                <span>Laporan per Customer</span>
              </a>
            </div>
          </div>

          <!-- 4. Marketing Module (Accordion) -->
          <div class="nav-group ${activeModule === "marketing" ? "open" : ""}" id="marketingNavGroup" data-module-group="marketing">
            <button type="button" class="nav-btn nav-parent-btn ${activeModule === "marketing" ? "active" : ""}" id="marketingParentToggle" onclick="window.toggleModuleAccordion('marketingNavGroup', event)">
              <div class="nav-left">
                ${svg("marketing")}
                <span>Marketing & AI</span>
              </div>
              ${svg("chevron", "nav-chevron")}
            </button>
            <div class="nav-sub" id="marketingSubNav">
              <a href="${prefix}marketing/marketing.html#marketing-ops" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "marketing-ops" || activeSubpage === "view-marketing-ops" || !activeSubpage) ? "active" : ""}" data-module="marketing" data-sub="marketing-ops" onclick="window.navigateToModuleSubpage('marketing', 'marketing-ops', '${prefix}marketing/marketing.html#marketing-ops', event)">
                <span class="nav-sub-dot"></span>
                <span>Marketing Ops</span>
              </a>
              <a href="${prefix}marketing/marketing.html#ai-engine" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "ai-engine" || activeSubpage === "view-ai-engine") ? "active" : ""}" data-module="marketing" data-sub="ai-engine" onclick="window.navigateToModuleSubpage('marketing', 'ai-engine', '${prefix}marketing/marketing.html#ai-engine', event)">
                <span class="nav-sub-dot"></span>
                <span>AI Content Engine</span>
              </a>
              <a href="${prefix}marketing/marketing.html#kanban" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "kanban" || activeSubpage === "view-kanban") ? "active" : ""}" data-module="marketing" data-sub="kanban" onclick="window.navigateToModuleSubpage('marketing', 'kanban', '${prefix}marketing/marketing.html#kanban', event)">
                <span class="nav-sub-dot"></span>
                <span>Kanban Content AI</span>
                <span class="nav-badge-accent">Agile</span>
              </a>
              <a href="${prefix}marketing/marketing.html#approval-queue" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "approval-queue" || activeSubpage === "view-approval-queue") ? "active" : ""}" data-module="marketing" data-sub="approval-queue" onclick="window.navigateToModuleSubpage('marketing', 'approval-queue', '${prefix}marketing/marketing.html#approval-queue', event)">
                <span class="nav-sub-dot"></span>
                <span>Antrean Persetujuan</span>
              </a>
              <a href="${prefix}marketing/marketing.html#calendar" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "calendar" || activeSubpage === "view-calendar") ? "active" : ""}" data-module="marketing" data-sub="calendar" onclick="window.navigateToModuleSubpage('marketing', 'calendar', '${prefix}marketing/marketing.html#calendar', event)">
                <span class="nav-sub-dot"></span>
                <span>Content Calendar</span>
              </a>
              <a href="${prefix}marketing/marketing.html#distribution" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "distribution" || activeSubpage === "view-distribution") ? "active" : ""}" data-module="marketing" data-sub="distribution" onclick="window.navigateToModuleSubpage('marketing', 'distribution', '${prefix}marketing/marketing.html#distribution', event)">
                <span class="nav-sub-dot"></span>
                <span>Distribution Manager</span>
              </a>
              <a href="${prefix}marketing/marketing.html#asset-library" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "asset-library" || activeSubpage === "view-asset-library") ? "active" : ""}" data-module="marketing" data-sub="asset-library" onclick="window.navigateToModuleSubpage('marketing', 'asset-library', '${prefix}marketing/marketing.html#asset-library', event)">
                <span class="nav-sub-dot"></span>
                <span>Brand Asset Library</span>
              </a>
              <a href="${prefix}marketing/marketing.html#social-listening" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "social-listening" || activeSubpage === "view-social-listening") ? "active" : ""}" data-module="marketing" data-sub="social-listening" onclick="window.navigateToModuleSubpage('marketing', 'social-listening', '${prefix}marketing/marketing.html#social-listening', event)">
                <span class="nav-sub-dot"></span>
                <span>Social Listening</span>
              </a>
              <a href="${prefix}marketing/marketing.html#inbox" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "inbox" || activeSubpage === "view-inbox") ? "active" : ""}" data-module="marketing" data-sub="inbox" onclick="window.navigateToModuleSubpage('marketing', 'inbox', '${prefix}marketing/marketing.html#inbox', event)">
                <span class="nav-sub-dot"></span>
                <span>Omnichannel Inbox</span>
              </a>
              <a href="${prefix}marketing/marketing.html#content-history" class="nav-sub-btn ${activeModule === "marketing" && (activeSubpage === "content-history" || activeSubpage === "view-content-history") ? "active" : ""}" data-module="marketing" data-sub="content-history" onclick="window.navigateToModuleSubpage('marketing', 'content-history', '${prefix}marketing/marketing.html#content-history', event)">
                <span class="nav-sub-dot"></span>
                <span>Riwayat Konten</span>
              </a>
            </div>
          </div>

          <!-- 5. HR Module (Accordion) -->
          <div class="nav-group ${activeModule === "hr" ? "open" : ""}" id="hrNavGroup" data-module-group="hr">
            <button type="button" class="nav-btn nav-parent-btn ${activeModule === "hr" ? "active" : ""}" id="hrParentToggle" onclick="window.toggleModuleAccordion('hrNavGroup', event)">
              <div class="nav-left">
                ${svg("hr")}
                <span>Human Resources (SDM)</span>
              </div>
              ${svg("chevron", "nav-chevron")}
            </button>
            <div class="nav-sub" id="hrSubNav">
              <a href="${prefix}HR/hr.html#beranda" class="nav-sub-btn ${activeModule === "hr" && (activeSubpage === "beranda" || activeSubpage === "dashboard" || !activeSubpage) ? "active" : ""}" data-module="hr" data-sub="beranda" onclick="window.navigateToModuleSubpage('hr', 'beranda', '${prefix}HR/hr.html#beranda', event)">
                <span class="nav-sub-dot"></span>
                <span>Beranda HR</span>
              </a>
              <div class="nav-label" style="padding-left:48px; opacity:0.6; margin-top:8px; font-size:10px;">ABSENSI</div>
              <a href="${prefix}HR/hr.html#presensi" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "presensi" ? "active" : ""}" data-module="hr" data-sub="presensi" onclick="window.navigateToModuleSubpage('hr', 'presensi', '${prefix}HR/hr.html#presensi', event)">
                <span class="nav-sub-dot"></span>
                <span>Presensi Saya</span>
              </a>
              
              <a href="${prefix}HR/hr.html#dailylog" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "dailylog" ? "active" : ""}" data-module="hr" data-sub="dailylog" onclick="window.navigateToModuleSubpage('hr', 'dailylog', '${prefix}HR/hr.html#dailylog', event)">
                <span class="nav-sub-dot"></span>
                <span>Daily Log</span>
              </a>
              <a href="${prefix}HR/hr.html#cuti" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "cuti" ? "active" : ""}" data-module="hr" data-sub="cuti" onclick="window.navigateToModuleSubpage('hr', 'cuti', '${prefix}HR/hr.html#cuti', event)">
                <span class="nav-sub-dot"></span>
                <span>Cuti & Izin</span>
              </a>

              <a href="${prefix}HR/hr.html#workload" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "workload" ? "active" : ""}" data-module="hr" data-sub="workload" onclick="window.navigateToModuleSubpage('hr', 'workload', '${prefix}HR/hr.html#workload', event)">
                <span class="nav-sub-dot"></span>
                <span>Workload Malam</span>
              </a>

              <a href="${prefix}HR/hr.html#rekap" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "rekap" ? "active" : ""}" data-module="hr" data-sub="rekap" onclick="window.navigateToModuleSubpage('hr', 'rekap', '${prefix}HR/hr.html#rekap', event)">
                <span class="nav-sub-dot"></span>
                <span>Rekap Tim</span>
              </a>

              <div class="nav-label" style="padding-left:48px; opacity:0.6; margin-top:8px; font-size:10px;">MANAJEMEN</div>
              <a href="${prefix}HR/hr.html#karyawan" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "karyawan" ? "active" : ""}" data-module="hr" data-sub="karyawan" onclick="window.navigateToModuleSubpage('hr', 'karyawan', '${prefix}HR/hr.html#karyawan', event)">
                <span class="nav-sub-dot"></span>
                <span>Karyawan</span>
              </a>
              <a href="${prefix}HR/hr.html#lowongan" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "lowongan" ? "active" : ""}" data-module="hr" data-sub="lowongan" onclick="window.navigateToModuleSubpage('hr', 'lowongan', '${prefix}HR/hr.html#lowongan', event)">
                <span class="nav-sub-dot"></span>
                <span>Lowongan Rekrutmen</span>
              </a>
              <a href="${prefix}HR/hr.html#pipeline" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "pipeline" ? "active" : ""}" data-module="hr" data-sub="pipeline" onclick="window.navigateToModuleSubpage('hr', 'pipeline', '${prefix}HR/hr.html#pipeline', event)">
                <span class="nav-sub-dot"></span>
                <span>Pipeline Pelamar</span>
              </a>

              <div class="nav-label" style="padding-left:48px; opacity:0.6; margin-top:8px; font-size:10px;">PKL / MAGANG</div>
              <a href="${prefix}HR/hr.html#pengajuan" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "pengajuan" ? "active" : ""}" data-module="hr" data-sub="pengajuan" onclick="window.navigateToModuleSubpage('hr', 'pengajuan', '${prefix}HR/hr.html#pengajuan', event)">
                <span class="nav-sub-dot"></span>
                <span>Pengajuan PKL</span>
              </a>
              <a href="${prefix}HR/hr.html#kalender" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "kalender" ? "active" : ""}" data-module="hr" data-sub="kalender" onclick="window.navigateToModuleSubpage('hr', 'kalender', '${prefix}HR/hr.html#kalender', event)">
                <span class="nav-sub-dot"></span>
                <span>Kalender Kuota</span>
              </a>
              <a href="${prefix}HR/hr.html#peserta" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "peserta" ? "active" : ""}" data-module="hr" data-sub="peserta" onclick="window.navigateToModuleSubpage('hr', 'peserta', '${prefix}HR/hr.html#peserta', event)">
                <span class="nav-sub-dot"></span>
                <span>Peserta Aktif</span>
              </a>
              <a href="${prefix}HR/hr.html#logbook" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "logbook" ? "active" : ""}" data-module="hr" data-sub="logbook" onclick="window.navigateToModuleSubpage('hr', 'logbook', '${prefix}HR/hr.html#logbook', event)">
                <span class="nav-sub-dot"></span>
                <span>Logbook PKL</span>
              </a>
              <a href="${prefix}HR/hr.html#evaluasi" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "evaluasi" ? "active" : ""}" data-module="hr" data-sub="evaluasi" onclick="window.navigateToModuleSubpage('hr', 'evaluasi', '${prefix}HR/hr.html#evaluasi', event)">
                <span class="nav-sub-dot"></span>
                <span>Evaluasi PKL</span>
              </a>
              <a href="${prefix}HR/hr.html#sertifikat" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "sertifikat" ? "active" : ""}" data-module="hr" data-sub="sertifikat" onclick="window.navigateToModuleSubpage('hr', 'sertifikat', '${prefix}HR/hr.html#sertifikat', event)">
                <span class="nav-sub-dot"></span>
                <span>Sertifikat PKL</span>
              </a>
              <div class="nav-label" style="padding-left:48px; opacity:0.6; margin-top:8px; font-size:10px;">PAYROLL</div>
              <a href="${prefix}HR/hr.html#payroll" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "payroll" ? "active" : ""}" data-module="hr" data-sub="payroll" onclick="window.navigateToModuleSubpage('hr', 'payroll', '${prefix}HR/hr.html#payroll', event)">
                <span class="nav-sub-dot"></span>
                <span>Payroll</span>
              </a>
              <a href="${prefix}HR/hr.html#payslip" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "payslip" ? "active" : ""}" data-module="hr" data-sub="payslip" onclick="window.navigateToModuleSubpage('hr', 'payslip', '${prefix}HR/hr.html#payslip', event)">
                <span class="nav-sub-dot"></span>
                <span>Slip Gaji Saya</span>
              </a>

              <div class="nav-label" style="padding-left:48px; opacity:0.6; margin-top:8px; font-size:10px;">Laporan</div>
             
              <a href="${prefix}HR/hr.html#dokumen" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "dokumen" ? "active" : ""}" data-module="hr" data-sub="dokumen" onclick="window.navigateToModuleSubpage('hr', 'dokumen', '${prefix}HR/hr.html#dokumen', event)">
                <span class="nav-sub-dot"></span>
                <span>Dokumen & Template</span>
              </a>
              <a href="${prefix}HR/hr.html#laporan" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "laporan" ? "active" : ""}" data-module="hr" data-sub="laporan" onclick="window.navigateToModuleSubpage('hr', 'laporan', '${prefix}HR/hr.html#laporan', event)">
                <span class="nav-sub-dot"></span>
                <span>Laporan</span>
              </a>
              <a href="${prefix}HR/hr.html#pengaturan" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "pengaturan" ? "active" : ""}" data-module="hr" data-sub="pengaturan" onclick="window.navigateToModuleSubpage('hr', 'pengaturan', '${prefix}HR/hr.html#pengaturan', event)">
                <span class="nav-sub-dot"></span>
                <span>Pengaturan HR</span>
              </a>
              <a href="${prefix}HR/hr.html#profil" class="nav-sub-btn ${activeModule === "hr" && activeSubpage === "profil" ? "active" : ""}" data-module="hr" data-sub="profil" onclick="window.navigateToModuleSubpage('hr', 'profil', '${prefix}HR/hr.html#profil', event)">
                <span class="nav-sub-dot"></span>
                <span>Profil Pengguna</span>
              </a>
            </div>
          </div>

          <!-- 5. Kanban AI Global -->
          <a href="${prefix}index.html#aikanban" class="nav-btn ${activeModule === "aikanban" ? "active" : ""}" data-nav="aikanban" data-module="aikanban">
            ${svg("bot")}
            <span>Kanban AI (Global)</span>
          </a>
        </nav>

        <!-- Section: Control & Config -->
        <div class="nav-label">Control & Config</div>
        <nav class="nav" id="sidebar-nav-config">
          <a href="${prefix}index.html#analytics" class="nav-btn ${activeModule === "analytics" ? "active" : ""}" data-nav="analytics" data-module="analytics">
            ${svg("chart")}
            <span>Executive Reporting</span>
          </a>
          <a href="${prefix}index.html#integrations" class="nav-btn ${activeModule === "integrations" ? "active" : ""}" data-nav="integrations" data-module="integrations">
            ${svg("plug")}
            <span>Integrations Hub</span>
          </a>
          <a href="${prefix}index.html#rbac" class="nav-btn ${activeModule === "rbac" ? "active" : ""}" data-nav="rbac" data-module="rbac">
            ${svg("shield")}
            <span>Access & Audit (RBAC)</span>
          </a>
          <a href="${prefix}index.html#settings" class="nav-btn ${activeModule === "settings" ? "active" : ""}" data-nav="settings" data-module="settings">
            ${svg("settings")}
            <span>Settings</span>
          </a>
        </nav>

        <!-- Sidebar User Profile Footer -->
        <div class="sidebar-bottom">
          <div class="mini-user" style="cursor: pointer;" onclick="window.openProfileModal()" title="Klik untuk mengedit profil">
            <div class="avatar" id="sidebarUserAvatar">${sessionUser.avatar}</div>
            <div class="user-details" title="${sessionUser.name}">
              <strong id="sidebarUserName">${sessionUser.name}</strong>
              <span id="sidebarUserRole">${sessionUser.role}</span>
            </div>
            <button type="button" class="btn-logout" title="Keluar / Logout" onclick="window.AstaAuth ? window.AstaAuth.logout() : (localStorage.removeItem('asta_auth_user'), window.location.href='${prefix}login.html')">
              ${svg('logout')}
            </button>
          </div>
        </div>
      </aside>

      <!-- Profile Edit Modal -->
      <div id="profileModal" style="display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(4px); z-index: 9999; align-items: center; justify-content: center;">
        <div style="background: #ffffff; width: 100%; max-width: 420px; border-radius: 16px; padding: 24px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1); font-family: inherit;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
            <h3 style="margin: 0; font-size: 16px; font-weight: 700; color: #0F172A;">Edit Profil Pengguna</h3>
            <button type="button" onclick="window.closeProfileModal()" style="background: none; border: none; font-size: 18px; color: #64748B; cursor: pointer;"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form id="profileEditForm" onsubmit="window.saveProfileEdit(event)">
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 6px;">Nama Pengguna / Username</label>
              <input type="text" id="editProfileName" required style="width: 100%; height: 38px; border: 1px solid #CBD5E1; border-radius: 8px; padding: 0 12px; font-size: 13px; color: #1E293B;" />
            </div>
            <div style="margin-bottom: 16px;">
              <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 6px;">Email</label>
              <input type="email" id="editProfileEmail" required style="width: 100%; height: 38px; border: 1px solid #CBD5E1; border-radius: 8px; padding: 0 12px; font-size: 13px; color: #1E293B;" />
            </div>
            <div style="margin-bottom: 20px;">
              <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 6px;">Peran / Jabatan</label>
              <input type="text" id="editProfileRole" required style="width: 100%; height: 38px; border: 1px solid #CBD5E1; border-radius: 8px; padding: 0 12px; font-size: 13px; color: #1E293B;" />
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 10px;">
              <button type="button" onclick="window.closeProfileModal()" style="background: #F1F5F9; border: 1px solid #CBD5E1; color: #334155; padding: 8px 16px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer;">Batal</button>
              <button type="submit" style="background: #305BA3; border: none; color: #ffffff; padding: 8px 16px; border-radius: 8px; font-size: 12.5px; font-weight: 600; cursor: pointer;">Simpan Perubahan</button>
            </div>
          </form>
        </div>
      </div>
      <div class="sidebar-overlay" id="sidebarOverlay"></div>

      <script>
        window.openProfileModal = function() {
          const user = (window.AstaAuth && window.AstaAuth.getUser()) || { name: '${sessionUser.name}', email: '${sessionUser.email || 'admin@astacode.com'}', role: '${sessionUser.role}' };
          document.getElementById('editProfileName').value = user.name || 'admin123';
          document.getElementById('editProfileEmail').value = user.email || 'admin@astacode.com';
          document.getElementById('editProfileRole').value = user.role || 'Administrator';
          document.getElementById('profileModal').style.display = 'flex';
        };

        window.closeProfileModal = function() {
          document.getElementById('profileModal').style.display = 'none';
        };

        window.saveProfileEdit = function(e) {
          e.preventDefault();
          const newName = document.getElementById('editProfileName').value.trim();
          const newEmail = document.getElementById('editProfileEmail').value.trim();
          const newRole = document.getElementById('editProfileRole').value.trim();
          const initials = newName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'AD';

          const updated = {
            name: newName,
            email: newEmail,
            role: newRole,
            avatar: initials
          };

          if (window.AstaAuth && typeof window.AstaAuth.setUser === 'function') {
            window.AstaAuth.setUser(updated);
          } else {
            localStorage.setItem('asta_auth_user', JSON.stringify(updated));
          }

          const nameEl = document.getElementById('sidebarUserName');
          const roleEl = document.getElementById('sidebarUserRole');
          const avatarEl = document.getElementById('sidebarUserAvatar');
          if (nameEl) nameEl.textContent = newName;
          if (roleEl) roleEl.textContent = newRole;
          if (avatarEl) avatarEl.textContent = initials;

          window.closeProfileModal();
          alert('Profil berhasil diperbarui!');
        };
      </script>
    `;

    // Target mount container
    let container = document.getElementById("sidebar-container");
    if (!container) {
      const existingSidebar = document.querySelector("aside.sidebar, aside");
      if (existingSidebar) {
        existingSidebar.outerHTML = sidebarHtml;
        setupMobileListeners();
        return;
      }
      const app = document.querySelector(".app, .app-container, .app-root, #app") || document.body;
      container = document.createElement("div");
      container.id = "sidebar-container";
      app.insertBefore(container, app.firstChild);
    }
    container.innerHTML = sidebarHtml;

    // Two-way sync if active module is Marketing and a view is already active in DOM
    if (activeModule === "marketing") {
      const activeView = document.querySelector(".view-section.active");
      if (activeView) {
        const rawId = activeView.id.replace("view-", "");
        const group = document.getElementById("marketingNavGroup");
        if (group) {
          group.querySelectorAll(".nav-sub-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.sub === rawId);
          });
        }
      }
    }

    setupMobileListeners();

    // Execute scripts included in sidebar.html
    const scripts = container.querySelectorAll('script');
    scripts.forEach(oldScript => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
      newScript.appendChild(document.createTextNode(oldScript.innerHTML));
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
  };

  // Toggle Accordion Submenu
  window.toggleModuleAccordion = function (groupId, e) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const group = document.getElementById(groupId);
    if (!group) return;
    const isCurrentlyOpen = group.classList.contains("open");

    // Optional: close other accordions for sleek accordion feel
    document.querySelectorAll(".nav-group").forEach((g) => {
      if (g !== group) g.classList.remove("open");
    });

    if (!isCurrentlyOpen) {
      group.classList.add("open");
    } else {
      group.classList.remove("open");
    }
  };

  // Seamless Multi-Module Subpage Router
  window.navigateToModuleSubpage = function (targetModule, subpage, targetHref, e) {
    const p = window.location.pathname.toLowerCase().replace(/\\/g, "/");
    let isCurrentDocument = false;

    if (targetModule === "crm" && (p.includes("crm.html") || p.includes("/crm/"))) isCurrentDocument = true;
    else if (targetModule === "project" && (p.includes("forge pm.html") || p.includes("/project/") || p.includes("/mp/"))) isCurrentDocument = true;
    else if (targetModule === "finance" && (p.includes("/finance/") || p.includes("finance.html"))) isCurrentDocument = true;
    else if (targetModule === "marketing" && (p.includes("marketing.html") || p.includes("/marketing/"))) isCurrentDocument = true;
    else if (targetModule === "hr" && (p.includes("hr.html") || p.includes("/hr/"))) isCurrentDocument = true;
    else if (targetModule === "dashboard" && !p.includes("/crm/") && !p.includes("/finance/") && !p.includes("/marketing/") && !p.includes("/project/") && !p.includes("/hr/") && !p.includes("/mp/")) isCurrentDocument = true;

    // Pages may declare their module explicitly (e.g. CRM served by Vite at "/")
    if (window.ERP_CURRENT_MODULE === targetModule) isCurrentDocument = true;

    if (isCurrentDocument) {
      if (e) e.preventDefault();

      // Trigger In-Page Dispatchers
      if (targetModule === "crm" && typeof window.switchCrmPage === "function") {
        window.switchCrmPage(subpage);
      } else if (targetModule === "marketing" && typeof window.switchMarketingPage === "function") {
        window.switchMarketingPage(subpage.replace("view-", ""));
      } else if (targetModule === "finance") {
        if (typeof window.switchFinancePage === "function") {
          window.switchFinancePage(subpage);
        } else {
          // Finance SPA switcher
          const rawSub = subpage.replace("view-", "");
          const targetViewId = "view-" + rawSub;
          const viewEl = document.getElementById(targetViewId) || document.getElementById(subpage);
          if (viewEl) {
            document.querySelectorAll(".view-section").forEach((v) => {
              v.style.display = "none";
              v.classList.remove("active");
            });
            viewEl.style.display = "block";
            viewEl.classList.add("active");
          }
        }
      } else if (targetModule === "project") {
        if (typeof window.switchProjectPage === "function") {
          window.switchProjectPage(subpage);
        } else if (window.__mpStore && typeof window.__mpStore.setActiveTab === "function") {
          window.__mpStore.setActiveTab(subpage);
        }
        // PM Forge fallback subpage switcher
        const pageEl = document.getElementById("page-" + subpage);
        if (pageEl) {
          document.querySelectorAll(".page").forEach((pg) => pg.classList.remove("active"));
          pageEl.classList.add("active");
          const bc = document.getElementById("bcCurrent");
          if (bc) bc.textContent = subpage.toUpperCase();
        }
      } else if (targetModule === "hr") {
        if (typeof window.showPage === "function") {
          window.showPage(subpage);
        }
      } else if (typeof window.showPage === "function") {
        window.showPage(subpage);
      }

      // Update Active Classes in Sidebar
      const group = document.getElementById(targetModule + "NavGroup");
      if (group) {
        group.querySelectorAll(".nav-sub-btn").forEach((btn) => {
          btn.classList.toggle("active", btn.dataset.sub === subpage || btn.dataset.sub === subpage.replace("view-", ""));
        });
      }

      // Update URL Hash cleanly
      window.location.hash = subpage;

      // Close mobile drawer if opened
      const sb = document.getElementById("sidebar");
      if (sb) sb.classList.remove("open");
      const ov = document.getElementById("sidebarOverlay");
      if (ov) ov.classList.remove("open");
    }
    // If not in the same document, normal browser navigation occurs to targetHref
  };

  // Mobile Menu & In-Page Listeners Setup
  function setupMobileListeners() {
    let ov = document.getElementById("sidebarOverlay");
    if (!ov) {
      ov = document.createElement("div");
      ov.id = "sidebarOverlay";
      ov.className = "sidebar-overlay";
      document.body.appendChild(ov);
    }
    ov.onclick = function () {
      const sb = document.getElementById("sidebar");
      if (sb) sb.classList.remove("open");
      ov.classList.remove("open");
    };

    const mobileBtn = document.getElementById("mobileMenu") || document.querySelector(".mobile-toggle") || document.querySelector(".sidebar-toggle-btn");
    if (mobileBtn) {
      mobileBtn.onclick = function (e) {
        if (e) e.preventDefault();
        const sb = document.getElementById("sidebar");
        if (sb) {
          sb.classList.toggle("open");
          ov.classList.toggle("open", sb.classList.contains("open"));
        }
      };
    }

    // In-page router click listener for root index.html
    const p = window.location.pathname.toLowerCase().replace(/\\/g, "/");
    const isRootIndex = !p.includes("/crm/") && !p.includes("/finance/") && !p.includes("/marketing/") && !p.includes("/project/") && !p.includes("/hr/") && !p.includes("/mp/");

    if (isRootIndex) {
      document.querySelectorAll("#sidebar [data-nav]").forEach((el) => {
        el.addEventListener("click", function (e) {
          const navPage = this.getAttribute("data-nav");
          if (typeof window.showPage === "function" && navPage) {
            e.preventDefault();
            window.showPage(navPage);
            window.location.hash = navPage;

            // Update top-level nav buttons
            document.querySelectorAll("#sidebar .nav-btn:not(.nav-parent-btn)").forEach((btn) => {
              btn.classList.toggle("active", btn.getAttribute("data-nav") === navPage);
            });

            // Close mobile sidebar
            const sb = document.getElementById("sidebar");
            if (sb) sb.classList.remove("open");
          }
        });
      });
    }
  }

  // Auto initialize on DOMContentLoaded
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      const container = document.getElementById("sidebar-container") || document.querySelector("aside.sidebar, aside");
      if (container) {
        const activePage = container.getAttribute("data-active-page");
        const activeSubpage = container.getAttribute("data-active-subpage");
        window.renderDynamicSidebar({ activePage, activeSubpage });
      }
    });
  } else {
    const container = document.getElementById("sidebar-container") || document.querySelector("aside.sidebar, aside");
    if (container) {
      const activePage = container.getAttribute("data-active-page");
      const activeSubpage = container.getAttribute("data-active-subpage");
      window.renderDynamicSidebar({ activePage, activeSubpage });
    }
  }
})();

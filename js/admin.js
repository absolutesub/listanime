import { supabase } from "./supabase.js";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
let currentUserIsAdmin = false;
let currentSettings = null;
let renderingAdmin = false;

function setAdminView(active) {
  ["catalogo", "animeDetalhes", "minhaLista", "comunidade"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.hidden = active;
  });
  const mount = document.getElementById("adminMount");
  if (mount) mount.hidden = !active;
}

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function validColor(value) {
  return /^#[0-9A-Fa-f]{6}$/.test(value);
}

async function checkAdmin(session) {
  if (!session?.user) return false;
  const { data, error } = await supabase.rpc("is_admin");
  if (error) {
    console.error("Erro ao verificar administrador:", error);
    return false;
  }
  return data === true;
}

async function loadSettings() {
  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", "default")
    .maybeSingle();
  if (error) throw error;
  return data || {
    id: "default",
    site_name: "ListAnime",
    primary_color: "#8b5cf6",
    secondary_color: "#c4a5fd",
    background_color: "#100d1c"
  };
}

function defaultSettings() {
  return {
    id: "default",
    site_name: "ListAnime",
    primary_color: "#8b5cf6",
    secondary_color: "#c4a5fd",
    background_color: "#100d1c"
  };
}

function createFileField(id, label, currentUrl) {
  const wrapper = make("label", "admin-file-field");
  wrapper.htmlFor = id;
  wrapper.appendChild(make("span", null, label));
  const input = document.createElement("input");
  input.id = id;
  input.type = "file";
  input.accept = allowedTypes.join(",");
  wrapper.appendChild(input);
  if (currentUrl) {
    const preview = document.createElement("img");
    preview.src = currentUrl;
    preview.alt = `Prévia de ${label}`;
    preview.className = "admin-logo-preview";
    wrapper.appendChild(preview);
  }
  return wrapper;
}

async function uploadAsset(file, path) {
  if (!file) return null;
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Use JPG, PNG, WebP ou SVG.");
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new Error("Cada imagem deve ter no máximo 2 MB.");
  }

  const { error } = await supabase.storage
    .from("site-assets")
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;

  const { data } = supabase.storage.from("site-assets").getPublicUrl(path);
  return `${data.publicUrl}?v=${Date.now()}`;
}

async function renderAdminPage() {
  if (renderingAdmin) return;
  renderingAdmin = true;
  const existing = document.getElementById("adminPage");
  if (existing) {
    setAdminView(true);
    renderingAdmin = false;
    return;
  }
  setAdminView(true);

  if (!currentUserIsAdmin) {
    const denied = make("section", "admin-page");
    denied.id = "adminPage";
    denied.appendChild(make("p", "admin-message", "Acesso restrito ao administrador."));
    document.getElementById("adminMount").appendChild(denied);
    renderingAdmin = false;
    return;
  }

  try {
    currentSettings = await loadSettings();
  } catch (error) {
    console.error("Não foi possível ler site_settings:", error);
    currentSettings = defaultSettings();
  }
  const area = make("section", "admin-page");
  area.id = "adminPage";
  area.append(
    make("h2", "section-title", "Administração do ListAnime"),
    make("p", "admin-help", "Altere a identidade visual sem editar o código do site.")
  );

  const form = document.createElement("form");
  form.className = "admin-form";
  form.appendChild(make("label", null, "Nome do site"));
  const siteName = document.createElement("input");
  siteName.id = "adminSiteName";
  siteName.maxLength = 80;
  siteName.required = true;
  siteName.value = currentSettings.site_name || "ListAnime";
  form.appendChild(siteName);

  form.appendChild(make("label", null, "Cor principal"));
  const primary = document.createElement("input");
  primary.type = "color";
  primary.id = "adminPrimaryColor";
  primary.value = validColor(currentSettings.primary_color) ? currentSettings.primary_color : "#8b5cf6";
  form.appendChild(primary);

  form.appendChild(make("label", null, "Cor secundária"));
  const secondary = document.createElement("input");
  secondary.type = "color";
  secondary.id = "adminSecondaryColor";
  secondary.value = validColor(currentSettings.secondary_color) ? currentSettings.secondary_color : "#c4a5fd";
  form.appendChild(secondary);

  form.appendChild(make("label", null, "Cor de fundo"));
  const background = document.createElement("input");
  background.type = "color";
  background.id = "adminBackgroundColor";
  background.value = validColor(currentSettings.background_color) ? currentSettings.background_color : "#100d1c";
  form.appendChild(background);

  form.appendChild(createFileField("adminLogo", "Logo principal", currentSettings.logo_url));
  form.appendChild(createFileField("adminMobileLogo", "Logo para celular", currentSettings.mobile_logo_url));
  form.appendChild(createFileField("adminFavicon", "Favicon", currentSettings.favicon_url));

  const save = make("button", null, "Salvar identidade visual");
  save.type = "submit";
  const message = make("p", "admin-message");
  form.append(save, message);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    save.disabled = true;
    message.textContent = "Salvando...";
    try {
      const logo = await uploadAsset(
        document.getElementById("adminLogo").files[0],
        "branding/logo"
      );
      const mobileLogo = await uploadAsset(
        document.getElementById("adminMobileLogo").files[0],
        "branding/logo-mobile"
      );
      const favicon = await uploadAsset(
        document.getElementById("adminFavicon").files[0],
        "branding/favicon"
      );

      const update = {
        id: "default",
        site_name: siteName.value.trim(),
        primary_color: primary.value,
        secondary_color: secondary.value,
        background_color: background.value,
        updated_by: (await supabase.auth.getUser()).data.user.id,
        updated_at: new Date().toISOString()
      };
      if (logo) update.logo_url = logo;
      if (mobileLogo) update.mobile_logo_url = mobileLogo;
      if (favicon) update.favicon_url = favicon;

      const { error } = await supabase.from("site_settings").upsert(update).select().single();
      if (error) throw error;
      message.textContent = "Configurações salvas. Recarregue a página para visualizar.";
      currentSettings = {...currentSettings, ...update};
    } catch (error) {
      console.error(error);
      message.textContent = error.message || "Não foi possível salvar.";
    } finally {
      save.disabled = false;
    }
  });

  area.appendChild(form);
  document.getElementById("adminMount").appendChild(area);
  renderingAdmin = false;
}

function updateAdminLink() {
  const link = document.getElementById("adminLink");
  if (link) link.hidden = !currentUserIsAdmin;
}

function showAdminError(error) {
  console.error("Erro ao abrir o painel administrativo:", error);
  const mount = document.getElementById("adminMount");
  if (!mount) return;
  setAdminView(true);
  document.getElementById("adminPage")?.remove();
  const area = make("section", "admin-page");
  area.id = "adminPage";
  area.appendChild(make("p", "admin-message", "Não foi possível carregar o painel administrativo."));
  mount.appendChild(area);
}

supabase.auth.onAuthStateChange(async (_event, session) => {
  currentUserIsAdmin = await checkAdmin(session);
  updateAdminLink();
  if (window.location.hash === "#admin") {
    document.getElementById("adminPage")?.remove();
    renderAdminPage().catch(showAdminError);
  }
});

document.getElementById("adminLink")?.addEventListener("click", event => {
  event.preventDefault();
  window.location.hash = "admin";
  renderAdminPage().catch(showAdminError);
});

window.addEventListener("hashchange", () => {
  if (window.location.hash === "#admin") {
    renderAdminPage().catch(showAdminError);
  } else {
    document.getElementById("adminPage")?.remove();
    setAdminView(false);
  }
});

if (window.location.hash === "#admin") {
  renderAdminPage().catch(showAdminError);
}

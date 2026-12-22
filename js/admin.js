import { supabase } from "./supabase.js";

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
const ANILIST_ENDPOINT = "https://graphql.anilist.co";
let currentUserIsAdmin = false;
let currentSettings = null;
let renderingAdmin = false;

function setAdminView(active) {
  ["homeTemporada", "catalogo", "animeDetalhes", "minhaLista", "comunidade", "notificacoes"].forEach(id => {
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
  return data || defaultSettings();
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

function validAniListImage(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".anilist.co") ? url.href : "";
  } catch {
    return "";
  }
}

async function searchAniList(search) {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 24) {
        media(search: $search, type: ANIME, sort: POPULARITY_DESC) {
          id
          title { romaji english native }
          coverImage { large }
          format
          episodes
          averageScore
          status
          season
          seasonYear
        }
      }
    }
  `;
  const response = await fetch(ANILIST_ENDPOINT, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({query, variables: {search}})
  });
  if (!response.ok) throw new Error("A AniList não respondeu corretamente.");
  const result = await response.json();
  if (result.errors) throw new Error("A busca na AniList falhou.");
  return result.data?.Page?.media || [];
}

function makeStat(label, value, description, tone = "purple") {
  const card = make("article", `admin-stat admin-stat-${tone}`);
  card.append(
    make("span", "admin-stat-label", label),
    make("strong", "admin-stat-value", value),
    make("small", "admin-stat-description", description)
  );
  return card;
}

async function recordAudit({action, entityType, entityId, beforeData = null, afterData = null, reason = null}) {
  try {
    const user = (await supabase.auth.getUser()).data.user;
    if (!user) return false;
    const {error} = await supabase.from("admin_audit_logs").insert({
      actor_id: user.id,
      action,
      entity_type: entityType,
      entity_id: entityId ? String(entityId) : null,
      before_data: beforeData,
      after_data: afterData,
      reason
    });
    if (error) throw error;
    return true;
  } catch (error) {
    console.error("Não foi possível registrar auditoria:", error);
    return false;
  }
}

const moduleDefinitions = [
  ["overview", "Visão geral", "Dashboard"],
  ["users", "Usuários", "Gerenciamento"],
  ["animes", "Animes", "Catálogo"],
  ["community", "Comunidade", "Gerenciamento"],
  ["moderation", "Moderação", "Segurança"],
  ["lists", "Listas pessoais", "Gerenciamento"],
  ["notifications", "Notificações", "Engajamento"],
  ["content", "Conteúdo", "Publicação"],
  ["analytics", "Analytics", "Análise"],
  ["security", "Segurança", "Sistema"],
  ["logs", "Logs e auditoria", "Sistema"],
  ["permissions", "Cargos e permissões", "Sistema"],
  ["settings", "Configurações", "Sistema"]
];

function renderOverview(target) {
  target.append(
    make("p", "admin-module-kicker", "CENTRAL DE GERENCIAMENTO"),
    make("h2", "admin-module-title", "Visão geral do ListAnime"),
    make("p", "admin-module-description", "Acompanhe o estado atual do projeto. Novos indicadores serão conectados ao Supabase nas próximas etapas.")
  );
  const stats = make("div", "admin-stats-grid");
  stats.append(
    makeStat("Autenticação", "Ativa", "Supabase Auth", "green"),
    makeStat("Catálogo", "AniList", "Fonte de dados conectada", "purple"),
    makeStat("Storage", "Configurado", "Bucket site-assets", "blue"),
    makeStat("Proteção", "RLS", "Verificação is_admin ativa", "orange")
  );
  target.appendChild(stats);

  const columns = make("div", "admin-dashboard-columns");
  const health = make("section", "admin-panel-card");
  health.append(make("h3", null, "Status do sistema"));
  [
    ["Site público", "Funcionando"],
    ["Página de detalhes", "AniList integrada"],
    ["Painel administrativo", "Protegido"],
    ["Identidade visual", "Editável"]
  ].forEach(([label, value]) => {
    const row = make("div", "admin-status-row");
    row.append(make("span", null, label), make("strong", "admin-status-ok", value));
    health.appendChild(row);
  });
  const roadmap = make("section", "admin-panel-card");
  roadmap.append(
    make("h3", null, "Próximas etapas"),
    make("p", null, "O painel será ampliado sem remover as funções atuais."),
    make("ol", "admin-roadmap")
  );
  const steps = roadmap.querySelector("ol");
  ["Dashboard e métricas seguras", "Gerenciamento de usuários", "Gerenciamento de animes", "Comunidade e moderação", "Logs e permissões"].forEach(step => steps.appendChild(make("li", null, step)));
  columns.append(health, roadmap);
  target.appendChild(columns);
}

function renderPlaceholder(target, title, description, features) {
  target.append(
    make("p", "admin-module-kicker", "MÓDULO PREPARADO"),
    make("h2", "admin-module-title", title),
    make("p", "admin-module-description", description)
  );
  const panel = make("section", "admin-panel-card admin-coming-soon");
  panel.append(make("h3", null, "Funcionalidades planejadas"));
  const list = make("ul", "admin-feature-list");
  features.forEach(feature => list.appendChild(make("li", null, feature)));
  panel.appendChild(list);
  panel.appendChild(make("p", "admin-message", "Este módulo será ativado em uma próxima etapa com validações no Supabase."));
  target.appendChild(panel);
}

async function renderUsers(target) {
  target.append(
    make("p", "admin-module-kicker", "GERENCIAMENTO"),
    make("h2", "admin-module-title", "Usuários do ListAnime"),
    make("p", "admin-module-description", "Consulte perfis e gerencie status de acesso com motivo, prazo e auditoria.")
  );
  const toolbar = make("div", "admin-users-toolbar");
  const search = document.createElement("input");
  search.className = "admin-user-search";
  search.type = "search";
  search.placeholder = "Pesquisar por nome ou username...";
  toolbar.appendChild(search);
  const status = make("p", "admin-message", "Carregando perfis...");
  target.append(toolbar, status);
  const list = make("div", "admin-users-list");
  target.appendChild(list);
  try {
    const [{data, error}, moderationResult] = await Promise.all([
      supabase.from("profiles").select("id, username, display_name, avatar_url, bio").limit(200),
      supabase.from("user_moderation").select("user_id, status, reason, suspended_until, moderated_at")
    ]);
    if (error) throw error;
    if (moderationResult.error) throw moderationResult.error;
    const profiles = data || [];
    const moderationMap = new Map((moderationResult.data || []).map(item => [item.user_id, item]));
    const draw = () => {
      const term = search.value.trim().toLowerCase();
      list.replaceChildren();
      const filtered = profiles.filter(profile =>
        [profile.display_name, profile.username, profile.id]
          .filter(Boolean)
          .some(value => String(value).toLowerCase().includes(term))
      );
      status.textContent = `${filtered.length} perfil${filtered.length === 1 ? "" : "s"} exibido${filtered.length === 1 ? "" : "s"}.`;
      if (!filtered.length) {
        list.appendChild(make("div", "admin-panel-card", "Nenhum perfil encontrado."));
        return;
      }
      filtered.forEach(profile => {
        const row = make("article", "admin-user-row");
        const avatar = document.createElement("img");
        avatar.className = "admin-user-avatar";
        avatar.src = profile.avatar_url || "https://placehold.co/80x80/302641/c4a5fd?text=U";
        avatar.alt = `Avatar de ${profile.display_name || profile.username || "usuário"}`;
        const identity = make("div", "admin-user-identity");
        const moderation = moderationMap.get(profile.id) || {status: "active"};
        identity.append(
          make("strong", null, profile.display_name || "Sem nome de exibição"),
          make("span", null, `@${profile.username || "sem-username"}`),
          make("small", null, `${profile.bio || "Sem biografia cadastrada"} · Status: ${moderation.status}`)
        );
        const id = make("code", "admin-user-id", profile.id);
        const controls = make("div", "admin-user-moderation-controls");
        const statusSelect = document.createElement("select");
        statusSelect.className = "admin-role-select";
        [["active", "Ativo"], ["restricted", "Restrito"], ["suspended", "Suspenso"]].forEach(([value, label]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          option.selected = moderation.status === value;
          statusSelect.appendChild(option);
        });
        const reason = document.createElement("input");
        reason.placeholder = "Motivo (opcional)";
        reason.value = moderation.reason || "";
        const until = document.createElement("input");
        until.type = "datetime-local";
        until.value = moderation.suspended_until ? new Date(moderation.suspended_until).toISOString().slice(0, 16) : "";
        const save = make("button", null, "Salvar status");
        save.type = "button";
        save.addEventListener("click", async () => {
          save.disabled = true;
          try {
            const user = (await supabase.auth.getUser()).data.user;
            if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
            const before = {...moderation};
            const payload = {
              user_id: profile.id,
              status: statusSelect.value,
              reason: reason.value.trim() || null,
              suspended_until: until.value ? new Date(until.value).toISOString() : null,
              moderated_by: user.id,
              moderated_at: new Date().toISOString()
            };
            const {data: saved, error: saveError} = await supabase.from("user_moderation").upsert(payload).select().single();
            if (saveError) throw saveError;
            moderationMap.set(profile.id, saved);
            identity.querySelector("small").textContent = `${profile.bio || "Sem biografia cadastrada"} · Status: ${saved.status}`;
            await recordAudit({action: "update_user_moderation", entityType: "user", entityId: profile.id, beforeData: before, afterData: saved, reason: "Status de usuário atualizado"});
            status.textContent = "Status do usuário atualizado com sucesso.";
          } catch (error) {
            status.textContent = error.message || "Não foi possível atualizar o status.";
          } finally {
            save.disabled = false;
          }
        });
        controls.append(statusSelect, reason, until, save);
        row.append(avatar, identity, id, controls);
        list.appendChild(row);
      });
    };
    search.addEventListener("input", draw);
    draw();
  } catch (error) {
    console.error("Não foi possível carregar os usuários:", error);
    status.textContent = "Não foi possível carregar os perfis. Verifique as policies RLS da tabela profiles.";
  }
}

async function renderPermissions(target) {
  target.append(
    make("p", "admin-module-kicker", "CONTROLE DE ACESSO"),
    make("h2", "admin-module-title", "Cargos e permissões"),
    make("p", "admin-module-description", "Gerencie os cargos dos administradores. Somente o proprietário pode alterar funções, conforme as policies do Supabase.")
  );
  const status = make("p", "admin-message", "Carregando cargos...");
  const list = make("div", "admin-users-list");
  target.append(status, list);
  try {
    const [{data: roles, error: rolesError}, {data: permissions, error: permissionsError}, {data: owner, error: ownerError}] = await Promise.all([
      supabase.from("admin_roles").select("user_id, role, updated_at").order("role"),
      supabase.from("admin_role_permissions").select("role, permission").order("role"),
      supabase.rpc("is_admin_owner")
    ]);
    if (rolesError) throw rolesError;
    if (permissionsError) throw permissionsError;
    if (ownerError) throw ownerError;
    const ids = (roles || []).map(item => item.user_id);
    let profiles = [];
    if (ids.length) {
      const result = await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", ids);
      if (result.error) throw result.error;
      profiles = result.data || [];
    }
    const profileMap = new Map(profiles.map(profile => [profile.id, profile]));
    const permissionMap = new Map();
    (permissions || []).forEach(item => {
      if (!permissionMap.has(item.role)) permissionMap.set(item.role, []);
      permissionMap.get(item.role).push(item.permission);
    });
    status.textContent = `${roles?.length || 0} administrador${roles?.length === 1 ? "" : "es"} cadastrado${roles?.length === 1 ? "" : "s"}.`;
    if (!roles?.length) {
      list.appendChild(make("div", "admin-panel-card", "Nenhum cargo encontrado."));
      return;
    }
    const roleOptions = ["owner", "admin", "moderator", "editor", "support"];
    roles.forEach(item => {
      const profile = profileMap.get(item.user_id);
      const row = make("article", "admin-user-row admin-role-row");
      const avatar = document.createElement("img");
      avatar.className = "admin-user-avatar";
      avatar.src = profile?.avatar_url || "https://placehold.co/80x80/302641/c4a5fd?text=A";
      avatar.alt = "Avatar do administrador";
      const identity = make("div", "admin-user-identity");
      identity.append(
        make("strong", null, profile?.display_name || "Administrador sem perfil"),
        make("span", null, `@${profile?.username || "sem-username"}`),
        make("small", null, `Permissões: ${(permissionMap.get(item.role) || []).join(", ") || "nenhuma"}`)
      );
      const controls = make("div", "admin-role-controls");
      const select = document.createElement("select");
      select.className = "admin-role-select";
      roleOptions.forEach(role => {
        const option = document.createElement("option");
        option.value = role;
        option.textContent = role;
        option.selected = role === item.role;
        select.appendChild(option);
      });
      select.disabled = owner !== true;
      const save = make("button", null, "Salvar");
      save.type = "button";
      save.disabled = owner !== true;
      save.addEventListener("click", async () => {
        save.disabled = true;
        try {
          const {error} = await supabase.from("admin_roles").update({role: select.value, updated_at: new Date().toISOString()}).eq("user_id", item.user_id);
          if (error) throw error;
          await recordAudit({
            action: "role_change",
            entityType: "role",
            entityId: item.user_id,
            beforeData: {role: item.role},
            afterData: {role: select.value},
            reason: "Alteração realizada pelo painel administrativo"
          });
          item.role = select.value;
          identity.querySelector("small").textContent = `Permissões: ${(permissionMap.get(item.role) || []).join(", ") || "nenhuma"}`;
          status.textContent = "Cargo atualizado com sucesso.";
        } catch (error) {
          status.textContent = error.message || "Não foi possível atualizar o cargo.";
        } finally {
          save.disabled = false;
        }
      });
      controls.append(select, save);
      row.append(avatar, identity, controls);
      list.appendChild(row);
    });
    if (owner !== true) {
      target.appendChild(make("p", "admin-message", "Modo somente leitura: apenas o proprietário pode alterar cargos."));
    }
  } catch (error) {
    console.error("Não foi possível carregar cargos:", error);
    status.textContent = `Não foi possível carregar os cargos: ${error.message || "erro desconhecido"}`;
  }
}

async function renderAnimes(target) {
  target.append(
    make("p", "admin-module-kicker", "CATÁLOGO"),
    make("h2", "admin-module-title", "Gerenciamento de animes"),
    make("p", "admin-module-description", "Pesquise na AniList, marque animes em destaque e organize coleções exibidas pelo ListAnime.")
  );
  const form = make("form", "admin-users-toolbar");
  const input = document.createElement("input");
  input.className = "admin-user-search";
  input.type = "search";
  input.placeholder = "Pesquisar anime na AniList...";
  input.required = true;
  const button = make("button", null, "Pesquisar");
  button.type = "submit";
  form.append(input, button);
  const status = make("p", "admin-message", "Digite o nome de um anime para pesquisar.");
  const grid = make("div", "admin-anime-results");
  target.append(form, status, grid);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const term = input.value.trim();
    if (!term) return;
    button.disabled = true;
    grid.replaceChildren();
    status.textContent = "Pesquisando na AniList...";
    try {
      const animes = await searchAniList(term);
      if (!animes.length) {
        status.textContent = "Nenhum anime encontrado.";
        return;
      }
      const {data: overrides, error: overridesError} = await supabase
        .from("anime_overrides")
        .select("anilist_id, featured_home, collection, custom_title, custom_synopsis, custom_cover_url, custom_banner_url, custom_trailer_url")
        .in("anilist_id", animes.map(anime => anime.id));
      if (overridesError) throw overridesError;
      const overrideMap = new Map((overrides || []).map(item => [item.anilist_id, item]));
      status.textContent = `${animes.length} resultado${animes.length === 1 ? "" : "s"} encontrado${animes.length === 1 ? "" : "s"}.`;
      animes.forEach(anime => {
        const override = overrideMap.get(anime.id) || {};
        const title = override.custom_title || anime.title?.english || anime.title?.romaji || anime.title?.native || "Anime sem título";
        const card = make("article", "admin-anime-card");
        const cover = document.createElement("img");
        cover.src = validAniListImage(override.custom_cover_url || anime.coverImage?.large);
        cover.alt = title;
        cover.loading = "lazy";
        const info = make("div", "admin-anime-card-info");
        info.append(
          make("strong", null, title),
          make("small", null, `${anime.format || "N/A"} · ${anime.episodes || "?"} episódios · Nota ${anime.averageScore || "N/A"}`),
          make("small", null, `${anime.status || "N/A"}${anime.seasonYear ? ` · ${anime.season || ""} ${anime.seasonYear}` : ""}`)
        );
        const actions = make("div", "admin-anime-actions");
        const link = make("a", null, "Abrir no ListAnime");
        link.href = `#anime/${anime.id}`;
        const id = make("code", null, `AniList #${anime.id}`);
        const controls = make("div", "admin-anime-edit-controls");
        const featuredLabel = make("label", "admin-featured-label");
        const featured = document.createElement("input");
        featured.type = "checkbox";
        featured.checked = override.featured_home === true;
        featuredLabel.append(featured, make("span", null, "Destacar na página inicial"));
        const collection = document.createElement("input");
        collection.className = "admin-collection-input";
        collection.placeholder = "Coleção opcional";
        collection.maxLength = 80;
        collection.value = override.collection || "";
        const customTitle = document.createElement("input");
        customTitle.className = "admin-collection-input";
        customTitle.placeholder = "Título personalizado opcional";
        customTitle.maxLength = 160;
        customTitle.value = override.custom_title || "";
        const customSynopsis = document.createElement("textarea");
        customSynopsis.className = "admin-custom-synopsis";
        customSynopsis.placeholder = "Sinopse personalizada opcional";
        customSynopsis.maxLength = 10000;
        customSynopsis.value = override.custom_synopsis || "";
        const customCover = document.createElement("input");
        customCover.className = "admin-collection-input";
        customCover.placeholder = "URL da capa personalizada";
        customCover.type = "url";
        customCover.value = override.custom_cover_url || "";
        const customBanner = document.createElement("input");
        customBanner.className = "admin-collection-input";
        customBanner.placeholder = "URL do banner personalizado";
        customBanner.type = "url";
        customBanner.value = override.custom_banner_url || "";
        const customTrailer = document.createElement("input");
        customTrailer.className = "admin-collection-input";
        customTrailer.placeholder = "ID do trailer no YouTube";
        customTrailer.maxLength = 100;
        customTrailer.value = override.custom_trailer_url || "";
        const save = make("button", null, "Salvar alterações");
        save.type = "button";
        save.addEventListener("click", async () => {
          save.disabled = true;
          try {
            const user = (await supabase.auth.getUser()).data.user;
            if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
            const nextOverride = {
              anilist_id: anime.id,
              featured_home: featured.checked,
              collection: collection.value.trim() || null,
              custom_title: customTitle.value.trim() || null,
              custom_synopsis: customSynopsis.value.trim() || null,
              custom_cover_url: customCover.value.trim() || null,
              custom_banner_url: customBanner.value.trim() || null,
              custom_trailer_url: customTrailer.value.trim() || null,
              updated_by: user.id,
              updated_at: new Date().toISOString()
            };
            const {error} = await supabase.from("anime_overrides").upsert(nextOverride);
            if (error) throw error;
            await recordAudit({
              action: "update",
              entityType: "anime",
              entityId: anime.id,
              beforeData: override,
              afterData: nextOverride,
              reason: "Personalização de anime alterada pelo painel"
            });
            status.textContent = `${title} atualizado com sucesso.`;
          } catch (error) {
            status.textContent = error.message || "Não foi possível salvar o destaque.";
          } finally {
            save.disabled = false;
          }
        });
        controls.append(featuredLabel, collection, customTitle, customSynopsis, customCover, customBanner, customTrailer, save);
        actions.append(link, id, controls);
        card.append(cover, info, actions);
        grid.appendChild(card);
      });
    } catch (error) {
      console.error("Erro ao buscar animes:", error);
      status.textContent = error.message || "Não foi possível pesquisar na AniList.";
    } finally {
      button.disabled = false;
    }
  });
}

async function renderLogs(target) {
  target.append(
    make("p", "admin-module-kicker", "SISTEMA"),
    make("h2", "admin-module-title", "Logs e auditoria"),
    make("p", "admin-module-description", "Histórico somente leitura das ações administrativas registradas pelo ListAnime.")
  );
  const toolbar = make("div", "admin-users-toolbar");
  const actionFilter = document.createElement("select");
  actionFilter.className = "admin-log-filter";
  [["", "Todas as ações"], ["create", "Criação"], ["update", "Alteração"], ["delete", "Exclusão"], ["role_change", "Cargos"], ["security_event", "Segurança"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    actionFilter.appendChild(option);
  });
  const entityFilter = document.createElement("select");
  entityFilter.className = "admin-log-filter";
  [["", "Todos os módulos"], ["anime", "Animes"], ["user", "Usuários"], ["role", "Cargos"], ["permission", "Permissões"], ["site_setting", "Configurações"], ["system", "Sistema"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    entityFilter.appendChild(option);
  });
  const fromDate = document.createElement("input");
  fromDate.type = "date";
  fromDate.className = "admin-log-filter";
  fromDate.title = "Data inicial";
  const toDate = document.createElement("input");
  toDate.type = "date";
  toDate.className = "admin-log-filter";
  toDate.title = "Data final";
  const reload = make("button", null, "Atualizar");
  reload.type = "button";
  const exportButton = make("button", null, "Exportar CSV");
  exportButton.type = "button";
  toolbar.append(actionFilter, entityFilter, fromDate, toDate, reload, exportButton);
  const status = make("p", "admin-message", "Carregando histórico...");
  const list = make("div", "admin-log-list");
  target.append(toolbar, status, list);
  let currentLogs = [];
  async function loadLogs() {
    reload.disabled = true;
    list.replaceChildren();
    try {
      let query = supabase.from("admin_audit_logs").select("id, actor_id, action, entity_type, entity_id, before_data, after_data, reason, created_at").order("created_at", {ascending: false}).limit(100);
      if (actionFilter.value) query = query.eq("action", actionFilter.value);
      if (entityFilter.value) query = query.eq("entity_type", entityFilter.value);
      if (fromDate.value) query = query.gte("created_at", `${fromDate.value}T00:00:00.000Z`);
      if (toDate.value) query = query.lt("created_at", `${toDate.value}T23:59:59.999Z`);
      const {data, error} = await query;
      if (error) throw error;
      currentLogs = data || [];
      status.textContent = `${data.length} registro${data.length === 1 ? "" : "s"} encontrado${data.length === 1 ? "" : "s"}.`;
      if (!data.length) {
        list.appendChild(make("div", "admin-panel-card", "Nenhuma ação registrada ainda."));
        return;
      }
      data.forEach(log => {
        const row = make("article", "admin-log-row");
        const date = new Date(log.created_at).toLocaleString("pt-BR");
        row.append(
          make("strong", null, `${log.action} · ${log.entity_type}${log.entity_id ? ` · #${log.entity_id}` : ""}`),
          make("small", null, `${date} · Administrador: ${log.actor_id}`),
          make("span", null, log.reason || "Sem motivo informado")
        );
        if (log.before_data || log.after_data) {
          const details = make("details", "admin-log-details");
          details.appendChild(make("summary", null, "Ver valores registrados"));
          details.appendChild(make("pre", null, JSON.stringify({antes: log.before_data, depois: log.after_data}, null, 2)));
          row.appendChild(details);
        }
        list.appendChild(row);
      });
    } catch (error) {
      status.textContent = `Não foi possível carregar os logs: ${error.message || "erro desconhecido"}`;
    } finally {
      reload.disabled = false;
    }
  }
  actionFilter.addEventListener("change", loadLogs);
  entityFilter.addEventListener("change", loadLogs);
  fromDate.addEventListener("change", loadLogs);
  toDate.addEventListener("change", loadLogs);
  reload.addEventListener("click", loadLogs);
  exportButton.addEventListener("click", () => {
    if (!currentLogs.length) {
      status.textContent = "Não há registros para exportar.";
      return;
    }
    const escapeCsv = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const header = ["id", "actor_id", "action", "entity_type", "entity_id", "reason", "created_at"];
    const rows = currentLogs.map(log => [log.id, log.actor_id, log.action, log.entity_type, log.entity_id, log.reason, log.created_at]);
    const csv = [header, ...rows].map(row => row.map(escapeCsv).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], {type: "text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = `listanime-auditoria-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  });
  loadLogs();
}

async function renderCommunity(target) {
  target.append(
    make("p", "admin-module-kicker", "GERENCIAMENTO"),
    make("h2", "admin-module-title", "Comunidade"),
    make("p", "admin-module-description", "Consulte publicações e interações e aplique status de moderação com registro no histórico administrativo.")
  );
  const toolbar = make("div", "admin-users-toolbar");
  const search = document.createElement("input");
  search.className = "admin-user-search";
  search.type = "search";
  search.placeholder = "Pesquisar publicações, comentários ou usuários...";
  const statusFilter = document.createElement("select");
  statusFilter.className = "admin-log-filter";
  [["", "Todos os status"], ["visible", "Visíveis"], ["hidden", "Ocultas"], ["pinned", "Fixadas"], ["featured", "Destacadas"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    statusFilter.appendChild(option);
  });
  const reload = make("button", null, "Atualizar");
  reload.type = "button";
  toolbar.append(search, statusFilter, reload);
  const status = make("p", "admin-message", "Carregando publicações...");
  const list = make("div", "admin-community-list");
  target.append(toolbar, status, list);
  let posts = [];
  let profiles = new Map();
  let comments = [];
  let likes = [];
  let moderation = new Map();
  let commentModeration = new Map();
  async function loadCommunity() {
    reload.disabled = true;
    list.replaceChildren();
    try {
      const [postResult, commentResult, likeResult, moderationResult, commentModerationResult] = await Promise.all([
        supabase.from("posts").select("id, user_id, content, created_at").order("created_at", {ascending: false}).limit(100),
        supabase.from("comments").select("id, post_id, user_id, content, created_at").order("created_at", {ascending: false}).limit(500),
        supabase.from("post_likes").select("post_id, user_id").limit(1000),
        supabase.from("community_post_moderation").select("post_id, is_hidden, is_pinned, is_featured, moderation_reason, moderated_by, moderated_at"),
        supabase.from("community_comment_moderation").select("comment_id, is_hidden, moderation_reason, moderated_by, moderated_at")
      ]);
      if (postResult.error) throw postResult.error;
      if (commentResult.error) throw commentResult.error;
      if (likeResult.error) throw likeResult.error;
      if (moderationResult.error) throw moderationResult.error;
      if (commentModerationResult.error) throw commentModerationResult.error;
      posts = postResult.data || [];
      comments = commentResult.data || [];
      likes = likeResult.data || [];
      moderation = new Map((moderationResult.data || []).map(item => [String(item.post_id), item]));
      commentModeration = new Map((commentModerationResult.data || []).map(item => [String(item.comment_id), item]));
      const ids = [...new Set([...posts.map(post => post.user_id), ...comments.map(comment => comment.user_id)])];
      if (ids.length) {
        const profileResult = await supabase.from("profiles").select("id, username, display_name, avatar_url").in("id", ids);
        if (profileResult.error) throw profileResult.error;
        profiles = new Map((profileResult.data || []).map(profile => [profile.id, profile]));
      }
      drawCommunity();
    } catch (error) {
      status.textContent = `Não foi possível carregar a comunidade: ${error.message || "erro desconhecido"}`;
    } finally {
      reload.disabled = false;
    }
  }
  function drawCommunity() {
    const term = search.value.trim().toLowerCase();
    list.replaceChildren();
    const filtered = posts.filter(post => {
      const profile = profiles.get(post.user_id);
      const postModeration = moderation.get(String(post.id)) || {};
      const postComments = comments.filter(comment => comment.post_id === post.id);
      const searchable = [
        post.content,
        post.user_id,
        profile?.display_name,
        profile?.username,
        ...postComments.flatMap(comment => {
          const commentProfile = profiles.get(comment.user_id);
          return [comment.content, comment.user_id, commentProfile?.display_name, commentProfile?.username];
        })
      ].filter(Boolean).join(" ").toLowerCase();
      const matchesTerm = !term || searchable.includes(term);
      const matchesStatus = !statusFilter.value ||
        (statusFilter.value === "visible" && !postModeration.is_hidden) ||
        (statusFilter.value === "hidden" && postModeration.is_hidden) ||
        (statusFilter.value === "pinned" && postModeration.is_pinned) ||
        (statusFilter.value === "featured" && postModeration.is_featured);
      return matchesTerm && matchesStatus;
    });
    status.textContent = `${filtered.length} ${filtered.length === 1 ? "publicação" : "publicações"} ${filtered.length === 1 ? "exibida" : "exibidas"}.`;
    if (!filtered.length) {
      list.appendChild(make("div", "admin-panel-card", "Nenhuma publicação encontrada."));
      return;
    }
    filtered.forEach(post => {
      const profile = profiles.get(post.user_id);
      const postModeration = moderation.get(String(post.id)) || {};
      const postComments = comments.filter(comment => comment.post_id === post.id);
      const postLikes = likes.filter(like => like.post_id === post.id);
      const row = make("article", "admin-community-row");
      row.append(
        make("strong", null, profile?.display_name || profile?.username || "Usuário"),
        make("small", null, `${new Date(post.created_at).toLocaleString("pt-BR")} · ID ${post.id}`),
        make("p", null, post.content),
        make("span", null, `${postLikes.length} curtida${postLikes.length === 1 ? "" : "s"} · ${postComments.length} comentário${postComments.length === 1 ? "" : "s"}`)
      );
      const controls = make("div", "admin-community-controls");
      const statusLabel = make("small", null, [
        postModeration.is_hidden && "Oculta",
        postModeration.is_pinned && "Fixada",
        postModeration.is_featured && "Destacada"
      ].filter(Boolean).join(" · ") || "Sem status de moderação");
      async function toggleModeration(field, label) {
        const before = {...postModeration};
        const next = {...postModeration, post_id: String(post.id), [field]: !Boolean(postModeration[field])};
        try {
          const user = (await supabase.auth.getUser()).data.user;
          if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
          next.moderated_by = user.id;
          next.moderated_at = new Date().toISOString();
          const {data, error} = await supabase.from("community_post_moderation").upsert(next).select().single();
          if (error) throw error;
          moderation.set(String(post.id), data);
          await recordAudit({
            action: `${next[field] ? "enable" : "disable"}_${field}`,
            entityType: "community_post",
            entityId: String(post.id),
            beforeData: before,
            afterData: data,
            reason: `${label} pela administração`
          });
          drawCommunity();
        } catch (error) {
          alert(`Não foi possível atualizar a publicação: ${error.message || "erro desconhecido"}`);
        }
      }
      [["is_hidden", "Ocultar"], ["is_pinned", "Fixar"], ["is_featured", "Destacar"]].forEach(([field, label]) => {
        const button = make("button", null, `${postModeration[field] ? "Remover" : label}`);
        button.type = "button";
        button.addEventListener("click", () => toggleModeration(field, label));
        controls.appendChild(button);
      });
      controls.appendChild(statusLabel);
      row.appendChild(controls);
      if (postComments.length) {
        const details = make("details", "admin-log-details");
        details.appendChild(make("summary", null, "Ver comentários"));
        postComments.forEach(comment => {
          const commentProfile = profiles.get(comment.user_id);
          const moderationStatus = commentModeration.get(String(comment.id)) || {};
          const commentRow = make("div", "admin-comment-row");
          commentRow.appendChild(make("p", null, `${commentProfile?.display_name || commentProfile?.username || "Usuário"}: ${comment.content}`));
          const commentControls = make("div", "admin-community-controls");
          const commentStatus = make("small", null, moderationStatus.is_hidden ? "Oculto" : "Visível");
          const commentButton = make("button", null, moderationStatus.is_hidden ? "Reexibir" : "Ocultar");
          commentButton.type = "button";
          commentButton.addEventListener("click", async () => {
            const before = {...moderationStatus};
            try {
              const user = (await supabase.auth.getUser()).data.user;
              if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
              const next = {
                ...moderationStatus,
                comment_id: String(comment.id),
                is_hidden: !Boolean(moderationStatus.is_hidden),
                moderated_by: user.id,
                moderated_at: new Date().toISOString()
              };
              const {data, error} = await supabase.from("community_comment_moderation").upsert(next).select().single();
              if (error) throw error;
              commentModeration.set(String(comment.id), data);
              await recordAudit({
                action: `${data.is_hidden ? "hide" : "unhide"}_comment`,
                entityType: "community_comment",
                entityId: String(comment.id),
                beforeData: before,
                afterData: data,
                reason: `${data.is_hidden ? "Ocultação" : "Reexibição"} pela administração`
              });
              drawCommunity();
            } catch (error) {
              alert(`Não foi possível atualizar o comentário: ${error.message || "erro desconhecido"}`);
            }
          });
          commentControls.append(commentButton, commentStatus);
          commentRow.appendChild(commentControls);
          details.appendChild(commentRow);
        });
        row.appendChild(details);
      }
      list.appendChild(row);
    });
  }
  search.addEventListener("input", drawCommunity);
  statusFilter.addEventListener("change", drawCommunity);
  reload.addEventListener("click", loadCommunity);
  loadCommunity();
}

async function renderReports(target) {
  target.append(
    make("p", "admin-module-kicker", "SEGURANÇA"),
    make("h2", "admin-module-title", "Moderação e denúncias"),
    make("p", "admin-module-description", "Analise denúncias da comunidade e registre cada decisão administrativa.")
  );
  const toolbar = make("div", "admin-users-toolbar");
  const statusFilter = document.createElement("select");
  statusFilter.className = "admin-log-filter";
  [["", "Todos"], ["pending", "Pendentes"], ["reviewing", "Em análise"], ["resolved", "Resolvidas"], ["dismissed", "Descartadas"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    statusFilter.appendChild(option);
  });
  const reload = make("button", null, "Atualizar");
  reload.type = "button";
  toolbar.append(statusFilter, reload);
  const status = make("p", "admin-message", "Carregando denúncias...");
  const list = make("div", "admin-reports-list");
  target.append(toolbar, status, list);
  let reports = [];
  let reporterProfiles = new Map();
  async function loadReports() {
    reload.disabled = true;
    list.replaceChildren();
    try {
      let query = supabase.from("community_reports").select("id, reporter_id, post_id, comment_id, reason, details, status, reviewed_by, reviewed_at, resolution, created_at, updated_at").order("created_at", {ascending: false}).limit(200);
      if (statusFilter.value) query = query.eq("status", statusFilter.value);
      const {data, error} = await query;
      if (error) throw error;
      reports = data || [];
      const reporterIds = [...new Set(reports.map(report => report.reporter_id).filter(Boolean))];
      if (reporterIds.length) {
        const profileResult = await supabase.from("profiles").select("id, username, display_name").in("id", reporterIds);
        if (profileResult.error) throw profileResult.error;
        reporterProfiles = new Map((profileResult.data || []).map(profile => [profile.id, profile]));
      }
      drawReports();
    } catch (error) {
      status.textContent = `Não foi possível carregar as denúncias: ${error.message || "erro desconhecido"}`;
    } finally {
      reload.disabled = false;
    }
  }
  function drawReports() {
    list.replaceChildren();
    status.textContent = `${reports.length} denúncia${reports.length === 1 ? "" : "s"} encontrada${reports.length === 1 ? "" : "s"}.`;
    if (!reports.length) {
      list.appendChild(make("div", "admin-panel-card", "Nenhuma denúncia encontrada para este filtro."));
      return;
    }
    reports.forEach(report => {
      const reporter = reporterProfiles.get(report.reporter_id);
      const card = make("article", "admin-report-row");
      const targetLabel = report.post_id ? `Publicação #${report.post_id}` : `Comentário #${report.comment_id}`;
      card.append(
        make("strong", null, `${targetLabel} · Denúncia #${report.id}`),
        make("small", null, `${reporter?.display_name || reporter?.username || "Usuário"} · ${new Date(report.created_at).toLocaleString("pt-BR")}`),
        make("span", null, `Motivo: ${report.reason}`),
        make("p", null, report.details || "Nenhum detalhe informado.")
      );
      const controls = make("div", "admin-community-controls");
      const decision = document.createElement("select");
      decision.className = "admin-log-filter";
      [["pending", "Pendente"], ["reviewing", "Em análise"], ["resolved", "Resolver"], ["dismissed", "Descartar"]].forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = report.status === value;
        decision.appendChild(option);
      });
      const save = make("button", null, "Salvar decisão");
      save.type = "button";
      save.addEventListener("click", async () => {
        save.disabled = true;
        try {
          const user = (await supabase.auth.getUser()).data.user;
          if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
          const before = {...report};
          const resolution = decision.value === "resolved" || decision.value === "dismissed"
            ? window.prompt("Informe a resolução desta denúncia:", report.resolution || "")
            : report.resolution;
          if ((decision.value === "resolved" || decision.value === "dismissed") && resolution === null) return;
          const update = {
            status: decision.value,
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
            resolution: resolution || null,
            updated_at: new Date().toISOString()
          };
          const {data, error} = await supabase.from("community_reports").update(update).eq("id", report.id).select().single();
          if (error) throw error;
          await recordAudit({
            action: "update_report",
            entityType: report.post_id ? "community_post_report" : "community_comment_report",
            entityId: String(report.id),
            beforeData: before,
            afterData: data,
            reason: `Denúncia marcada como ${decision.value}`
          });
          report = data;
          await loadReports();
        } catch (error) {
          alert(`Não foi possível salvar a decisão: ${error.message || "erro desconhecido"}`);
        } finally {
          save.disabled = false;
        }
      });
      controls.append(decision, save);
      const hideTarget = make("button", null, "Ocultar alvo");
      hideTarget.type = "button";
      hideTarget.addEventListener("click", async () => {
        if (!window.confirm(`Ocultar ${targetLabel.toLowerCase()} da comunidade?`)) return;
        hideTarget.disabled = true;
        try {
          const user = (await supabase.auth.getUser()).data.user;
          if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
          const table = report.post_id ? "community_post_moderation" : "community_comment_moderation";
          const key = report.post_id ? "post_id" : "comment_id";
          const targetId = report.post_id || report.comment_id;
          const {data: previous} = await supabase.from(table).select("*").eq(key, String(targetId)).maybeSingle();
          const payload = {
            ...(previous || {}),
            [key]: String(targetId),
            is_hidden: true,
            moderated_by: user.id,
            moderated_at: new Date().toISOString()
          };
          const {data, error} = await supabase.from(table).upsert(payload).select().single();
          if (error) throw error;
          await recordAudit({
            action: "hide_reported_target",
            entityType: report.post_id ? "community_post" : "community_comment",
            entityId: String(targetId),
            beforeData: previous,
            afterData: data,
            reason: `Alvo ocultado a partir da denúncia #${report.id}`
          });
          alert("Alvo ocultado da comunidade.");
        } catch (error) {
          alert(`Não foi possível ocultar o alvo: ${error.message || "erro desconhecido"}`);
        } finally {
          hideTarget.disabled = false;
        }
      });
      controls.appendChild(hideTarget);
      card.appendChild(controls);
      list.appendChild(card);
    });
  }
  statusFilter.addEventListener("change", loadReports);
  reload.addEventListener("click", loadReports);
  loadReports();
}

async function renderNotificationsAdmin(target) {
  target.append(
    make("p", "admin-module-kicker", "COMUNICAÇÃO"),
    make("h2", "admin-module-title", "Notificações"),
    make("p", "admin-module-description", "Envie avisos individuais e consulte o histórico de notificações criadas pela administração.")
  );
  const form = document.createElement("form");
  form.className = "admin-form admin-panel-card";
  const userId = document.createElement("input");
  userId.placeholder = "ID do usuário destinatário (UUID)";
  userId.required = true;
  const title = document.createElement("input");
  title.placeholder = "Título da notificação";
  title.maxLength = 120;
  title.required = true;
  const message = document.createElement("textarea");
  message.placeholder = "Mensagem";
  message.maxLength = 500;
  message.required = true;
  const link = document.createElement("input");
  link.placeholder = "Link interno opcional, por exemplo #comunidade";
  const send = make("button", null, "Enviar notificação");
  send.type = "submit";
  const formMessage = make("p", "admin-message");
  form.append(
    make("label", null, "Destinatário"), userId,
    make("label", null, "Título"), title,
    make("label", null, "Mensagem"), message,
    make("label", null, "Link interno"), link,
    send, formMessage
  );
  target.appendChild(form);
  const historyStatus = make("p", "admin-message", "Carregando histórico...");
  const history = make("div", "admin-notification-history");
  target.append(historyStatus, history);
  async function loadHistory() {
    const {data, error} = await supabase.from("notifications").select("id, user_id, type, title, message, link, read_at, created_at").order("created_at", {ascending: false}).limit(100);
    if (error) {
      historyStatus.textContent = `Não foi possível carregar o histórico: ${error.message || "erro desconhecido"}`;
      return;
    }
    historyStatus.textContent = `${(data || []).length} notificação${(data || []).length === 1 ? "" : "ões"} no histórico.`;
    history.replaceChildren();
    (data || []).forEach(notification => {
      const row = make("article", "admin-notification-row");
      row.append(
        make("strong", null, notification.title),
        make("small", null, `Para: ${notification.user_id} · ${new Date(notification.created_at).toLocaleString("pt-BR")}`),
        make("p", null, notification.message),
        make("span", null, notification.read_at ? "Lida" : "Não lida")
      );
      history.appendChild(row);
    });
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    send.disabled = true;
    formMessage.textContent = "Enviando...";
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
      const payload = {
        user_id: userId.value.trim(),
        actor_id: user.id,
        type: "system",
        title: title.value.trim(),
        message: message.value.trim(),
        link: link.value.trim() || null,
        metadata: {source: "admin_panel"}
      };
      const {data, error} = await supabase.from("notifications").insert(payload).select().single();
      if (error) throw error;
      await recordAudit({action: "create_notification", entityType: "notification", entityId: String(data.id), afterData: data, reason: "Notificação enviada pelo painel"});
      form.reset();
      formMessage.textContent = "Notificação enviada com sucesso.";
      loadHistory();
    } catch (error) {
      formMessage.textContent = error.message || "Não foi possível enviar a notificação.";
    } finally {
      send.disabled = false;
    }
  });
  loadHistory();
}

async function renderListsAdmin(target) {
  target.append(
    make("p", "admin-module-kicker", "CATÁLOGO PESSOAL"),
    make("h2", "admin-module-title", "Listas pessoais"),
    make("p", "admin-module-description", "Consulte o progresso dos usuários sem editar ou remover registros das listas.")
  );
  const toolbar = make("div", "admin-users-toolbar");
  const search = document.createElement("input");
  search.className = "admin-user-search";
  search.type = "search";
  search.placeholder = "Pesquisar por usuário, UUID ou ID do anime...";
  const statusFilter = document.createElement("select");
  statusFilter.className = "admin-log-filter";
  [["", "Todos os status"], ["WATCHING", "Assistindo"], ["COMPLETED", "Concluído"], ["PLANNING", "Planejado"], ["PAUSED", "Pausado"], ["DROPPED", "Abandonado"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    statusFilter.appendChild(option);
  });
  const reload = make("button", null, "Atualizar");
  reload.type = "button";
  toolbar.append(search, statusFilter, reload);
  const status = make("p", "admin-message", "Carregando listas...");
  const list = make("div", "admin-lists-list");
  target.append(toolbar, status, list);
  let entries = [];
  let profiles = new Map();
  async function loadLists() {
    reload.disabled = true;
    list.replaceChildren();
    try {
      const {data, error} = await supabase.from("anime_list").select("id, user_id, anime_id, status, score, episodes_watched, created_at, updated_at").order("updated_at", {ascending: false}).limit(500);
      if (error) throw error;
      entries = data || [];
      const ids = [...new Set(entries.map(entry => entry.user_id).filter(Boolean))];
      if (ids.length) {
        const profileResult = await supabase.from("profiles").select("id, username, display_name").in("id", ids);
        if (profileResult.error) throw profileResult.error;
        profiles = new Map((profileResult.data || []).map(profile => [profile.id, profile]));
      }
      drawLists();
    } catch (error) {
      status.textContent = `Não foi possível carregar as listas: ${error.message || "erro desconhecido"}`;
    } finally {
      reload.disabled = false;
    }
  }
  function drawLists() {
    const term = search.value.trim().toLowerCase();
    const filtered = entries.filter(entry => {
      const profile = profiles.get(entry.user_id);
      const searchable = [entry.user_id, entry.anime_id, profile?.username, profile?.display_name].filter(Boolean).join(" ").toLowerCase();
      return (!term || searchable.includes(term)) && (!statusFilter.value || entry.status === statusFilter.value);
    });
    list.replaceChildren();
    status.textContent = `${filtered.length} registro${filtered.length === 1 ? "" : "s"} encontrado${filtered.length === 1 ? "" : "s"}.`;
    if (!filtered.length) {
      list.appendChild(make("div", "admin-panel-card", "Nenhum registro encontrado."));
      return;
    }
    filtered.forEach(entry => {
      const profile = profiles.get(entry.user_id);
      const row = make("article", "admin-list-row");
      row.append(
        make("strong", null, profile?.display_name || profile?.username || "Usuário"),
        make("small", null, `Usuário: ${entry.user_id}`),
        make("span", null, `AniList #${entry.anime_id} · Status: ${entry.status}`),
        make("span", null, `Nota: ${entry.score ?? "Não avaliado"} · Episódios: ${entry.episodes_watched ?? 0}`),
        make("small", null, `Atualizado: ${new Date(entry.updated_at || entry.created_at).toLocaleString("pt-BR")}`)
      );
      list.appendChild(row);
    });
  }
  search.addEventListener("input", drawLists);
  statusFilter.addEventListener("change", drawLists);
  reload.addEventListener("click", loadLists);
  loadLists();
}

async function renderAnalytics(target) {
  target.append(
    make("p", "admin-module-kicker", "INDICADORES"),
    make("h2", "admin-module-title", "Analytics e relatórios"),
    make("p", "admin-module-description", "Visualize indicadores agregados do ListAnime sem expor conteúdo individual dos usuários.")
  );
  const refresh = make("button", null, "Atualizar indicadores");
  refresh.type = "button";
  const status = make("p", "admin-message", "Carregando indicadores...");
  const grid = make("div", "admin-stats-grid");
  target.append(refresh, status, grid);
  const metrics = [
    ["profiles", "Usuários cadastrados", "Total de perfis"],
    ["posts", "Publicações", "Total na comunidade"],
    ["comments", "Comentários", "Interações publicadas"],
    ["anime_list", "Itens nas listas", "Registros de acompanhamento"],
    ["community_reports", "Denúncias", "Todas as denúncias"],
    ["notifications", "Notificações", "Avisos criados"],
    ["admin_audit_logs", "Ações auditadas", "Registros administrativos"],
    ["anime_overrides", "Animes personalizados", "Overrides cadastrados"]
  ];
  async function loadAnalytics() {
    refresh.disabled = true;
    grid.replaceChildren();
    try {
      const results = await Promise.all(metrics.map(([table]) =>
        supabase.from(table).select("*", {count: "exact", head: true})
      ));
      const failed = results.find(result => result.error);
      if (failed?.error) throw failed.error;
      metrics.forEach(([table, label, description], index) => {
        const card = make("article", "admin-stat");
        card.append(
          make("span", "admin-stat-label", label),
          make("strong", "admin-stat-value", String(results[index].count ?? 0)),
          make("small", "admin-stat-description", description)
        );
        grid.appendChild(card);
      });
      status.textContent = `Atualizado em ${new Date().toLocaleString("pt-BR")}.`;
    } catch (error) {
      status.textContent = `Não foi possível carregar os indicadores: ${error.message || "erro desconhecido"}`;
    } finally {
      refresh.disabled = false;
    }
  }
  refresh.addEventListener("click", loadAnalytics);
  loadAnalytics();
}

async function renderSecurity(target) {
  target.append(
    make("p", "admin-module-kicker", "PROTEÇÃO"),
    make("h2", "admin-module-title", "Segurança e monitoramento"),
    make("p", "admin-module-description", "Verifique o estado da sessão, do acesso administrativo e das funções protegidas sem expor chaves secretas.")
  );
  const refresh = make("button", null, "Atualizar verificações");
  refresh.type = "button";
  const status = make("p", "admin-message", "Verificando segurança...");
  const list = make("div", "admin-security-list");
  target.append(refresh, status, list);
  async function loadSecurity() {
    refresh.disabled = true;
    list.replaceChildren();
    try {
      const [{data: sessionResult}, adminResult, ownerResult] = await Promise.all([
        supabase.auth.getSession(),
        supabase.rpc("is_admin"),
        supabase.rpc("is_admin_owner")
      ]);
      const user = sessionResult?.session?.user;
      let role = null;
      if (user) {
        const roleResult = await supabase.from("admin_roles").select("role, updated_at").eq("user_id", user.id).maybeSingle();
        if (roleResult.error) throw roleResult.error;
        role = roleResult.data;
      }
      const checks = [
        ["Sessão autenticada", Boolean(user), user ? `Usuário ${user.id}` : "Nenhuma sessão ativa"],
        ["Acesso administrativo", adminResult.data === true, adminResult.data === true ? "is_admin() confirmou o acesso" : "Acesso administrativo não confirmado"],
        ["Acesso de proprietário", ownerResult.data === true, ownerResult.data === true ? "is_admin_owner() confirmou o acesso" : "Usuário não é owner"],
        ["Cargo carregado", Boolean(role?.role), role?.role ? `Cargo atual: ${role.role}` : "Nenhum cargo encontrado"],
        ["Chaves secretas", true, "Nenhuma service_role ou chave secreta é exibida no frontend"]
      ];
      checks.forEach(([label, ok, detail]) => {
        const row = make("div", "admin-status-row");
        row.append(make("span", null, label), make("span", ok ? "admin-status-ok" : "admin-security-warning", `${ok ? "OK" : "Atenção"} · ${detail}`));
        list.appendChild(row);
      });
      status.textContent = `Verificação concluída em ${new Date().toLocaleString("pt-BR")}.`;
    } catch (error) {
      status.textContent = `Não foi possível concluir as verificações: ${error.message || "erro desconhecido"}`;
    } finally {
      refresh.disabled = false;
    }
  }
  refresh.addEventListener("click", loadSecurity);
  loadSecurity();
}

async function renderContentAdmin(target) {
  target.append(
    make("p", "admin-module-kicker", "EDITORIAL"),
    make("h2", "admin-module-title", "Gerenciamento de conteúdo"),
    make("p", "admin-module-description", "Edite textos públicos do ListAnime sem alterar o código-fonte.")
  );
  const form = document.createElement("form");
  form.className = "admin-form admin-panel-card";
  const heroTitle = document.createElement("input");
  const heroDescription = document.createElement("textarea");
  const heroBanner = document.createElement("input");
  heroBanner.type = "file";
  heroBanner.accept = allowedTypes.join(",");
  const seoTitle = document.createElement("input");
  const seoDescription = document.createElement("textarea");
  const catalogTitle = document.createElement("input");
  const listTitle = document.createElement("input");
  const communityTitle = document.createElement("input");
  const footerCopyright = document.createElement("input");
  const footerLanguages = document.createElement("input");
  const aboutContent = document.createElement("textarea");
  const contactContent = document.createElement("textarea");
  const contactEmail = document.createElement("input");
  const termsContent = document.createElement("textarea");
  const privacyContent = document.createElement("textarea");
  [["Título principal", heroTitle], ["Descrição principal", heroDescription], ["Título do catálogo", catalogTitle], ["Título da Minha Lista", listTitle], ["Título da Comunidade", communityTitle], ["Título SEO da página", seoTitle], ["Descrição SEO", seoDescription], ["Texto do rodapé", footerCopyright], ["Idiomas do rodapé", footerLanguages], ["Texto da página Sobre", aboutContent], ["Texto da página Contato", contactContent], ["E-mail de contato", contactEmail], ["Termos de Uso", termsContent], ["Política de Privacidade", privacyContent]].forEach(([label, field]) => {
    form.appendChild(make("label", null, label));
    field.required = true;
    field.maxLength = field.tagName === "TEXTAREA" ? 20000 : 500;
    form.appendChild(field);
  });
  form.append(make("label", "admin-file-field", "Novo banner do hero"), heroBanner);
  const save = make("button", null, "Salvar conteúdo");
  save.type = "submit";
  const message = make("p", "admin-message", "Carregando conteúdo...");
  form.append(save, message);
  target.appendChild(form);
  let original = {};
  try {
    const keys = ["home_hero", "catalog", "my_list", "community", "seo", "footer", "about", "contact", "terms", "privacy"];
    const {data, error} = await supabase.from("site_content").select("content_key, content_value, updated_at").in("content_key", keys);
    if (error) throw error;
    const byKey = new Map((data || []).map(item => [item.content_key, item.content_value || {}]));
    original = Object.fromEntries(keys.map(key => [key, byKey.get(key) || {}]));
    heroTitle.value = original.home_hero.title || "";
    heroDescription.value = original.home_hero.description || "";
    catalogTitle.value = original.catalog.title || "Animes em destaque";
    listTitle.value = original.my_list.title || "Minha Lista";
    communityTitle.value = original.community.title || "Comunidade ListAnime 🌎";
    seoTitle.value = original.seo.title || document.title;
    seoDescription.value = original.seo.description || "Sua comunidade de animes.";
    footerCopyright.value = original.footer.copyright || "";
    footerLanguages.value = original.footer.languages || "";
    aboutContent.value = original.about.content || "Conheça o ListAnime, uma comunidade para descobrir animes e compartilhar recomendações.";
    contactContent.value = original.contact.content || "Entre em contato com a equipe do ListAnime.";
    contactEmail.value = original.contact.email || "";
    termsContent.value = original.terms.content || "Use este espaço para publicar os termos de uso do ListAnime.";
    privacyContent.value = original.privacy.content || "Use este espaço para publicar a política de privacidade do ListAnime.";
    if (original.home_hero.banner_url) {
      const currentBanner = document.createElement("small");
      currentBanner.textContent = "Banner atual configurado. Selecione um novo arquivo para substituir.";
      form.insertBefore(currentBanner, save);
    }
    message.textContent = "Conteúdo carregado.";
  } catch (error) {
    message.textContent = `Não foi possível carregar o conteúdo: ${error.message || "execute site-content.sql"}`;
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    save.disabled = true;
    message.textContent = "Salvando...";
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
      const uploadedBanner = await uploadAsset(heroBanner.files[0], "content/hero-banner");
      const updates = [
        {content_key: "home_hero", content_value: {title: heroTitle.value.trim(), description: heroDescription.value.trim(), banner_url: uploadedBanner || original.home_hero.banner_url || null}, updated_by: user.id},
        {content_key: "catalog", content_value: {title: catalogTitle.value.trim()}, updated_by: user.id},
        {content_key: "my_list", content_value: {title: listTitle.value.trim()}, updated_by: user.id},
        {content_key: "community", content_value: {title: communityTitle.value.trim()}, updated_by: user.id},
        {content_key: "seo", content_value: {title: seoTitle.value.trim(), description: seoDescription.value.trim()}, updated_by: user.id},
        {content_key: "footer", content_value: {copyright: footerCopyright.value.trim(), languages: footerLanguages.value.trim()}, updated_by: user.id},
        {content_key: "about", content_value: {content: aboutContent.value.trim()}, updated_by: user.id},
        {content_key: "contact", content_value: {content: contactContent.value.trim(), email: contactEmail.value.trim()}, updated_by: user.id},
        {content_key: "terms", content_value: {content: termsContent.value.trim()}, updated_by: user.id},
        {content_key: "privacy", content_value: {content: privacyContent.value.trim()}, updated_by: user.id}
      ];
      const {data, error} = await supabase.from("site_content").upsert(updates).select();
      if (error) throw error;
      await recordAudit({action: "update", entityType: "site_content", entityId: "home_hero,catalog,my_list,community,seo,footer,about,contact,terms,privacy", beforeData: original, afterData: data, reason: "Conteúdo público atualizado"});
      message.textContent = "Conteúdo salvo. Recarregue a página pública para visualizar.";
    } catch (error) {
      message.textContent = error.message || "Não foi possível salvar o conteúdo.";
    } finally {
      save.disabled = false;
    }
  });
  renderArticlesAdmin(target);
}

async function renderArticlesAdmin(target) {
  target.append(
    make("h3", null, "Notícias e artigos"),
    make("p", "admin-module-description", "Crie rascunhos, publique artigos e arquive conteúdos editoriais.")
  );
  const form = document.createElement("form");
  form.className = "admin-form admin-panel-card";
  const title = document.createElement("input");
  const slug = document.createElement("input");
  const excerpt = document.createElement("textarea");
  const content = document.createElement("textarea");
  const cover = document.createElement("input");
  cover.type = "file";
  cover.accept = allowedTypes.join(",");
  const publishAt = document.createElement("input");
  publishAt.type = "datetime-local";
  const statusField = document.createElement("select");
  let editingArticle = null;
  [["draft", "Rascunho"], ["published", "Publicado"], ["archived", "Arquivado"]].forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    statusField.appendChild(option);
  });
  [["Título", title], ["Slug", slug], ["Resumo", excerpt], ["Conteúdo", content]].forEach(([label, field]) => {
    form.append(make("label", null, label), field);
    field.required = label !== "Resumo";
    field.maxLength = label === "Conteúdo" ? 20000 : 500;
  });
  form.append(make("label", "admin-file-field", "Capa opcional"), cover, make("label", null, "Status"), statusField, make("label", null, "Publicar em (opcional)"), publishAt);
  const create = make("button", null, "Salvar artigo");
  create.type = "submit";
  const cancelEdit = make("button", null, "Cancelar edição");
  cancelEdit.type = "button";
  cancelEdit.hidden = true;
  cancelEdit.style.background = "#4b3a6c";
  const preview = make("button", null, "Pré-visualizar");
  preview.type = "button";
  preview.style.background = "#6d45b5";
  const formStatus = make("p", "admin-message");
  form.append(create, cancelEdit, preview, formStatus);
  const listStatus = make("p", "admin-message", "Carregando artigos...");
  const list = make("div", "admin-articles-list");
  const toolbar = make("div", "admin-users-toolbar");
  const search = document.createElement("input");
  search.className = "admin-user-search";
  search.placeholder = "Pesquisar por título, slug ou resumo...";
  search.maxLength = 120;
  const statusFilter = document.createElement("select");
  statusFilter.className = "admin-log-filter";
  [["all", "Todos os status"], ["draft", "Rascunhos"], ["published", "Publicados"], ["archived", "Arquivados"]].forEach(([value, label]) => {
    const option = document.createElement("option"); option.value = value; option.textContent = label; statusFilter.appendChild(option);
  });
  toolbar.append(search, statusFilter);
  target.append(form, toolbar, listStatus, list);
  let articles = [];
  function renderArticleList() {
    const query = search.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;
    const filtered = articles.filter(article => {
      const matchesQuery = !query || [article.title, article.slug, article.excerpt].some(value => String(value || "").toLowerCase().includes(query));
      return matchesQuery && (selectedStatus === "all" || article.status === selectedStatus);
    });
    list.replaceChildren();
    listStatus.textContent = `${filtered.length} de ${articles.length} artigo${articles.length === 1 ? "" : "s"}.`;
    filtered.forEach(article => {
      renderArticle(article);
    });
  }
  search.addEventListener("input", renderArticleList);
  statusFilter.addEventListener("change", renderArticleList);
  preview.addEventListener("click", () => {
    const overlay = make("div", "admin-preview-overlay");
    const dialog = make("article", "admin-preview-dialog");
    const actions = make("div", "admin-preview-actions");
    const close = make("button", null, "Fechar pré-visualização");
    close.type = "button";
    close.addEventListener("click", () => overlay.remove());
    actions.appendChild(close);
    const previewTitle = make("h2", null, title.value.trim() || "Sem título");
    const previewDate = make("small", null, editingArticle?.published_at ? new Date(editingArticle.published_at).toLocaleDateString("pt-BR") : "Pré-visualização");
    dialog.append(actions, previewTitle, previewDate);
    const selectedCover = cover.files?.[0];
    const appendBody = (coverUrl = editingArticle?.cover_url) => {
      if (coverUrl) {
        const image = document.createElement("img");
        image.src = coverUrl;
        image.alt = title.value.trim() || "Capa do artigo";
        dialog.appendChild(image);
      }
      if (excerpt.value.trim()) dialog.appendChild(make("p", null, excerpt.value.trim()));
      dialog.appendChild(make("p", null, content.value.trim() || "Sem conteúdo ainda."));
      overlay.appendChild(dialog);
      document.body.appendChild(overlay);
    };
    if (selectedCover) {
      const reader = new FileReader();
      reader.onload = () => appendBody(reader.result);
      reader.readAsDataURL(selectedCover);
    } else {
      appendBody();
    }
  });
  function renderArticle(article) {
    const row = make("article", "admin-article-row");
    const schedule = article.published_at ? ` · ${new Date(article.published_at).toLocaleString("pt-BR")}` : "";
    row.append(make("strong", null, article.title), make("small", null, `${article.slug} · ${article.status}${schedule}`), make("p", null, article.excerpt || "Sem resumo."));
    const controls = make("div", "admin-community-controls");
    const edit = make("button", null, "Editar");
    edit.type = "button";
    edit.addEventListener("click", () => {
      editingArticle = article;
      title.value = article.title || "";
      slug.value = article.slug || "";
      excerpt.value = article.excerpt || "";
      content.value = article.content || "";
      statusField.value = article.status || "draft";
      publishAt.value = article.published_at ? new Date(article.published_at).toISOString().slice(0, 16) : "";
      cover.value = "";
      create.textContent = "Atualizar artigo";
      cancelEdit.hidden = false;
      formStatus.textContent = `Editando: ${article.title}`;
      form.scrollIntoView({behavior: "smooth", block: "start"});
    });
    const change = document.createElement("select");
    change.className = "admin-log-filter";
    [["draft", "Rascunho"], ["published", "Publicado"], ["archived", "Arquivado"]].forEach(([value, label]) => {
      const option = document.createElement("option"); option.value = value; option.textContent = label; option.selected = article.status === value; change.appendChild(option);
    });
    const saveStatus = make("button", null, "Atualizar status");
    saveStatus.type = "button";
    saveStatus.addEventListener("click", async () => {
      saveStatus.disabled = true;
      try {
        const before = {...article};
        const {data: updated, error: updateError} = await supabase.from("site_articles").update({status: change.value, updated_at: new Date().toISOString()}).eq("id", article.id).select().single();
        if (updateError) throw updateError;
        await recordAudit({action: "update", entityType: "site_article", entityId: String(article.id), beforeData: before, afterData: updated, reason: "Status de artigo atualizado"});
        loadArticles();
      } catch (error) { listStatus.textContent = error.message || "Não foi possível atualizar o artigo."; } finally { saveStatus.disabled = false; }
    });
    controls.append(edit, change, saveStatus); row.appendChild(controls); list.appendChild(row);
  }
  async function loadArticles() {
    const {data, error} = await supabase.from("site_articles").select("id, slug, title, excerpt, content, status, cover_url, author_id, published_at, created_at, updated_at").order("created_at", {ascending: false}).limit(100);
    if (error) {
      listStatus.textContent = `Não foi possível carregar artigos: ${error.message || "execute site-articles.sql"}`;
      return;
    }
    articles = data || [];
    renderArticleList();
  }
  cancelEdit.addEventListener("click", () => {
    editingArticle = null;
    form.reset();
    create.textContent = "Salvar artigo";
    cancelEdit.hidden = true;
    formStatus.textContent = "Edição cancelada.";
  });
  form.addEventListener("submit", async event => {
    event.preventDefault(); create.disabled = true; formStatus.textContent = "Salvando...";
    try {
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
      const newCoverUrl = await uploadAsset(cover.files[0], `content/article-cover-${editingArticle?.id || "new"}`);
      const payload = {slug: slug.value.trim(), title: title.value.trim(), excerpt: excerpt.value.trim() || null, content: content.value.trim(), status: statusField.value, published_at: publishAt.value ? new Date(publishAt.value).toISOString() : null, updated_at: new Date().toISOString()};
      if (newCoverUrl) payload.cover_url = newCoverUrl;
      if (editingArticle) {
        const before = {...editingArticle};
        const {data, error} = await supabase.from("site_articles").update(payload).eq("id", editingArticle.id).select().single();
        if (error) throw error;
        await recordAudit({action: "update", entityType: "site_article", entityId: String(data.id), beforeData: before, afterData: data, reason: "Artigo editado pelo painel"});
        editingArticle = null;
        form.reset();
        create.textContent = "Salvar artigo";
        cancelEdit.hidden = true;
        formStatus.textContent = "Artigo atualizado.";
      } else {
        const coverUrl = newCoverUrl || null;
        const insertPayload = {...payload, cover_url: coverUrl, author_id: user.id};
        const {data, error} = await supabase.from("site_articles").insert(insertPayload).select().single();
        if (error) throw error;
        await recordAudit({action: "create", entityType: "site_article", entityId: String(data.id), afterData: data, reason: "Artigo criado pelo painel"});
        form.reset();
        formStatus.textContent = "Artigo salvo.";
      }
      loadArticles();
    } catch (error) { formStatus.textContent = error.message || "Não foi possível salvar o artigo."; } finally { create.disabled = false; }
  });
  loadArticles();
}

function buildSettingsForm(area) {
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
  form.append(
    createFileField("adminLogo", "Logo principal", currentSettings.logo_url),
    createFileField("adminMobileLogo", "Logo para celular", currentSettings.mobile_logo_url),
    createFileField("adminFavicon", "Favicon", currentSettings.favicon_url)
  );
  const save = make("button", null, "Salvar identidade visual");
  save.type = "submit";
  const message = make("p", "admin-message");
  form.append(save, message);

  form.addEventListener("submit", async event => {
    event.preventDefault();
    save.disabled = true;
    message.textContent = "Salvando...";
    try {
      const logo = await uploadAsset(document.getElementById("adminLogo").files[0], "branding/logo");
      const mobileLogo = await uploadAsset(document.getElementById("adminMobileLogo").files[0], "branding/logo-mobile");
      const favicon = await uploadAsset(document.getElementById("adminFavicon").files[0], "branding/favicon");
      const user = (await supabase.auth.getUser()).data.user;
      if (!user) throw new Error("Sua sessão expirou. Entre novamente.");
      const update = {
        id: "default",
        site_name: siteName.value.trim(),
        primary_color: primary.value,
        secondary_color: secondary.value,
        background_color: background.value,
        updated_by: user.id,
        updated_at: new Date().toISOString()
      };
      if (logo) update.logo_url = logo;
      if (mobileLogo) update.mobile_logo_url = mobileLogo;
      if (favicon) update.favicon_url = favicon;
      const { error } = await supabase.from("site_settings").upsert(update).select().single();
      if (error) throw error;
      currentSettings = {...currentSettings, ...update};
      message.textContent = "Configurações salvas. Recarregue a página para visualizar.";
    } catch (error) {
      console.error(error);
      message.textContent = error.message || "Não foi possível salvar.";
    } finally {
      save.disabled = false;
    }
  });
  area.appendChild(form);
}

function renderModule(key, target) {
  target.replaceChildren();
  if (key === "overview") return renderOverview(target);
  if (key === "users") return renderUsers(target);
  if (key === "animes") return renderAnimes(target);
  if (key === "permissions") return renderPermissions(target);
  if (key === "logs") return renderLogs(target);
  if (key === "community") return renderCommunity(target);
  if (key === "moderation") return renderReports(target);
  if (key === "notifications") return renderNotificationsAdmin(target);
  if (key === "lists") return renderListsAdmin(target);
  if (key === "analytics") return renderAnalytics(target);
  if (key === "security") return renderSecurity(target);
  if (key === "content") return renderContentAdmin(target);
  if (key === "settings") {
    target.append(
      make("p", "admin-module-kicker", "IDENTIDADE DO SITE"),
      make("h2", "admin-module-title", "Configurações gerais"),
      make("p", "admin-module-description", "Altere nome, logotipos, favicon e cores sem editar o código."),
      make("section", "admin-panel-card")
    );
    buildSettingsForm(target.lastElementChild);
    return;
  }
  const data = {
    users: ["Gerenciamento de usuários", "Controle de perfis, cargos, permissões, suspensões e histórico." , ["Pesquisar usuários", "Visualizar perfis", "Cargos e permissões", "Suspensões e banimentos"]],
    animes: ["Gerenciamento de animes", "Organização do catálogo e edição dos conteúdos próprios do ListAnime.", ["Importar dados da AniList", "Editar capas e banners", "Gerenciar destaques", "Relacionar animes"]],
    community: ["Gerenciamento da comunidade", "Controle de publicações, comentários e interações.", ["Pesquisar publicações", "Ocultar conteúdo", "Gerenciar comentários", "Filtros de comunidade"]],
    moderation: ["Moderação e denúncias", "Central de segurança para analisar denúncias e aplicar decisões registradas.", ["Fila de denúncias", "Classificação por gravidade", "Advertências", "Histórico de decisões"]],
    lists: ["Listas pessoais", "Consulta administrativa das listas e do progresso dos usuários.", ["Listas assistindo", "Listas concluídas", "Progresso de episódios", "Detecção de inconsistências"]],
    notifications: ["Notificações", "Central para avisos individuais, gerais e automáticos.", ["Avisos gerais", "Notificações por grupo", "Modelos de mensagens", "Histórico de envios"]],
    content: ["Gerenciamento de conteúdo", "Editor seguro para páginas e conteúdos institucionais.", ["Página inicial", "Banners", "Notícias e artigos", "SEO e páginas institucionais"]],
    analytics: ["Analytics e relatórios", "Indicadores de crescimento e utilização do ListAnime.", ["Usuários ativos", "Animes mais acessados", "Publicações populares", "Exportação CSV"]],
    security: ["Segurança e monitoramento", "Acompanhamento de autenticação, RLS, APIs e armazenamento.", ["Sessões", "Tentativas de login", "Políticas RLS", "Alertas de segurança"]],
    logs: ["Logs e auditoria", "Registro protegido das ações administrativas e alterações importantes.", ["Ações administrativas", "Alterações de permissões", "Filtros por período", "Exportação de registros"]]
  }[key];
  renderPlaceholder(target, data[0], data[1], data[2]);
}

async function renderAdminPage() {
  if (renderingAdmin) return;
  renderingAdmin = true;
  const mount = document.getElementById("adminMount");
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
    mount.appendChild(denied);
    renderingAdmin = false;
    return;
  }
  try {
    currentSettings = await loadSettings();
    const shell = make("section", "admin-page admin-shell");
    shell.id = "adminPage";
    const sidebar = make("aside", "admin-sidebar");
    sidebar.append(make("div", "admin-brand", "LISTANIME <span>ADMIN</span>"), make("p", "admin-sidebar-subtitle", "Central de gerenciamento"));
    const nav = make("nav", "admin-sidebar-nav");
    const content = make("div", "admin-content");
    const moduleTarget = make("div", "admin-module-target");
    moduleDefinitions.forEach(([key, label, group], index) => {
      const button = make("button", `admin-nav-button${index === 0 ? " active" : ""}`);
      button.type = "button";
      button.dataset.module = key;
      button.append(make("small", null, group), make("strong", null, label));
      button.addEventListener("click", () => {
        nav.querySelectorAll(".admin-nav-button").forEach(item => item.classList.remove("active"));
        button.classList.add("active");
        renderModule(key, moduleTarget);
      });
      nav.appendChild(button);
    });
    sidebar.appendChild(nav);
    content.append(make("div", "admin-content-header"), moduleTarget);
    shell.append(sidebar, content);
    mount.appendChild(shell);
    renderModule("overview", moduleTarget);
  } catch (error) {
    console.error("Não foi possível ler site_settings:", error);
    currentSettings = defaultSettings();
    const area = make("section", "admin-page");
    area.id = "adminPage";
    area.appendChild(make("p", "admin-message", "Não foi possível carregar as configurações do painel."));
    mount.appendChild(area);
  } finally {
    renderingAdmin = false;
  }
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

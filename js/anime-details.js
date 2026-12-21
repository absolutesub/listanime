import { supabase } from "./supabase.js";

const endpoint = "https://graphql.anilist.co";
const timeoutMs = 15000;

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function validImage(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".anilist.co")
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function validCustomImage(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

async function fetchAnime(id) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        id
        title { romaji english native userPreferred }
        synonyms
        description(asHtml: false)
        type
        format
        episodes
        duration
        averageScore
        popularity
        favourites
        status
        season
        seasonYear
        startDate { year month day }
        endDate { year month day }
        source
        genres
        tags { name }
        studios { nodes { name } }
        coverImage { extraLarge large }
        bannerImage
        trailer { id site thumbnail }
        relations {
          edges {
            relationType
            node {
              id
              type
              title { romaji english native }
              coverImage { large }
            }
          }
        }
        characters(sort: ROLE, perPage: 8) {
          edges {
            role
            node {
              name { full native }
              image { large }
            }
          }
        }
      }
    }
  `;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables: { id: Number(id) } }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error("A AniList não respondeu corretamente.");
    const result = await response.json();
    if (result.errors) throw new Error("A consulta da AniList falhou.");
    return result.data?.Media || null;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("A consulta demorou muito para responder.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function titleOf(anime) {
  return anime.title?.english || anime.title?.romaji || anime.title?.native || "Anime sem título";
}

function titleOfNode(node) {
  return node.title?.english || node.title?.romaji || node.title?.native || "Anime";
}

function valueOf(value, fallback = "N/A") {
  return value === null || value === undefined || value === "" ? fallback : String(value);
}

function dateOf(date) {
  if (!date?.year) return "N/A";
  const month = date.month ? String(date.month).padStart(2, "0") : "01";
  const day = date.day ? String(date.day).padStart(2, "0") : "01";
  return `${day}/${month}/${date.year}`;
}

function showMainSections(show) {
  ["homeTemporada", "catalogo", "minhaLista", "comunidade"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.hidden = show;
  });
}

function showDetailsArea(show) {
  const area = document.getElementById("animeDetalhes");
  if (area) area.hidden = !show;
  return area;
}

function backButton() {
  const button = makeElement("button", "detail-back", "← Voltar aos animes");
  button.type = "button";
  button.addEventListener("click", () => {
    window.location.hash = "catalogo";
  });
  return button;
}

function renderError(area, message) {
  area.replaceChildren(makeElement("p", "detail-status", message), backButton());
}

function renderInfoItem(container, label, value) {
  const item = makeElement("p", "anime-detail-item");
  item.append(
    makeElement("strong", null, `${label}: `),
    document.createTextNode(valueOf(value))
  );
  container.appendChild(item);
}

function renderRelated(container, anime) {
  const edges = anime.relations?.edges?.filter(edge => edge.node?.type === "ANIME") || [];
  if (!edges.length) return;

  container.appendChild(makeElement("h2", "detail-section-title", "Animes relacionados"));
  const grid = makeElement("div", "related-grid");
  edges.forEach(edge => {
    const node = edge.node;
    const card = makeElement("a", "related-card");
    card.href = `#anime/${node.id}`;
    const image = document.createElement("img");
    image.src = validImage(node.coverImage?.large);
    image.alt = titleOfNode(node);
    image.loading = "lazy";
    card.append(image, makeElement("strong", null, titleOfNode(node)), makeElement("small", null, edge.relationType));
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

function renderCharacters(container, anime) {
  const edges = anime.characters?.edges || [];
  if (!edges.length) return;

  container.appendChild(makeElement("h2", "detail-section-title", "Personagens principais"));
  const grid = makeElement("div", "characters-grid");
  edges.forEach(edge => {
    const character = edge.node;
    const card = makeElement("article", "character-card");
    const image = document.createElement("img");
    image.src = validImage(character.image?.large);
    image.alt = character.name?.full || "Personagem";
    image.loading = "lazy";
    card.append(
      image,
      makeElement("strong", null, character.name?.full || "Personagem"),
      makeElement("small", null, edge.role || "")
    );
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

async function openAnimePage(id) {
  const area = showDetailsArea(true);
  if (!area) return;
  showMainSections(true);
  area.replaceChildren(makeElement("p", "detail-status", "Carregando detalhes do anime..."));

  try {
    const anime = await fetchAnime(id);
    if (!anime) {
      renderError(area, "Anime não encontrado na AniList.");
      return;
    }

    let override = null;
    try {
      const result = await supabase
        .from("anime_overrides")
        .select("custom_title, custom_synopsis, custom_cover_url, custom_banner_url, custom_trailer_url")
        .eq("anilist_id", anime.id)
        .maybeSingle();
      if (!result.error) override = result.data;
    } catch (overrideError) {
      console.warn("Não foi possível carregar personalizações do anime:", overrideError);
    }
    const title = override?.custom_title || titleOf(anime);
    const page = makeElement("div", "anime-detail-page");
    const hero = makeElement("article", "anime-detail-card");
    const image = document.createElement("img");
    image.src = validCustomImage(override?.custom_cover_url) || validImage(anime.coverImage?.extraLarge || anime.coverImage?.large);
    image.alt = title;
    image.loading = "lazy";

    const content = makeElement("div", "anime-detail-content");
    content.appendChild(makeElement("h1", "anime-detail-title", title));
    if (anime.synonyms?.length) {
      content.appendChild(makeElement("p", "anime-detail-alternatives", anime.synonyms.join(" · ")));
    }

    const quick = makeElement("p", "anime-detail-meta");
    quick.textContent = [
      `${anime.episodes ?? "?"} episódios`,
      `Nota: ${anime.averageScore ?? "N/A"}`,
      valueOf(anime.status),
      valueOf(anime.seasonYear)
    ].join(" · ");

    const genres = makeElement("p", "anime-detail-genres", `Gêneros: ${anime.genres?.length ? anime.genres.join(", ") : "N/A"}`);
    content.append(quick, genres);
    hero.append(image, content);

    const information = makeElement("section", "detail-section");
    information.appendChild(makeElement("h2", "detail-section-title", "Informações"));
    const infoPanel = makeElement("div", "anime-detail-panel");
    renderInfoItem(infoPanel, "Tipo", anime.format || anime.type);
    renderInfoItem(infoPanel, "Duração", anime.duration ? `${anime.duration} min` : null);
    renderInfoItem(infoPanel, "Fonte", anime.source);
    renderInfoItem(infoPanel, "Estúdios", anime.studios?.nodes?.map(studio => studio.name).join(", "));
    renderInfoItem(infoPanel, "Início", dateOf(anime.startDate));
    renderInfoItem(infoPanel, "Fim", dateOf(anime.endDate));
    information.appendChild(infoPanel);

    const statistics = makeElement("section", "detail-section");
    statistics.appendChild(makeElement("h2", "detail-section-title", "Estatísticas"));
    const statsPanel = makeElement("div", "anime-detail-panel");
    renderInfoItem(statsPanel, "Nota", anime.averageScore);
    renderInfoItem(statsPanel, "Popularidade", anime.popularity);
    renderInfoItem(statsPanel, "Favoritos", anime.favourites);
    statistics.appendChild(statsPanel);

    const synopsis = makeElement("section", "detail-section");
    const synopsisText = makeElement("p", "anime-detail-description synopsis-collapsed", override?.custom_synopsis || anime.description || "Sinopse não disponível.");
    const synopsisToggle = makeElement("button", "synopsis-toggle", "Mostrar sinopse completa");
    synopsisToggle.type = "button";
    synopsisToggle.addEventListener("click", () => {
      const expanded = synopsisText.classList.toggle("synopsis-expanded");
      synopsisToggle.textContent = expanded ? "Ocultar sinopse" : "Mostrar sinopse completa";
    });
    synopsis.append(makeElement("h2", "detail-section-title", "Sinopse"), synopsisText, synopsisToggle);

    const trailer = makeElement("section", "detail-section");
    trailer.appendChild(makeElement("h2", "detail-section-title", "Trailer"));
    const customTrailerId = /^[A-Za-z0-9_-]{6,20}$/.test(override?.custom_trailer_url || "") ? override.custom_trailer_url : "";
    const trailerId = customTrailerId || (anime.trailer?.site === "youtube" ? anime.trailer.id : "");
    if (trailerId) {
      const frame = document.createElement("iframe");
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailerId)}`;
      frame.title = `Trailer de ${title}`;
      frame.loading = "lazy";
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      trailer.appendChild(frame);
    } else {
      trailer.appendChild(makeElement("p", "detail-status", "Trailer não disponível."));
    }

    const tags = makeElement("section", "detail-section");
    tags.appendChild(makeElement("h2", "detail-section-title", "Tags"));
    const tagList = makeElement("div", "anime-tag-list");
    (anime.tags || []).slice(0, 12).forEach(tag => {
      tagList.appendChild(makeElement("span", "anime-tag", tag.name));
    });
    if (!tagList.children.length) {
      tagList.appendChild(makeElement("span", "anime-tag", "Sem tags cadastradas"));
    }
    tags.appendChild(tagList);

    const extra = makeElement("section", "detail-section");
    renderRelated(extra, anime);
    renderCharacters(extra, anime);

    const banner = validCustomImage(override?.custom_banner_url) || validImage(anime.bannerImage);
    if (banner) page.style.setProperty("--anime-banner", `url("${banner}")`);
    page.append(hero, information, statistics, synopsis, trailer, tags, extra);
    area.replaceChildren(backButton(), page);
  } catch (error) {
    console.error("Erro ao carregar detalhes do anime:", error);
    renderError(area, "Não foi possível carregar os detalhes do anime.");
  }
}

function handleRoute() {
  if (window.location.hash === "#admin") {
    return;
  }
  const match = window.location.hash.match(/^#anime\/(\d+)$/);
  if (match) {
    openAnimePage(match[1]);
    return;
  }
  showDetailsArea(false);
}

window.addEventListener("hashchange", handleRoute);
handleRoute();

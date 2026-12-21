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
    if (url.protocol !== "https:" || !url.hostname.endsWith(".anilist.co")) {
      return "";
    }
    return url.href;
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
        title {
          romaji
          english
          native
        }
        description(asHtml: false)
        episodes
        averageScore
        status
        seasonYear
        genres
        coverImage {
          extraLarge
          large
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

    if (!response.ok) {
      throw new Error("A AniList não respondeu corretamente.");
    }

    const result = await response.json();
    if (result.errors) {
      throw new Error("A AniList não encontrou este anime.");
    }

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
  return anime.title?.english ||
    anime.title?.romaji ||
    anime.title?.native ||
    "Anime sem título";
}

function showMainSections(show) {
  ["catalogo", "minhaLista", "comunidade"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.hidden = show;
  });
}

function showDetailsArea(show) {
  const area = document.getElementById("animeDetalhes");
  if (area) area.hidden = !show;
  return area;
}

function renderError(area, message) {
  area.replaceChildren();
  area.append(
    makeElement("p", "detail-status", message),
    makeElement("button", "detail-back", "← Voltar aos animes")
  );
  area.querySelector("button").addEventListener("click", () => {
    window.location.hash = "catalogo";
  });
}

async function openAnimePage(id) {
  const area = showDetailsArea(true);
  if (!area) return;
  showMainSections(true);
  area.replaceChildren(makeElement("p", "detail-status", "Carregando anime..."));

  try {
    const anime = await fetchAnime(id);
    if (!anime) {
      renderError(area, "Anime não encontrado na AniList.");
      return;
    }

    const title = titleOf(anime);
    const card = makeElement("article", "anime-detail-card");
    const image = document.createElement("img");
    image.src = validImage(anime.coverImage?.extraLarge || anime.coverImage?.large);
    image.alt = title;
    image.loading = "lazy";

    const content = makeElement("div", "anime-detail-content");
    content.appendChild(makeElement("h1", "anime-detail-title", title));

    const meta = makeElement("p", "anime-detail-meta");
    meta.textContent = [
      `Episódios: ${anime.episodes ?? "A confirmar"}`,
      `Nota: ${anime.averageScore ?? "N/A"}`,
      `Status: ${anime.status ?? "N/A"}`,
      `Ano: ${anime.seasonYear ?? "N/A"}`
    ].join(" · ");

    const genres = makeElement(
      "p",
      "anime-detail-genres",
      `Gêneros: ${anime.genres?.length ? anime.genres.join(", ") : "N/A"}`
    );

    const synopsisTitle = makeElement("h2", null, "Sinopse");
    const synopsis = makeElement(
      "p",
      "anime-detail-description",
      anime.description || "Sinopse não disponível."
    );

    content.append(meta, genres, synopsisTitle, synopsis);
    card.append(image, content);

    const back = makeElement("button", "detail-back", "← Voltar aos animes");
    back.addEventListener("click", () => {
      window.location.hash = "catalogo";
    });

    area.replaceChildren(back, card);
  } catch (error) {
    console.error("Erro ao carregar detalhes do anime:", error);
    renderError(area, "Não foi possível carregar os detalhes do anime.");
  }
}

function handleRoute() {
  const match = window.location.hash.match(/^#anime\/(\d+)$/);
  if (match) {
    openAnimePage(match[1]);
    return;
  }
  showMainSections(false);
  showDetailsArea(false);
}

window.addEventListener("hashchange", handleRoute);
handleRoute();

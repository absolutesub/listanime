import { supabase } from "./supabase.js";

const endpoint = "https://graphql.anilist.co";
const TIMEOUT_MS = 15000;
const LANGUAGES = ["pt-BR", "en", "ja", "es"];

const translations = {
  "pt-BR": {
    back: "← Voltar aos animes",
    loading: "Carregando detalhes...",
    error: "Não foi possível carregar os detalhes do anime.",
    episodes: "Episódios",
    score: "Nota",
    status: "Status",
    year: "Ano",
    genres: "Gêneros",
    information: "Informações",
    statistics: "Estatísticas",
    type: "Tipo",
    duration: "Duração",
    source: "Fonte",
    studios: "Estúdios",
    popularity: "Popularidade",
    favorites: "Favoritos",
    synopsis: "Sinopse",
    unavailable: "Não disponível",
    noDescription: "Sinopse não disponível.",
    animeNotFound: "Anime não encontrado."
  },
  en: {
    back: "← Back to anime",
    loading: "Loading details...",
    error: "Could not load the anime details.",
    episodes: "Episodes",
    score: "Score",
    status: "Status",
    year: "Year",
    genres: "Genres",
    information: "Information",
    statistics: "Statistics",
    type: "Type",
    duration: "Duration",
    source: "Source",
    studios: "Studios",
    popularity: "Popularity",
    favorites: "Favorites",
    synopsis: "Synopsis",
    unavailable: "Unavailable",
    noDescription: "Synopsis unavailable.",
    animeNotFound: "Anime not found."
  },
  ja: {
    back: "← アニメ一覧に戻る",
    loading: "詳細を読み込んでいます...",
    error: "アニメの詳細を読み込めませんでした。",
    episodes: "話数",
    score: "評価",
    status: "ステータス",
    year: "年",
    genres: "ジャンル",
    information: "情報",
    statistics: "統計",
    type: "タイプ",
    duration: "放送時間",
    source: "原作",
    studios: "制作会社",
    popularity: "人気度",
    favorites: "お気に入り",
    synopsis: "あらすじ",
    unavailable: "情報なし",
    noDescription: "あらすじはありません。",
    animeNotFound: "アニメが見つかりません。"
  },
  es: {
    back: "← Volver a los animes",
    loading: "Cargando detalles...",
    error: "No se pudieron cargar los detalles del anime.",
    episodes: "Episodios",
    score: "Nota",
    status: "Estado",
    year: "Año",
    genres: "Géneros",
    information: "Información",
    statistics: "Estadísticas",
    type: "Tipo",
    duration: "Duración",
    source: "Fuente",
    studios: "Estudios",
    popularity: "Popularidad",
    favorites: "Favoritos",
    synopsis: "Sinopsis",
    unavailable: "No disponible",
    noDescription: "Sinopsis no disponible.",
    animeNotFound: "Anime no encontrado."
  }
};

function idiomaDoNavegador() {
  const idioma = navigator.language || "pt-BR";
  if (idioma.startsWith("ja")) return "ja";
  if (idioma.startsWith("es")) return "es";
  if (idioma.startsWith("en")) return "en";
  return "pt-BR";
}

async function obterIdioma() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from("profiles")
        .select("language")
        .eq("id", user.id)
        .maybeSingle();
      if (LANGUAGES.includes(data?.language)) return data.language;
    }
  } catch (error) {
    console.warn("Não foi possível carregar o idioma do perfil.", error);
  }
  return idiomaDoNavegador();
}

async function consultarAniList(query, variables) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error("AniList HTTP error");
    const result = await response.json();
    if (result.errors) throw new Error("AniList GraphQL error");
    return result.data;
  } finally {
    clearTimeout(timeout);
  }
}

function validarImagem(valor) {
  if (typeof valor !== "string" || !valor) return "";
  try {
    const url = new URL(valor);
    return url.protocol === "https:" &&
      url.hostname.endsWith(".anilist.co")
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function escolherTitulo(title, idioma) {
  if (idioma === "ja") return title.native || title.userPreferred || title.romaji;
  if (idioma === "en") return title.english || title.userPreferred || title.romaji;
  return title.userPreferred || title.romaji || title.english || title.native;
}

function texto(valor, fallback) {
  return valor === null || valor === undefined || valor === ""
    ? fallback
    : String(valor);
}

function criarElemento(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

function mostrarEstruturaDetalhes(visible) {
  ["catalogo", "minhaLista", "comunidade"].forEach(id => {
    const element = document.getElementById(id);
    if (element) element.hidden = visible;
  });
  const detalhes = document.getElementById("animeDetalhes");
  if (detalhes) detalhes.hidden = !visible;
}

async function carregarDetalhes(id) {
  const area = document.getElementById("animeDetalhes");
  if (!area) return;
  const idioma = await obterIdioma();
  const t = translations[idioma];
  area.replaceChildren();
  area.hidden = false;
  mostrarEstruturaDetalhes(true);
  area.appendChild(criarElemento("p", "detail-status", t.loading));

  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        id
        title { romaji english native userPreferred }
        description(asHtml: false)
        type
        format
        episodes
        duration
        averageScore
        popularity
        favourites
        status
        source
        seasonYear
        genres
        studios { nodes { name } }
        coverImage { extraLarge large }
      }
    }
  `;

  try {
    const data = await consultarAniList(query, { id: Number(id) });
    const anime = data?.Media;
    if (!anime) throw new Error(t.animeNotFound);

    area.replaceChildren();
    const back = criarElemento("button", "detail-back", t.back);
    back.type = "button";
    back.addEventListener("click", () => {
      window.location.hash = "catalogo";
    });

    const wrapper = crearElemento("article", "anime-detail-card");
    const image = document.createElement("img");
    image.src = validarImagem(anime.coverImage?.extraLarge || anime.coverImage?.large);
    image.alt = escolherTitulo(anime.title, idioma);
    image.loading = "lazy";

    const content = criarElemento("div", "anime-detail-content");
    content.appendChild(criarElemento("h1", "anime-detail-title", escolherTitulo(anime.title, idioma)));

    const meta = criarElemento("p", "anime-detail-meta");
    meta.textContent = [
      `${t.episodes}: ${texto(anime.episodes, t.unavailable)}`,
      `${t.score}: ${texto(anime.averageScore, t.unavailable)}`,
      `${t.status}: ${texto(anime.status, t.unavailable)}`,
      `${t.year}: ${texto(anime.seasonYear, t.unavailable)}`
    ].join(" · ");

    const genres = criarElemento("p", "anime-detail-genres");
    genres.textContent = `${t.genres}: ${anime.genres?.length ? anime.genres.join(", ") : t.unavailable}`;

    const informationTitle = criarElemento("h2", null, t.information);
    const information = criarElemento("div", "anime-detail-panel");
    [
      [t.type, anime.format || anime.type],
      [t.duration, anime.duration ? `${anime.duration} min` : null],
      [t.source, anime.source],
      [t.studios, anime.studios?.nodes?.map(studio => studio.name).join(", ")]
    ].forEach(([label, value]) => {
      const item = criarElemento("p", "anime-detail-item");
      item.append(
        criarElemento("strong", null, `${label}: `),
        document.createTextNode(texto(value, t.unavailable))
      );
      information.appendChild(item);
    });

    const statisticsTitle = criarElemento("h2", null, t.statistics);
    const statistics = criarElemento("div", "anime-detail-panel");
    [
      [t.score, anime.averageScore],
      [t.popularity, anime.popularity],
      [t.favorites, anime.favourites]
    ].forEach(([label, value]) => {
      const item = criarElemento("p", "anime-detail-item");
      item.append(
        criarElemento("strong", null, `${label}: `),
        document.createTextNode(texto(value, t.unavailable))
      );
      statistics.appendChild(item);
    });

    const synopsisTitle = criarElemento("h2", null, t.synopsis);
    const synopsis = criarElemento("p", "anime-detail-description", anime.description || t.noDescription);

    content.append(
      meta,
      genres,
      informationTitle,
      information,
      statisticsTitle,
      statistics,
      synopsisTitle,
      synopsis
    );
    wrapper.append(image, content);
    area.append(back, wrapper);
  } catch (error) {
    console.error(error);
    area.replaceChildren();
    const message = criarElemento("p", "detail-status", t.error);
    const back = criarElemento("button", "detail-back", t.back);
    back.type = "button";
    back.addEventListener("click", () => {
      window.location.hash = "catalogo";
    });
    area.append(message, back);
  }
}

function atualizarRota() {
  const match = window.location.hash.match(/^#anime\/(\d+)$/);
  if (match) {
    carregarDetalhes(match[1]);
  } else {
    mostrarEstruturaDetalhes(false);
  }
}

window.addEventListener("hashchange", atualizarRota);
atualizarRota();

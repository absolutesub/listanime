<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#100d1c">
<title>ListAnime — Sua comunidade de animes</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{
  background:#100d1c;
  color:#fff;
  font-family:Arial,sans-serif;
}
header{
  padding:22px 6%;
  display:flex;
  justify-content:space-between;
  align-items:center;
  background:#191426;
  flex-wrap:wrap;
  gap:15px;
}
.logo{
  font-size:27px;
  font-weight:bold;
  color:#a78bfa;
}
.logo span{color:#fff}
nav{
  display:flex;
  flex-wrap:wrap;
  gap:14px;
}
nav a{
  color:#ddd;
  text-decoration:none;
  font-size:14px;
}
nav a:hover{color:#c4a5fd}
.hero{
  padding:65px 7%;
  background:linear-gradient(110deg,#21143c,#40216b,#171126);
}
.hero h1{
  font-size:clamp(30px,5vw,52px);
  margin-bottom:15px;
}
.hero h1 span{color:#c4a5ff}
.hero p{
  color:#ddd;
  max-width:550px;
  line-height:1.6;
  margin-bottom:25px;
}
.search{
  display:flex;
  max-width:600px;
  gap:10px;
}
.search input{
  flex:1;
  min-width:0;
  padding:15px;
  border:0;
  border-radius:8px;
  background:#fff;
  color:#222;
}
button{
  border:0;
  border-radius:8px;
  padding:14px 20px;
  background:#8b5cf6;
  color:#fff;
  font-weight:bold;
  cursor:pointer;
}
button:hover{background:#7041d8}
button:disabled{
  opacity:.6;
  cursor:not-allowed;
}
main{padding:35px 6%}
.section-title{
  font-size:23px;
  margin-bottom:22px;
}
#status,#listaStatus,#communityStatus{
  color:#c4b5fd;
  margin-bottom:18px;
}
.grid{
  display:grid;
  grid-template-columns:repeat(auto-fill,minmax(155px,1fr));
  gap:20px;
}
.catalog-more{display:block;margin:28px auto 0;min-width:190px}
.anime{
  background:#1d182b;
  border-radius:12px;
  overflow:hidden;
  transition:.2s;
}
.anime:hover{transform:translateY(-5px)}
.anime img{
  width:100%;
  height:230px;
  object-fit:cover;
  display:block;
}
.info{padding:12px}
.info h3{
  font-size:14px;
  line-height:1.4;
  margin-bottom:8px;
}
.info p{
  font-size:12px;
  color:#b8accb;
}
.info a{
  display:inline-block;
  margin-top:10px;
  color:#c4a5fd;
  text-decoration:none;
  font-size:12px;
}
.info select,
.info input{
  width:100%;
  padding:9px;
  margin-top:8px;
  border:0;
  border-radius:6px;
  background:#fff;
  color:#222;
}
.info button{
  width:100%;
  margin-top:8px;
  padding:10px;
}
#minhaLista{
  padding:35px 6%;
  border-top:1px solid #302641;
}
#comunidade{
  padding:35px 6%;
  border-top:1px solid #302641;
}
#animeDetalhes{
  padding:35px 6%;
  border-top:1px solid #302641;
}
#animeDetalhes[hidden],
#homeTemporada[hidden],
#catalogo[hidden],
#minhaLista[hidden],
#comunidade[hidden]{display:none}
.detail-back{margin-bottom:20px;background:#393044}
.anime-detail-card{
  max-width:950px;
  margin:auto;
  display:grid;
  grid-template-columns:minmax(220px,320px) 1fr;
  gap:28px;
  padding:24px;
  background:linear-gradient(135deg,#241a38,#171322 70%);
  border-radius:14px;
  border:1px solid #44345e;
  box-shadow:0 18px 45px rgba(0,0,0,.25);
  backdrop-filter:blur(5px);
}
.anime-detail-page{
  position:relative;
  max-width:1050px;
  margin:auto;
  padding:28px;
  border-radius:18px;
  background:linear-gradient(180deg,rgba(28,20,43,.94),#100d1c 55%);
  overflow:hidden;
}
.anime-detail-page::before{
  content:"";
  position:absolute;
  inset:0 0 auto;
  height:280px;
  background-image:linear-gradient(180deg,rgba(16,13,28,.15),#100d1c),var(--anime-banner);
  background-size:cover;
  background-position:center;
  opacity:.28;
  pointer-events:none;
}
.anime-detail-page>*{position:relative}
.anime-detail-card img{
  width:100%;
  max-height:470px;
  object-fit:cover;
  border-radius:10px;
  box-shadow:0 15px 35px rgba(0,0,0,.35);
}
.anime-detail-title{font-size:clamp(28px,4vw,46px);margin-bottom:16px;letter-spacing:-.5px;line-height:1.08}
.anime-detail-meta,.anime-detail-genres{color:#c4b5fd;line-height:1.7;margin-bottom:16px}
.anime-detail-panel{
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
  gap:10px;
  margin:12px 0 22px;
  padding:15px;
  background:rgba(41,34,56,.82);
  border-radius:9px;
  border:1px solid #3d3154;
}
.anime-detail-item{color:#ddd;line-height:1.5}
.anime-detail-item strong{color:#c4b5fd}
.anime-detail-alternatives{color:#b8accb;line-height:1.5;margin-bottom:14px}
.detail-section{max-width:950px;margin:24px auto 0}
.detail-section-title{font-size:22px;margin:0 0 14px;padding-bottom:10px;border-bottom:1px solid #3d3154}
.anime-detail-description{color:#ddd;line-height:1.7;white-space:pre-line}
.synopsis-collapsed{display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.synopsis-collapsed.synopsis-expanded{display:block}
.synopsis-toggle{margin-top:12px;background:#6d45b5;color:#fff;border:0;border-radius:8px;padding:10px 14px;cursor:pointer;font-weight:700}
.synopsis-toggle:hover{background:#8059ca}
.detail-section iframe{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:12px;background:#0b0910;box-shadow:0 12px 30px rgba(0,0,0,.28)}
.detail-section>.detail-status{padding:20px;border:1px dashed #4b3a6c;border-radius:10px;background:rgba(41,34,56,.5)}
.detail-status{color:#c4b5fd;margin-bottom:18px}
.admin-page{max-width:760px;margin:25px auto;padding:28px;background:#1d182b;border:1px solid #44345e;border-radius:14px}
.admin-shell{max-width:1240px;padding:0;display:grid;grid-template-columns:245px minmax(0,1fr);overflow:hidden;background:#151020}
.admin-sidebar{padding:24px 14px;background:#191426;border-right:1px solid #352849}
.admin-brand{font-weight:900;letter-spacing:.08em;color:#fff;font-size:16px;padding:0 10px}
.admin-brand span{color:#a78bfa}
.admin-sidebar-subtitle{font-size:12px;color:#8f83a6;padding:8px 10px 20px}
.admin-sidebar-nav{display:grid;gap:5px}
.admin-nav-button{display:grid;text-align:left;gap:3px;width:100%;padding:10px 12px;background:transparent;color:#b9afc9;border:1px solid transparent;border-radius:9px}
.admin-nav-button small{font-size:10px;text-transform:uppercase;color:#786b92;letter-spacing:.05em}
.admin-nav-button strong{font-size:13px}
.admin-nav-button:hover,.admin-nav-button.active{background:#2a2040;border-color:#4b3a6c;color:#fff}
.admin-nav-button.active small{color:#c4a5fd}
.admin-content{min-width:0;padding:30px;background:linear-gradient(135deg,#171124,#100d1c)}
.admin-content-header{height:1px}
.admin-module-target{max-width:900px;margin:auto}
.admin-module-kicker{font-size:11px;letter-spacing:.13em;color:#a78bfa;font-weight:800;margin-bottom:8px}
.admin-module-title{font-size:clamp(24px,3vw,34px);margin-bottom:8px}
.admin-module-description{color:#a99db9;line-height:1.6;margin-bottom:25px;max-width:700px}
.admin-stats-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:20px 0}
.admin-stat{padding:17px;border:1px solid #3b2e51;border-radius:12px;background:#211a30;display:grid;gap:7px}
.admin-stat-label{font-size:12px;color:#aaa0b9}.admin-stat-value{font-size:22px}.admin-stat-description{font-size:11px;color:#857a95}
.admin-stat-green{border-color:#315d4c}.admin-stat-blue{border-color:#354f70}.admin-stat-orange{border-color:#6c4e31}
.admin-dashboard-columns{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}
.admin-panel-card{padding:20px;border:1px solid #3b2e51;border-radius:12px;background:rgba(33,26,48,.8);margin-bottom:16px}
.admin-panel-card h3{margin-bottom:14px}.admin-panel-card>p{color:#aaa0b9;line-height:1.6}
.admin-status-row{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #332844;color:#d9d1e3;font-size:13px}
.admin-status-row:last-child{border-bottom:0}.admin-status-ok{color:#79d6a1;font-size:12px}
.admin-roadmap{padding-left:22px;color:#cfc5da;line-height:2;font-size:13px}.admin-roadmap li::marker{color:#a78bfa}
.admin-feature-list{display:grid;grid-template-columns:1fr 1fr;gap:10px 20px;padding-left:20px;color:#d2c8dd;line-height:1.5}
.admin-feature-list li::marker{color:#a78bfa}
.admin-coming-soon .admin-message{border-top:1px solid #3b2e51;padding-top:15px;margin-top:20px}
.admin-users-toolbar{display:flex;gap:10px;margin-bottom:10px}
.admin-user-search{width:100%;padding:12px 14px;border:1px solid #4b3a6c;border-radius:9px;background:#211a30;color:#fff;outline:none}
.admin-user-search:focus{border-color:#a78bfa;box-shadow:0 0 0 3px rgba(167,139,250,.12)}
.admin-users-list{display:grid;gap:10px;margin-top:12px}
.admin-user-row{display:grid;grid-template-columns:48px minmax(0,1fr) auto;align-items:center;gap:13px;padding:13px;background:#211a30;border:1px solid #3b2e51;border-radius:11px}
.admin-user-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;background:#302641}
.admin-user-identity{display:grid;gap:3px;min-width:0}.admin-user-identity strong{overflow-wrap:anywhere}.admin-user-identity span{color:#c4a5fd;font-size:12px}.admin-user-identity small{color:#8f83a6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.admin-user-id{font-size:10px;color:#837896;max-width:190px;overflow:hidden;text-overflow:ellipsis}
.admin-help{color:#c4b5fd;margin:-12px 0 22px}
.admin-form{display:grid;gap:10px}
.admin-form>label:not(.admin-file-field){font-weight:bold;color:#ddd;margin-top:8px}
.admin-form input:not([type="color"]){padding:11px;border:0;border-radius:7px;background:#fff;color:#222}
.admin-form input[type="color"]{width:70px;height:42px;padding:3px;border:0;border-radius:7px}
.admin-file-field{display:grid;gap:8px;padding:14px;background:#292238;border-radius:9px;color:#ddd;margin-top:8px}
.admin-file-field input{color:#ddd}
.admin-logo-preview{max-width:220px;max-height:70px;object-fit:contain;background:#100d1c;border-radius:7px;padding:8px}
.admin-message{color:#c4b5fd;min-height:20px;margin-top:5px}
.related-grid,.characters-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:14px}
.related-card,.character-card{display:flex;flex-direction:column;gap:7px;color:#fff;text-decoration:none;background:#1d182b;border-radius:10px;padding:10px}
.related-card:hover{background:#292238}
.related-card img,.character-card img{width:100%;height:180px;object-fit:cover;border-radius:7px;background:#302641}
.related-card small,.character-card small{color:#c4b5fd}
.character-card strong,.character-card small,.related-card strong,.related-card small{overflow-wrap:anywhere}
.anime-tag-list{display:flex;flex-wrap:wrap;gap:9px}
.anime-tag{padding:7px 11px;border-radius:999px;background:#302449;color:#d9ccff;border:1px solid #4b3a6c;font-size:13px}
@media(max-width:700px){
  .anime-detail-page{padding:14px}
  .anime-detail-card{grid-template-columns:1fr}
  .anime-detail-card img{max-height:420px}
  .admin-shell{display:block;margin:15px 0;border-radius:0}
  .admin-sidebar{border-right:0;border-bottom:1px solid #352849}
  .admin-sidebar-nav{display:flex;overflow-x:auto;padding-bottom:4px}
  .admin-nav-button{min-width:130px}
  .admin-content{padding:20px 14px}
  .admin-stats-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .admin-dashboard-columns{grid-template-columns:1fr}
  .admin-feature-list{grid-template-columns:1fr}
  .admin-user-row{grid-template-columns:42px minmax(0,1fr)}
  .admin-user-avatar{width:42px;height:42px}
  .admin-user-id{grid-column:2;max-width:100%}
}
.community-layout{
  max-width:750px;
  margin:auto;
}
.post-form{
  background:#1d182b;
  padding:20px;
  border-radius:12px;
  margin-bottom:25px;
}
.post-form textarea{
  width:100%;
  min-height:110px;
  padding:14px;
  border:0;
  border-radius:8px;
  resize:vertical;
  font-family:Arial,sans-serif;
  margin-bottom:12px;
}
.post-form button{width:100%}
.community-post{
  background:#1d182b;
  padding:18px;
  border-radius:12px;
  margin-bottom:18px;
}
.post-header{
  display:flex;
  align-items:center;
  gap:12px;
  margin-bottom:15px;
}
.post-avatar{
  width:45px;
  height:45px;
  border-radius:50%;
  object-fit:cover;
  background:#302641;
}
.post-header strong,
.post-header small{display:block}
.post-header small{
  color:#aaa;
  margin-top:5px;
}
.post-text{
  line-height:1.6;
  white-space:pre-wrap;
  overflow-wrap:anywhere;
  margin-bottom:15px;
}
.post-actions{margin-bottom:15px}
.post-actions button{padding:10px 15px}
.post-comments{
  border-top:1px solid #393047;
  padding-top:15px;
}
.comment-item{
  background:#292238;
  padding:12px;
  border-radius:8px;
  margin-top:10px;
}
.comment-item p{
  margin-top:6px;
  overflow-wrap:anywhere;
  line-height:1.5;
}
.comment-form{
  display:flex;
  gap:8px;
  margin-top:15px;
}
.comment-form input{
  flex:1;
  min-width:0;
  padding:12px;
  border:0;
  border-radius:7px;
}
.comment-form button{padding:12px 18px}
footer{
  text-align:center;
  padding:30px;
  color:#aaa;
  background:#191426;
  margin-top:40px;
}
@media(max-width:550px){
  header{padding:18px 5%}
  .hero{padding:45px 6%}
  .search{flex-direction:column}
  .search button{width:100%}
  .grid{
    grid-template-columns:repeat(2,minmax(0,1fr));
    gap:12px;
  }
  .anime img{height:210px}
  .comment-form{flex-direction:column}
}
</style>
</head>
<body>
<header>
  <div class="logo">List<span>Anime</span></div>
  <nav>
    <a href="#inicio">Início</a>
    <a href="#catalogo">Animes</a>
    <a href="#minhaLista">Minha Lista</a>
    <a href="#comunidade">Comunidade</a>
    <a href="#admin" id="adminLink" hidden>Administração</a>
  </nav>
</header>
<section class="hero" id="inicio">
  <h1>Seu universo <span>anime</span><br>começa aqui.</h1>
  <p>
    Descubra novos animes, acompanhe suas histórias favoritas
    e faça parte de uma comunidade mundial de fãs.
  </p>
  <form class="search" id="searchForm">
    <input
      id="searchInput"
      type="search"
      placeholder="Pesquisar anime..."
      maxlength="100"
      required
    >
    <button type="submit">Pesquisar</button>
  </form>
</section>
<section id="homeTemporada" aria-live="polite">
  <h2 class="section-title" id="seasonTitle">Animes da temporada atual</h2>
  <p id="seasonStatus">Carregando animes da temporada atual...</p>
  <div class="grid" id="seasonGrid"></div>
</section>
<main id="catalogo" hidden>
  <h2 class="section-title" id="catalogTitle">
    Animes em destaque
  </h2>
  <p id="status">Carregando animes...</p>
  <div class="grid" id="animeGrid"></div>
  <button id="catalogMore" class="catalog-more" type="button" hidden>Carregar mais animes</button>
</main>
<section id="animeDetalhes" hidden aria-live="polite"></section>
<section id="minhaLista" hidden>
  <h2 class="section-title">Minha Lista</h2>
  <p id="listaStatus">
    Entre na sua conta para visualizar seus animes.
  </p>
  <div class="grid" id="minhaListaGrid"></div>
</section>
<section id="comunidade" hidden>
  <div class="community-layout">
    <h2 class="section-title">
      Comunidade ListAnime 🌎
    </h2>
    <p id="communityStatus">
      Carregando publicações...
    </p>
    <form id="postForm" class="post-form">
      <textarea
        id="postContent"
        placeholder="O que você está assistindo? Compartilhe com a comunidade!"
        maxlength="3000"
        required
      ></textarea>
      <button type="submit">Publicar</button>
    </form>
    <div id="communityFeed"></div>
  </div>
</section>
<section id="adminMount" hidden aria-live="polite"></section>
<footer>
  <p>© 2026 ListAnime — Uma comunidade para fãs do mundo inteiro.</p>
  <p style="margin-top:8px">
    Português · English · 日本語 · Español
  </p>
</footer>
<script type="module">
import "./js/site-settings.js";
import "./js/admin.js";
import "./js/anime-details.js";
import {
  adicionarAnime,
  buscarMinhaLista,
  atualizarAnime,
  removerAnime
} from "/js/anime-list.js";
import { supabase } from "/js/supabase.js";
const endpoint = "https://graphql.anilist.co";
const statusOptions = [
  ["WATCHING", "Assistindo"],
  ["COMPLETED", "Concluído"],
  ["PLANNING", "Planejado"],
  ["PAUSED", "Pausado"],
  ["DROPPED", "Abandonado"]
];
// Controle de requisições simultâneas
let animeRequest = 0;
let listaRequest = 0;
let animePage = 1;
let animeSearch = "";
let seasonRequest = 0;
const ANILIST_TIMEOUT_MS = 15000;

function validarUrlImagem(valor) {
  if (typeof valor !== "string" || !valor) return "";
  try {
    const url = new URL(valor);
    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(".anilist.co")
    ) {
      return "";
    }
    return url.href;
  } catch {
    return "";
  }
}

async function consultarAniList(query, variables) {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    ANILIST_TIMEOUT_MS
  );
  let response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({query, variables}),
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("A consulta à AniList demorou muito para responder.");
    }
    throw new Error("Não foi possível conectar à AniList.");
  } finally {
    clearTimeout(timeout);
  }
  if (!response.ok) {
    throw new Error("Falha ao consultar AniList.");
  }
  const result = await response.json();
  if (result.errors) {
    throw new Error("Erro na consulta de animes.");
  }
  return result.data;
}
function temporadaAtual() {
  const month = new Date().getUTCMonth() + 1;
  if (month <= 3) return "WINTER";
  if (month <= 6) return "SPRING";
  if (month <= 9) return "SUMMER";
  return "FALL";
}

async function loadCurrentSeason() {
  const request = ++seasonRequest;
  const grid = document.getElementById("seasonGrid");
  const status = document.getElementById("seasonStatus");
  const season = temporadaAtual();
  const year = new Date().getUTCFullYear();
  grid.replaceChildren();
  status.textContent = `Buscando a temporada ${season.toLowerCase()} de ${year} na AniList...`;
  const query = `
    query ($season: MediaSeason, $year: Int) {
      Page(page: 1, perPage: 24) {
        media(season: $season, seasonYear: $year, type: ANIME, sort: POPULARITY_DESC) {
          id
          title { romaji english }
          coverImage { large }
          episodes
          averageScore
          status
        }
      }
    }
  `;
  try {
    const data = await consultarAniList(query, {season, year});
    if (request !== seasonRequest) return;
    const animes = data?.Page?.media || [];
    document.getElementById("seasonTitle").textContent = `Temporada atual — ${season} ${year}`;
    if (!animes.length) {
      status.textContent = "Nenhum anime atual foi encontrado na AniList.";
      return;
    }
    animes.forEach(anime => {
      const name = anime.title?.english || anime.title?.romaji || "Anime sem título";
      const card = document.createElement("article");
      card.className = "anime";
      const img = document.createElement("img");
      img.src = validarUrlImagem(anime.coverImage?.large);
      img.alt = name;
      img.loading = "lazy";
      const info = document.createElement("div");
      info.className = "info";
      const heading = document.createElement("h3");
      heading.textContent = name;
      const details = document.createElement("p");
      details.textContent = `${anime.episodes || "A confirmar"} episódios · Nota: ${anime.averageScore || "N/A"}`;
      const link = document.createElement("a");
      link.href = `#anime/${anime.id}`;
      link.textContent = "Ver detalhes no ListAnime";
      info.append(heading, details, link);
      card.append(img, info);
      grid.appendChild(card);
    });
    status.textContent = `${animes.length} animes da temporada atual.`;
  } catch (error) {
    if (request !== seasonRequest) return;
    status.textContent = "Não foi possível carregar a temporada atual.";
    console.error(error);
  }
}

function mostrarPagina(id) {
  ["homeTemporada", "catalogo", "minhaLista", "comunidade"].forEach(sectionId => {
    const section = document.getElementById(sectionId);
    if (section) section.hidden = sectionId !== id;
  });
  document.getElementById("animeDetalhes")?.setAttribute("hidden", "");
}
// CATÁLOGO
async function loadAnime(search = "", append = false) {
  const request = ++animeRequest;
  const grid = document.getElementById("animeGrid");
  const status = document.getElementById("status");
  const title = document.getElementById("catalogTitle");
  const moreButton = document.getElementById("catalogMore");
  if (!append) {
    animePage = 1;
    animeSearch = search;
    grid.replaceChildren();
  } else {
    animePage += 1;
  }
  moreButton.hidden = true;
  moreButton.disabled = true;
  status.textContent = append ? "Carregando mais animes..." : "Buscando animes na AniList...";
  const query = `
    query ($search: String, $page: Int) {
      Page(page: $page, perPage: 24) {
        media(
          search: $search,
          type: ANIME,
          sort: TRENDING_DESC
        ) {
          id
          title {
            romaji
            english
          }
          coverImage {
            large
          }
          episodes
          averageScore
        }
      }
    }
  `;
  try {
    const data = await consultarAniList(query, {
      search: animeSearch || null,
      page: animePage
    });
    // Ignora respostas antigas
    if (request !== animeRequest) return;
    const animes = data.Page.media || [];
    title.textContent = animeSearch ? "Resultados da pesquisa" : "Animes da AniList";
    if (!animes.length) {
      status.textContent = grid.children.length ? "Todos os resultados foram carregados." : "Nenhum anime encontrado.";
      return;
    }
    const {data: {user}} = await supabase.auth.getUser();
    if (request !== animeRequest) return;
    animes.forEach(anime => {
      const name = anime.title.english || anime.title.romaji;
      const card = document.createElement("article");
      card.className = "anime";
      const img = document.createElement("img");
      img.src = validarUrlImagem(anime.coverImage?.large);
      img.alt = name;
      img.loading = "lazy";
      const info = document.createElement("div");
      info.className = "info";
      const heading = document.createElement("h3");
      heading.textContent = name;
      const details = document.createElement("p");
      details.textContent =
        "Episódios: " + (anime.episodes || "A confirmar") +
        " · Nota: " + (anime.averageScore || "N/A");
      const link = document.createElement("a");
      link.href = "#anime/" + anime.id;
      link.textContent = "Ver detalhes no ListAnime";
      info.append(heading, details);
      info.append(link);
      if (user) {
        const select = document.createElement("select");
        statusOptions.forEach(([value, label]) => {
          const option = document.createElement("option");
          option.value = value;
          option.textContent = label;
          select.appendChild(option);
        });
        const addButton = document.createElement("button");
        addButton.textContent = "+ Minha Lista";
        addButton.onclick = async () => {
          addButton.disabled = true;
          addButton.textContent = "Salvando...";
          try {
            await adicionarAnime(anime.id, select.value);
            addButton.textContent = "Adicionado!";
            await carregarMinhaLista();
          } catch (error) {
            alert(error.message);
            addButton.textContent = "+ Minha Lista";
          } finally {
            addButton.disabled = false;
          }
        };
        info.append(select, addButton);
      }
      card.append(img, info);
      grid.appendChild(card);
    });
    status.textContent = `${grid.children.length} anime${grid.children.length === 1 ? "" : "s"} exibido${grid.children.length === 1 ? "" : "s"} pela AniList.`;
    moreButton.hidden = animes.length < 24;
    moreButton.disabled = false;
  } catch (error) {
    if (request !== animeRequest) return;
    status.textContent = "Não foi possível carregar os animes.";
    moreButton.hidden = true;
    console.error(error);
  }
}
// MINHA LISTA
async function carregarMinhaLista() {
  const request = ++listaRequest;
  const grid = document.getElementById("minhaListaGrid");
  const status = document.getElementById("listaStatus");
  grid.replaceChildren();
  status.textContent = "Carregando sua lista...";
  try {
    const lista = await buscarMinhaLista();
    if (request !== listaRequest) return;
    if (!lista.length) {
      status.textContent = "Sua lista ainda está vazia.";
      return;
    }
    const query = `
      query ($ids: [Int]) {
        Page(page: 1, perPage: 50) {
          media(id_in: $ids, type: ANIME) {
            id
            title {
              romaji
              english
            }
            coverImage {
              large
            }
            episodes
          }
        }
      }
    `;
   const ids = lista.map(item => item.anime_id);
const animes = [];

// Busca os animes em lotes de até 50 IDs.
for (let i = 0; i < ids.length; i += 50) {

  // Verifica se a requisição ainda é válida.
  if (request !== listaRequest) return;

  const lote = ids.slice(i, i + 50);

  const data = await consultarAniList(query, {
    ids: lote
  });

  // Evita utilizar respostas de requisições antigas.
  if (request !== listaRequest) return;

  if (data?.Page?.media) {
    animes.push(...data.Page.media);
  }
}
    const mapa = new Map(
      animes.map(anime => [anime.id, anime])
    );
    lista.forEach(item => {
      const anime = mapa.get(item.anime_id);
      if (!anime) return;
      const card = document.createElement("article");
      card.className = "anime";
      const img = document.createElement("img");
      img.src = validarUrlImagem(anime.coverImage?.large);
      img.alt = anime.title.english || anime.title.romaji;
      const info = document.createElement("div");
      info.className = "info";
      const heading = document.createElement("h3");
      heading.textContent =
        anime.title.english || anime.title.romaji;
      const detailsLink = document.createElement("a");
      detailsLink.href = "#anime/" + anime.id;
      detailsLink.textContent = "Ver detalhes no ListAnime";
      const select = document.createElement("select");
      statusOptions.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        option.selected = item.status === value;
        select.appendChild(option);
      });
      const score = document.createElement("input");
      score.type = "number";
      score.min = "1";
      score.max = "10";
      score.placeholder = "Nota de 1 a 10";
      score.value = item.score ?? "";
      const episodes = document.createElement("input");
      episodes.type = "number";
      episodes.min = "0";
      episodes.max = String(anime.episodes || 9999);
      episodes.placeholder = "Episódios assistidos";
      episodes.value = item.episodes_watched ?? 0;
      const saveButton = document.createElement("button");
      saveButton.textContent = "Salvar alterações";
      saveButton.onclick = async () => {
        const nota = score.value === ""
          ? null
          : Number(score.value);
        const vistos = Number(episodes.value);
        if (
          nota !== null &&
          (!Number.isInteger(nota) || nota < 1 || nota > 10)
        ) {
          alert("A nota deve ser de 1 a 10.");
          return;
        }
        if (
          !Number.isInteger(vistos) ||
          vistos < 0 ||
          vistos > Number(anime.episodes || 9999)
        ) {
          alert("Confira a quantidade de episódios.");
          return;
        }
        saveButton.disabled = true;
        try {
          await atualizarAnime(item.id, {
            status: select.value,
            score: nota,
            episodes_watched: vistos
          });
          alert("Alterações salvas!");
        } catch (error) {
          alert(error.message);
        } finally {
          saveButton.disabled = false;
        }
      };
      const deleteButton = document.createElement("button");
      deleteButton.textContent = "Remover da lista";
      deleteButton.style.background = "#8b3030";
      deleteButton.onclick = async () => {
        if (!confirm("Remover este anime da sua lista?")) return;
        try {
          await removerAnime(item.id);
          await carregarMinhaLista();
        } catch (error) {
          alert(error.message);
        }
      };
      info.append(
        heading,
        detailsLink,
        select,
        score,
        episodes,
        saveButton,
        deleteButton
      );
      card.append(img, info);
      grid.appendChild(card);
    });
    status.textContent = lista.length + " animes na sua lista.";
  } catch (error) {
    if (request !== listaRequest) return;
    status.textContent = error.message;
    console.error(error);
  }
}
// PESQUISA
const searchInput = document.getElementById("searchInput");
const catalogMore = document.getElementById("catalogMore");

catalogMore.addEventListener("click", () => loadAnime(animeSearch, true));

document.getElementById("searchForm")
  .addEventListener("submit", event => {
    event.preventDefault();
    const search = searchInput.value.trim();
    if (search.length > 100) {
      document.getElementById("status").textContent =
        "A pesquisa deve ter no máximo 100 caracteres.";
      return;
    }
    if (search) {
      loadAnime(search);
      window.location.hash = "catalogo";
    }
  });

document.querySelector('a[href="#catalogo"]')
  .addEventListener("click", event => {
    event.preventDefault();
    mostrarPagina("catalogo");
    searchInput.value = "";
    loadAnime("");
    window.location.hash = "catalogo";
    document.getElementById("catalogo")?.scrollIntoView({behavior: "smooth"});
  });

document.querySelector('a[href="#inicio"]')
  .addEventListener("click", event => {
    event.preventDefault();
    mostrarPagina("homeTemporada");
    window.location.hash = "inicio";
    loadCurrentSeason();
  });

document.querySelector('a[href="#minhaLista"]')
  .addEventListener("click", event => {
    event.preventDefault();
    mostrarPagina("minhaLista");
    window.location.hash = "minhaLista";
    carregarMinhaLista();
  });

document.querySelector('a[href="#comunidade"]')
  .addEventListener("click", event => {
    event.preventDefault();
    mostrarPagina("comunidade");
    window.location.hash = "comunidade";
  });

function sincronizarPaginaPelaRota() {
  const rota = window.location.hash;
  if (rota === "#catalogo") {
    mostrarPagina("catalogo");
  } else if (rota === "#minhaLista") {
    mostrarPagina("minhaLista");
  } else if (rota === "#comunidade") {
    mostrarPagina("comunidade");
  } else if (rota === "#inicio" || !rota) {
    mostrarPagina("homeTemporada");
  }
}

window.addEventListener("hashchange", sincronizarPaginaPelaRota);
sincronizarPaginaPelaRota();
loadCurrentSeason();
// INICIALIZAÇÃO E AUTENTICAÇÃO
supabase.auth.onAuthStateChange((_event, session) => {
  // Executa depois que o callback de autenticação termina
  setTimeout(() => {
    if (session?.user && window.location.hash === "#minhaLista") {
      carregarMinhaLista();
    } else {
      // Invalida carregamentos anteriores da lista
      listaRequest++;
      document.getElementById("minhaListaGrid").replaceChildren();
      document.getElementById("listaStatus").textContent =
        "Entre na sua conta para visualizar seus animes.";
    }
  }, 0);
});
</script>
<!-- LOGIN E PERFIL -->
<script type="module" src="/js/main.js"></script>
<!-- COMUNIDADE -->
<script type="module" src="/js/community.js"></script>
</body>
</html>

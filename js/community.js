
import { supabase } from "./supabase.js";

const feed = document.getElementById("communityFeed");
const message = document.getElementById("communityStatus");
const form = document.getElementById("postForm");
const input = document.getElementById("postContent");

let usuarioAtual = null;
let feedRequestId = 0;
let enviandoPublicacao = false;
let statusModeracaoAtual = null;

// Impede operações simultâneas na mesma publicação.
const curtidasEmAndamento = new Set();

// Impede envios simultâneos de comentários na mesma publicação.
const comentariosEmAndamento = new Set();

async function obterUsuario() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  usuarioAtual = data.user;
  if (usuarioAtual) {
    const moderationResult = await supabase
      .from("user_moderation")
      .select("status, reason, suspended_until")
      .eq("user_id", usuarioAtual.id)
      .maybeSingle();
    if (moderationResult.error) throw moderationResult.error;
    statusModeracaoAtual = moderationResult.data || {status: "active"};
  } else {
    statusModeracaoAtual = null;
  }
  return usuarioAtual;
}

async function verificarPermissaoComunidade(acao) {
  if (!usuarioAtual) await obterUsuario();
  const moderation = statusModeracaoAtual || {status: "active"};
  if (moderation.status === "suspended") {
    throw new Error(`Sua conta está suspensa para interações na comunidade${moderation.reason ? `: ${moderation.reason}` : "."}`);
  }
  if (moderation.status === "restricted" && ["publish", "comment", "report"].includes(acao)) {
    throw new Error("Sua conta está restrita e não pode realizar esta ação na comunidade.");
  }
}

function formatarData(data) {
  return new Date(data).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

async function buscarPerfil(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("username, display_name, avatar_url")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw error;

  return data;
}

async function carregarCurtidas(postId) {
  const { data, error } = await supabase
    .from("post_likes")
    .select("user_id")
    .eq("post_id", postId);

  if (error) throw error;

  return data || [];
}

async function carregarComentarios(postId) {
  const { data, error } = await supabase
    .from("comments")
    .select("*")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  const visibilityResults = await Promise.all(
    (data || []).map(comment =>
      supabase.rpc("is_community_comment_visible", {
        target_comment_id: String(comment.id)
      })
    )
  );
  visibilityResults.forEach(result => {
    if (result.error) throw result.error;
  });

  return (data || []).filter((_comment, index) => visibilityResults[index].data !== false);
}


async function curtirPublicacao(postId) {
  if (!usuarioAtual) {
    alert("Entre na sua conta para curtir.");
    return;
  }

  await verificarPermissaoComunidade("like");

  if (curtidasEmAndamento.has(postId)) {
    return;
  }

  curtidasEmAndamento.add(postId);

  try {
    const usuarioId = usuarioAtual.id;

    const { data: existente, error: buscaError } = await supabase
      .from("post_likes")
      .select("post_id")
      .eq("post_id", postId)
      .eq("user_id", usuarioId)
      .maybeSingle();

    if (buscaError) throw buscaError;

    if (existente) {
      const { error } = await supabase
        .from("post_likes")
        .delete()
        .eq("post_id", postId)
        .eq("user_id", usuarioId);

      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("post_likes")
        .insert({
          post_id: postId,
          user_id: usuarioId
        });

      // Outra aba pode ter inserido a curtida primeiro.
      if (error && error.code !== "23505") {
        throw error;
      }
    }

    await carregarFeed(usuarioAtual);

  } finally {
    curtidasEmAndamento.delete(postId);
  }
}

async function enviarComentario(postId, conteudo) {
  if (!usuarioAtual) {
    throw new Error("Entre na sua conta para comentar.");
  }

  await verificarPermissaoComunidade("comment");

  const texto = conteudo.trim();

  if (!texto) return;

  if (texto.length > 1000) {
    throw new Error("O comentário deve ter no máximo 1000 caracteres.");
  }

  if (comentariosEmAndamento.has(postId)) {
    return;
  }

  comentariosEmAndamento.add(postId);

  try {
    const usuarioId = usuarioAtual.id;

    const { error } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        user_id: usuarioId,
        content: texto
      });

    if (error) throw error;

    await carregarFeed(usuarioAtual);

  } finally {
    comentariosEmAndamento.delete(postId);
  }
}

async function criarPublicacao(conteudo) {
  if (!usuarioAtual) {
    throw new Error("Entre na sua conta para publicar.");
  }

  await verificarPermissaoComunidade("publish");

  const texto = conteudo.trim();

  if (!texto) {
    throw new Error("Escreva algo antes de publicar.");
  }

  const { error } = await supabase
    .from("posts")
    .insert({
      user_id: usuarioAtual.id,
      content: texto
    });

  if (error) throw error;
}

async function denunciarConteudo({postId = null, commentId = null}) {
  if (!usuarioAtual) {
    throw new Error("Entre na sua conta para denunciar.");
  }
  await verificarPermissaoComunidade("report");
  const motivo = window.prompt("Informe o motivo: spam, assedio, discurso_odio, conteudo_sexual, spoiler, desinformacao ou outro.");
  if (motivo === null) return;
  const motivoNormalizado = motivo.trim().toLowerCase().replaceAll(" ", "_");
  const motivosPermitidos = ["spam", "assedio", "discurso_odio", "conteudo_sexual", "spoiler", "desinformacao", "outro"];
  if (!motivosPermitidos.includes(motivoNormalizado)) {
    throw new Error("Motivo inválido. Use uma das opções informadas.");
  }
  const detalhes = window.prompt("Descreva o problema (opcional):") || null;
  const { error } = await supabase.from("community_reports").insert({
    reporter_id: usuarioAtual.id,
    post_id: postId === null ? null : String(postId),
    comment_id: commentId === null ? null : String(commentId),
    reason: motivoNormalizado,
    details: detalhes?.trim() || null
  });
  if (error) throw error;
  alert("Denúncia enviada para análise.");
}

async function montarPublicacao(post, moderationStatus = {}) {
  const perfil = await buscarPerfil(post.user_id);
  const curtidas = await carregarCurtidas(post.id);
  const comentarios = await carregarComentarios(post.id);

  const card = document.createElement("article");
  card.className = "community-post";
  card.dataset.postId = post.id;

  const cabecalho = document.createElement("div");
  cabecalho.className = "post-header";

  const avatar = document.createElement("img");
  avatar.className = "post-avatar";
  avatar.src = perfil?.avatar_url ||
    "https://placehold.co/80x80?text=Anime";
  avatar.alt = "Foto de perfil";
  avatar.loading = "lazy";

  const identidade = document.createElement("div");

  const nome = document.createElement("strong");
  nome.textContent =
    perfil?.display_name ||
    perfil?.username ||
    "Usuário";

  const data = document.createElement("small");
  data.textContent = formatarData(post.created_at);

  identidade.append(nome, data);
  cabecalho.append(avatar, identidade);

  if (moderationStatus.is_pinned || moderationStatus.is_featured) {
    const badges = document.createElement("div");
    badges.className = "post-moderation-badges";
    if (moderationStatus.is_pinned) {
      const badge = document.createElement("span");
      badge.textContent = "Fixada";
      badge.className = "post-badge post-badge-pinned";
      badges.appendChild(badge);
    }
    if (moderationStatus.is_featured) {
      const badge = document.createElement("span");
      badge.textContent = "Destaque";
      badge.className = "post-badge post-badge-featured";
      badges.appendChild(badge);
    }
    cabecalho.appendChild(badges);
  }

  const texto = document.createElement("p");
  texto.className = "post-text";
  texto.textContent = post.content;

  const acoes = document.createElement("div");
  acoes.className = "post-actions";

  const botaoCurtir = document.createElement("button");

  const curtiu = curtidas.some(
    item => item.user_id === usuarioAtual?.id
  );

  botaoCurtir.textContent =
    (curtiu ? "❤️ Curtido" : "🤍 Curtir") +
    " (" + curtidas.length + ")";

  botaoCurtir.onclick = async () => {
    botaoCurtir.disabled = true;

    try {
      await curtirPublicacao(post.id);
    } catch (error) {
      alert(error.message);
    } finally {
      botaoCurtir.disabled = false;
    }
  };

  acoes.appendChild(botaoCurtir);
  const botaoDenuncia = document.createElement("button");
  botaoDenuncia.type = "button";
  botaoDenuncia.textContent = "Denunciar";
  botaoDenuncia.onclick = async () => {
    try {
      await denunciarConteudo({postId: post.id});
    } catch (error) {
      alert(error.message);
    }
  };
  acoes.appendChild(botaoDenuncia);

  const areaComentarios = document.createElement("div");
  areaComentarios.className = "post-comments";

  const tituloComentarios = document.createElement("strong");
  tituloComentarios.textContent =
    "Comentários (" + comentarios.length + ")";

  areaComentarios.appendChild(tituloComentarios);

  for (const comentario of comentarios) {
    const perfilComentario =
      await buscarPerfil(comentario.user_id);

    const item = document.createElement("div");
    item.className = "comment-item";

    const autor = document.createElement("strong");
    autor.textContent =
      perfilComentario?.display_name ||
      perfilComentario?.username ||
      "Usuário";

    const conteudo = document.createElement("p");
    conteudo.textContent = comentario.content;

    const botaoDenunciaComentario = document.createElement("button");
    botaoDenunciaComentario.type = "button";
    botaoDenunciaComentario.className = "comment-report-button";
    botaoDenunciaComentario.textContent = "Denunciar comentário";
    botaoDenunciaComentario.onclick = async () => {
      try {
        await denunciarConteudo({commentId: comentario.id});
      } catch (error) {
        alert(error.message);
      }
    };

    item.append(autor, conteudo, botaoDenunciaComentario);
    areaComentarios.appendChild(item);
  }

  const formularioComentario = document.createElement("form");
  formularioComentario.className = "comment-form";

  const campoComentario = document.createElement("input");
  campoComentario.type = "text";
  campoComentario.placeholder = "Escreva um comentário...";
  campoComentario.maxLength = 1000;
  campoComentario.required = true;

  const botaoComentario = document.createElement("button");
  botaoComentario.type = "submit";
  botaoComentario.textContent = "Enviar";

  formularioComentario.append(
    campoComentario,
    botaoComentario
  );

  let enviandoComentario = false;

  formularioComentario.addEventListener("submit", async event => {
    event.preventDefault();

    if (enviandoComentario) return;

    enviandoComentario = true;
    botaoComentario.disabled = true;

    try {
      await enviarComentario(
        post.id,
        campoComentario.value
      );
    } catch (error) {
      alert(error.message);
    } finally {
      enviandoComentario = false;
      botaoComentario.disabled = false;
    }
  });

  areaComentarios.appendChild(formularioComentario);

  card.append(
    cabecalho,
    texto,
    acoes,
    areaComentarios
  );

  return card;
}

export async function carregarFeed(usuario = usuarioAtual) {
  if (!feed) return;

  const requestId = ++feedRequestId;

  usuarioAtual = usuario;

  if (message) {
    message.textContent = "Carregando publicações...";
  }

  try {
    const { data: posts, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    if (requestId !== feedRequestId) return;

    const visibilityResults = await Promise.all(
      (posts || []).map(post =>
        supabase.rpc("is_community_post_visible", {
          target_post_id: String(post.id)
        })
      )
    );
    visibilityResults.forEach(result => {
      if (result.error) throw result.error;
    });
    const visiblePosts = (posts || []).filter((_post, index) => visibilityResults[index].data !== false);
    const { data: moderationRows, error: moderationError } = await supabase
      .from("community_post_moderation")
      .select("post_id, is_pinned, is_featured")
      .eq("is_hidden", false);
    if (moderationError) throw moderationError;
    const moderationByPost = new Map((moderationRows || []).map(row => [String(row.post_id), row]));
    visiblePosts.sort((a, b) => {
      const moderationA = moderationByPost.get(String(a.id)) || {};
      const moderationB = moderationByPost.get(String(b.id)) || {};
      const priorityA = moderationA.is_pinned ? 2 : moderationA.is_featured ? 1 : 0;
      const priorityB = moderationB.is_pinned ? 2 : moderationB.is_featured ? 1 : 0;
      if (priorityA !== priorityB) return priorityB - priorityA;
      return new Date(b.created_at) - new Date(a.created_at);
    });

    if (visiblePosts.length === 0) {
      feed.replaceChildren();

      if (message) {
        message.textContent =
          "Ainda não há publicações. Seja o primeiro a publicar!";
      }

      return;
    }

    const fragmento = document.createDocumentFragment();

    for (const post of visiblePosts) {
      const card = await montarPublicacao(post, moderationByPost.get(String(post.id)) || {});

      if (requestId !== feedRequestId) return;

      fragmento.appendChild(card);
    }

    if (requestId !== feedRequestId) return;

    feed.replaceChildren(fragmento);

    if (message) {
      message.textContent =
        visiblePosts.length + " publicações carregadas.";
    }

  } catch (error) {
    if (requestId !== feedRequestId) return;

    if (message) {
      message.textContent =
        "Não foi possível carregar a comunidade.";
    }

    console.error("Erro ao carregar comunidade:", error);
  }
}

if (form) {
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (enviandoPublicacao) return;

    enviandoPublicacao = true;

    const botao = form.querySelector("button");

    if (botao) botao.disabled = true;

    try {
      await obterUsuario();
      await criarPublicacao(input.value);

      input.value = "";

      await carregarFeed(usuarioAtual);

    } catch (error) {
      alert(error.message);
    } finally {
      enviandoPublicacao = false;

      if (botao) botao.disabled = false;
    }
  });
}

// Inicialização centralizada pela autenticação.
supabase.auth.onAuthStateChange((_event, session) => {
  queueMicrotask(() => {
    if (!session?.user) statusModeracaoAtual = null;
    carregarFeed(session?.user ?? null);
  });
});

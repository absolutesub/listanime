
import { supabase } from "./supabase.js";

const feed = document.getElementById("communityFeed");
const message = document.getElementById("communityStatus");
const form = document.getElementById("postForm");
const input = document.getElementById("postContent");

let usuarioAtual = null;

async function obterUsuario() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  usuarioAtual = data.user;
  return usuarioAtual;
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

  return data || [];
}

async function curtirPublicacao(postId) {
  if (!usuarioAtual) {
    alert("Entre na sua conta para curtir.");
    return;
  }

  const { data: existente, error: buscaError } = await supabase
    .from("post_likes")
    .select("post_id")
    .eq("post_id", postId)
    .eq("user_id", usuarioAtual.id)
    .maybeSingle();

  if (buscaError) throw buscaError;

  if (existente) {
    const { error } = await supabase
      .from("post_likes")
      .delete()
      .eq("post_id", postId)
      .eq("user_id", usuarioAtual.id);

    if (error) throw error;
  } else {
    const { error } = await supabase
      .from("post_likes")
      .insert({
        post_id: postId,
        user_id: usuarioAtual.id
      });

    if (error) throw error;
  }

  await carregarFeed();
}

async function enviarComentario(postId, conteudo) {
  if (!usuarioAtual) {
    alert("Entre na sua conta para comentar.");
    return;
  }

  const texto = conteudo.trim();

  if (!texto) return;

  const { error } = await supabase
    .from("comments")
    .insert({
      post_id: postId,
      user_id: usuarioAtual.id,
      content: texto
    });

  if (error) throw error;

  await carregarFeed();
}

async function criarPublicacao(conteudo) {
  if (!usuarioAtual) {
    throw new Error("Entre na sua conta para publicar.");
  }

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

async function montarPublicacao(post) {
  const perfil = await buscarPerfil(post.user_id);
  const curtidas = await carregarCurtidas(post.id);
  const comentarios = await carregarComentarios(post.id);

  const card = document.createElement("article");
  card.className = "community-post";

  const cabecalho = document.createElement("div");
  cabecalho.className = "post-header";

  const avatar = document.createElement("img");
  avatar.className = "post-avatar";
  avatar.src = perfil?.avatar_url || "https://placehold.co/80x80?text=Anime";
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
    try {
      await curtirPublicacao(post.id);
    } catch (error) {
      alert(error.message);
    }
  };

  acoes.appendChild(botaoCurtir);

  const areaComentarios = document.createElement("div");
  areaComentarios.className = "post-comments";

  const tituloComentarios = document.createElement("strong");
  tituloComentarios.textContent =
    "Comentários (" + comentarios.length + ")";

  areaComentarios.appendChild(tituloComentarios);

  for (const comentario of comentarios) {
    const perfilComentario = await buscarPerfil(comentario.user_id);

    const item = document.createElement("div");
    item.className = "comment-item";

    const autor = document.createElement("strong");
    autor.textContent =
      perfilComentario?.display_name ||
      perfilComentario?.username ||
      "Usuário";

    const conteudo = document.createElement("p");
    conteudo.textContent = comentario.content;

    item.append(autor, conteudo);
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

  formularioComentario.onsubmit = async event => {
    event.preventDefault();

    botaoComentario.disabled = true;

    try {
      await enviarComentario(post.id, campoComentario.value);
    } catch (error) {
      alert(error.message);
    } finally {
      botaoComentario.disabled = false;
    }
  };

  areaComentarios.appendChild(formularioComentario);

  card.append(
    cabecalho,
    texto,
    acoes,
    areaComentarios
  );

  return card;
}

export async function carregarFeed() {
  if (!feed) return;

  feed.replaceChildren();

  try {
    await obterUsuario();

    message.textContent = "Carregando publicações...";

    const { data: posts, error } = await supabase
      .from("posts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    if (!posts.length) {
      message.textContent =
        "Ainda não há publicações. Seja o primeiro a publicar!";
      return;
    }

    for (const post of posts) {
      const card = await montarPublicacao(post);
      feed.appendChild(card);
    }

    message.textContent =
      posts.length + " publicações carregadas.";

  } catch (error) {
    message.textContent =
      "Não foi possível carregar a comunidade.";

    console.error(error);
  }
}

if (form) {
  form.addEventListener("submit", async event => {
    event.preventDefault();

    const botao = form.querySelector("button");
    botao.disabled = true;

    try {
      await obterUsuario();
      await criarPublicacao(input.value);

      input.value = "";
      await carregarFeed();

    } catch (error) {
      alert(error.message);
    } finally {
      botao.disabled = false;
    }
  });
}

supabase.auth.onAuthStateChange(() => {
  carregarFeed();
});

carregarFeed();

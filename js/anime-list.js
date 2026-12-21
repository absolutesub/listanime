

import { supabase } from "./supabase.js";

const STATUS_VALIDOS = [
  "WATCHING",
  "COMPLETED",
  "PLANNING",
  "PAUSED",
  "DROPPED"
];

// Impede operações simultâneas para o mesmo anime nesta sessão.
const adicoesEmAndamento = new Set();

async function obterUsuario() {
  const {
    data: { user },
    error
  } = await supabase.auth.getUser();

  if (error) throw error;

  if (!user) {
    throw new Error("Entre na sua conta para usar sua lista.");
  }

  return user;
}

function validarStatus(status) {
  if (!STATUS_VALIDOS.includes(status)) {
    throw new Error("Status de anime inválido.");
  }
}

function validarIdAnime(animeId) {
  const id = Number(animeId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("ID do anime inválido.");
  }

  return id;
}

// ADICIONAR ANIME
export async function adicionarAnime(animeId, status) {
  const user = await obterUsuario();
  const id = validarIdAnime(animeId);

  validarStatus(status);

  const chave = `${user.id}:${id}`;

  if (adicoesEmAndamento.has(chave)) {
    throw new Error("Este anime já está sendo adicionado.");
  }

  adicoesEmAndamento.add(chave);

  try {
    const { data: existente, error: buscaError } = await supabase
      .from("anime_list")
      .select("id")
      .eq("user_id", user.id)
      .eq("anime_id", id)
      .limit(1)
      .maybeSingle();

    if (buscaError) throw buscaError;

    // Se já existe, atualiza o status em vez de inserir novamente.
    if (existente) {
      const { error } = await supabase
        .from("anime_list")
        .update({ status })
        .eq("id", existente.id)
        .eq("user_id", user.id);

      if (error) throw error;

      return;
    }

    const { error } = await supabase
      .from("anime_list")
      .insert({
        user_id: user.id,
        anime_id: id,
        status,
        score: null,
        episodes_watched: 0
      });

    if (error) throw error;

  } finally {
    adicoesEmAndamento.delete(chave);
  }
}

// BUSCAR MINHA LISTA
// BUSCAR MINHA LISTA
export async function buscarMinhaLista() {
  const user = await obterUsuario();

  const tamanhoPagina = 500;
  const listaCompleta = [];

  for (let inicio = 0; ; inicio += tamanhoPagina) {
    const { data, error } = await supabase
      .from("anime_list")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: true })
      .range(inicio, inicio + tamanhoPagina - 1);

    if (error) throw error;

    listaCompleta.push(...(data || []));

    if (!data || data.length < tamanhoPagina) {
      break;
    }
  }

  return listaCompleta;
}

// ATUALIZAR ANIME
export async function atualizarAnime(id, dados) {
  const user = await obterUsuario();

  if (!id || !dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new Error("Dados para atualização inválidos.");
  }

  const camposPermitidos = [
    "status",
    "score",
    "episodes_watched"
  ];

  const camposRecebidos = Object.keys(dados);

  if (
    camposRecebidos.length === 0 ||
    camposRecebidos.some(campo => !camposPermitidos.includes(campo))
  ) {
    throw new Error("Existem campos inválidos para atualização.");
  }

  const atualizacao = {};

  if ("status" in dados) {
    validarStatus(dados.status);
    atualizacao.status = dados.status;
  }

  if ("score" in dados) {
    const nota = dados.score;

    if (
      nota !== null &&
      (!Number.isInteger(nota) || nota < 1 || nota > 10)
    ) {
      throw new Error("A nota deve ser um número inteiro de 1 a 10.");
    }

    atualizacao.score = nota;
  }

  if ("episodes_watched" in dados) {
    const episodios = dados.episodes_watched;

    if (!Number.isInteger(episodios) || episodios < 0) {
      throw new Error("A quantidade de episódios é inválida.");
    }

    atualizacao.episodes_watched = episodios;
  }

  const { error } = await supabase
    .from("anime_list")
    .update(atualizacao)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw error;
}

// REMOVER ANIME
export async function removerAnime(id) {
  const user = await obterUsuario();

  if (!id) {
    throw new Error("ID do registro inválido.");
  }

  const { error } = await supabase
    .from("anime_list")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw error;
}

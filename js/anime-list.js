
import { supabase } from "./supabase.js";

async function obterUsuario() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!user) throw new Error("Entre na sua conta para usar sua lista.");

  return user;
}

export async function adicionarAnime(animeId, status) {
  const user = await obterUsuario();

  const { data: existente, error: buscaError } = await supabase
    .from("anime_list")
    .select("id")
    .eq("user_id", user.id)
    .eq("anime_id", animeId)
    .maybeSingle();

  if (buscaError) throw buscaError;

  if (existente) {
    const { error } = await supabase
      .from("anime_list")
      .update({ status })
      .eq("id", existente.id);

    if (error) throw error;
    return;
  }

  const { error } = await supabase
    .from("anime_list")
    .insert({
      user_id: user.id,
      anime_id: animeId,
      status,
      score: null,
      episodes_watched: 0
    });

  if (error) throw error;
}

export async function buscarMinhaLista() {
  const user = await obterUsuario();

  const { data, error } = await supabase
    .from("anime_list")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data;
}

export async function atualizarAnime(id, dados) {
  const user = await obterUsuario();

  const { error } = await supabase
    .from("anime_list")
    .update(dados)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw error;
}

export async function removerAnime(id) {
  const user = await obterUsuario();

  const { error } = await supabase
    .from("anime_list")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw error;
}

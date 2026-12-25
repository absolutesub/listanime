
import { supabase } from "./supabase.js";

// Buscar perfil do usuário
export async function buscarPerfil() {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Você precisa entrar na sua conta.");

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) throw error;

  return data;
}

// Salvar perfil do usuário
export async function salvarPerfil({
  username,
  display_name,
  bio,
  language,
  is_list_public = true
}) {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Você precisa entrar na sua conta.");

  const { data, error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      username,
      display_name,
      bio,
      language,
      is_list_public
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}


// Enviar foto de perfil
export async function enviarAvatar(arquivo) {
  const {
    data: { user },
    error: authError
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Você precisa entrar na sua conta.");

  if (!arquivo || !arquivo.type.startsWith("image/")) {
    throw new Error("Selecione uma imagem válida.");
  }

  if (arquivo.size > 2 * 1024 * 1024) {
    throw new Error("A imagem deve ter no máximo 2 MB.");
  }

  const extensao = arquivo.type === "image/png"
    ? "png"
    : arquivo.type === "image/webp"
      ? "webp"
      : "jpg";

  const caminho = `${user.id}/avatar.${extensao}`;

  const { error: uploadError } = await supabase.storage
    .from("avatars")
    .upload(caminho, arquivo, {
      upsert: true,
      contentType: arquivo.type
    });

  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage
    .from("avatars")
    .getPublicUrl(caminho);

  const avatar_url = `${urlData.publicUrl}?t=${Date.now()}`;

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url })
    .eq("id", user.id);

  if (updateError) throw updateError;

  return avatar_url;
}

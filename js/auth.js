
import { supabase } from "./supabase.js";

export async function cadastrar(nome, email, senha) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: {
      data: {
        display_name: nome
      }
    }
  });

  if (error) throw error;
  return data;
}

export async function entrar(email, senha) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: senha
  });

  if (error) throw error;
  return data;
}

export async function sair() {
  const { error } = await supabase.auth.signOut();

  if (error) throw error;
}

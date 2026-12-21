

import { supabase } from "./supabase.js";

import {
  buscarPerfil,
  salvarPerfil,
  enviarAvatar
} from "./profile.js";

// Fecha o perfil quando o usuário navega pelo menu principal.
document.querySelector("header nav")?.addEventListener("click", event => {
  const link = event.target.closest("a[href^='#']");

  if (link) {
    document.querySelector("#perfil")?.remove();
  }
});

export async function abrirPerfil() {
  const { data: { user }, error: authError } =
    await supabase.auth.getUser();

  if (authError || !user) {
    alert("Entre na sua conta para acessar seu perfil.");
    return;
  }

  let perfil;

  try {
    perfil = await buscarPerfil();
  } catch (error) {
    const usernameInicial =
      `user_${user.id.replace(/-/g, "").slice(0, 12)}`;

    const { data, error: insertError } = await supabase
      .from("profiles")
      .insert({
        id: user.id,
        username: usernameInicial,
        display_name:
          user.user_metadata?.display_name || "Novo usuário",
        bio: "",
        language: "pt-BR"
      })
      .select()
      .single();

    if (insertError) {
      alert("Não foi possível carregar o perfil: " +
        insertError.message);
      return;
    }

    perfil = data;
  }

  document.querySelector("#perfil")?.remove();

  const area = document.createElement("section");
  area.id = "perfil";

  area.style.cssText = `
    padding:30px 6%;
    background:#191426;
    color:white;
    border-radius:14px;
    margin:25px 0;
  `;

  area.innerHTML = `
    <button
      id="voltarPerfil"
      type="button"
      style="margin-bottom:20px;background:#393044"
    >
      ← Voltar ao ListAnime
    </button>

    <h2 style="margin-bottom:20px">Meu perfil</h2>

    <div style="margin-bottom:20px">
      <img
        id="avatarPreview"
        src="${perfil.avatar_url || "https://placehold.co/120x120?text=Foto"}"
        alt="Foto de perfil"
        style="
          width:120px;
          height:120px;
          border-radius:50%;
          object-fit:cover;
          display:block;
          margin-bottom:12px;
        "
      >

      <label>Escolher foto de perfil</label>

      <input
        id="avatarInput"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style="display:block;margin-top:10px"
      >
    </div>

    <form id="profileForm">

      <label>Nome de exibição</label>

      <input
        id="displayName"
        maxlength="60"
        required
        value="${perfil.display_name || ""}"
        style="display:block;width:100%;padding:12px;margin:8px 0 18px"
      >

      <label>Nome de usuário (@)</label>

      <input
        id="username"
        maxlength="30"
        required
        pattern="[a-zA-Z0-9_]+"
        value="${perfil.username || ""}"
        style="display:block;width:100%;padding:12px;margin:8px 0 18px"
      >

      <label>Biografia</label>

      <textarea
        id="bio"
        maxlength="300"
        style="display:block;width:100%;padding:12px;margin:8px 0 18px"
      >${perfil.bio || ""}</textarea>

      <label>Idioma preferido</label>

      <select
        id="language"
        style="display:block;width:100%;padding:12px;margin:8px 0 18px"
      >
        <option value="pt-BR">Português</option>
        <option value="en">English</option>
        <option value="ja">日本語</option>
        <option value="es">Español</option>
      </select>

      <button type="submit">Salvar perfil</button>

      <p
        id="profileMessage"
        style="margin-top:15px;color:#c4a5fd"
      ></p>
    </form>
  `;

  const main = document.querySelector("main");

  if (!main) {
    throw new Error("Não foi possível localizar a área principal.");
  }

  main.prepend(area);

  // Botão para fechar o perfil e voltar ao catálogo.
  area.querySelector("#voltarPerfil").addEventListener("click", () => {
    area.remove();

    document.querySelector("#catalogo")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  });

  area.querySelector("#language").value =
    perfil.language || "pt-BR";

  const avatarInput = area.querySelector("#avatarInput");

  avatarInput.addEventListener("change", async () => {
    const arquivo = avatarInput.files[0];

    if (!arquivo) return;

    const message = area.querySelector("#profileMessage");

    try {
      message.textContent = "Enviando foto...";

      const url = await enviarAvatar(arquivo);

      area.querySelector("#avatarPreview").src = url;

      message.textContent = "Foto atualizada com sucesso!";

    } catch (error) {
      message.textContent =
        "Erro ao enviar foto: " + error.message;
    }
  });

  area.querySelector("#profileForm").addEventListener(
    "submit",
    async event => {
      event.preventDefault();

      const message = area.querySelector("#profileMessage");

      const username = area
        .querySelector("#username")
        .value.trim()
        .toLowerCase();

      if (!/^[a-z0-9_]{3,30}$/.test(username)) {
        message.textContent =
          "Use de 3 a 30 caracteres: letras, números ou _.";
        return;
      }

      try {
        message.textContent = "Salvando perfil...";

        perfil = await salvarPerfil({
          display_name: area
            .querySelector("#displayName")
            .value.trim(),

          username,

          bio: area.querySelector("#bio").value.trim(),

          language: area.querySelector("#language").value
        });

        message.textContent = "Perfil salvo com sucesso!";

      } catch (error) {
        message.textContent = "Erro: " + error.message;
      }
    }
  );
}


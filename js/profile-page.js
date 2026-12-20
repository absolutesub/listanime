
import { supabase } from "./supabase.js";
import {
  buscarPerfil,
  salvarPerfil,
  enviarAvatar
} from "./profile.js";

export async function abrirPerfil() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    alert("Entre na sua conta para acessar seu perfil.");
    return;
  }

  let perfil;

  try {
    perfil = await buscarPerfil();
  } catch (error) {
    const { data, error: insertError } = await supabase
      .from("profiles")
      .insert({ id: user.id })
      .select()
      .single();

    if (insertError) {
      alert("Não foi possível carregar o perfil: " + insertError.message);
      return;
    }

    perfil = data;
  }

  document.querySelector("#perfil")?.remove();

  const area = document.createElement("section");
  area.id = "perfil";
  area.style.cssText =
    "padding:30px 6%;background:#191426;color:white;";

  area.innerHTML = `
    <h2>Meu perfil</h2>
    <div style="margin:20px 0">
      <img id="avatarPreview"
        src="${perfil.avatar_url || "https://placehold.co/120x120?text=Foto"}"
        alt="Foto de perfil"
        style="width:110px;height:110px;border-radius:50%;object-fit:cover">
      <p><input id="avatarInput" type="file" accept="image/png,image/jpeg,image/webp"></p>
    </div>
    <form id="profileForm">
      <p>Nome de exibição</p>
      <input id="displayName" maxlength="60" required
        value="${perfil.display_name || ""}">
      <p>Nome de usuário</p>
      <input id="username" maxlength="30"
        value="${perfil.username || ""}">
      <p>Biografia</p>
      <textarea id="bio" maxlength="300">${perfil.bio || ""}</textarea>
      <p>Idioma</p>
      <select id="language">
        <option value="pt-BR">Português</option>
        <option value="en">English</option>
        <option value="ja">日本語</option>
        <option value="es">Español</option>
      </select>
      <p><button type="submit">Salvar perfil</button></p>
      <p id="profileMessage"></p>
    </form>
  `;

  document.querySelector("main").prepend(area);

  area.querySelector("#language").value = perfil.language || "pt-BR";

  const avatarInput = area.querySelector("#avatarInput");

  avatarInput.addEventListener("change", async () => {
    const arquivo = avatarInput.files[0];
    if (!arquivo) return;

    try {
      const url = await enviarAvatar(arquivo);
      area.querySelector("#avatarPreview").src = url;
      area.querySelector("#profileMessage").textContent =
        "Foto atualizada!";
    } catch (error) {
      alert(error.message);
    }
  });

  area.querySelector("#profileForm").addEventListener("submit", async event => {
    event.preventDefault();

    try {
      await salvarPerfil({
        display_name: area.querySelector("#displayName").value.trim(),
        username: area.querySelector("#username").value.trim().toLowerCase(),
        bio: area.querySelector("#bio").value.trim(),
        language: area.querySelector("#language").value
      });

      area.querySelector("#profileMessage").textContent =
        "Perfil salvo com sucesso!";
    } catch (error) {
      area.querySelector("#profileMessage").textContent =
        "Erro: " + error.message;
    }
  });
}

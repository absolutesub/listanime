
import { cadastrar, entrar, sair } from "./auth.js";
import { supabase } from "./supabase.js";
import { abrirPerfil } from "./profile-page.js";

const header = document.querySelector("header");
const main = document.querySelector("main");

if (!header || !main) {
  throw new Error("Não foi possível localizar o header ou main do ListAnime.");
}

const area = document.createElement("div");
area.id = "accountArea";
area.style.cssText =
  "display:flex;gap:8px;align-items:center;flex-wrap:wrap";

header.appendChild(area);

const panel = document.createElement("section");
panel.id = "authPanel";
panel.style.cssText = `
  display:none;
  max-width:420px;
  margin:25px auto;
  padding:25px;
  background:#211a30;
  border-radius:14px;
`;

panel.innerHTML = `
  <h2 id="authTitle" style="margin-bottom:18px">
    Entrar no ListAnime
  </h2>

  <form id="authForm">
    <input id="name" placeholder="Seu nome"
      style="display:none;width:100%;padding:13px;margin-bottom:12px">

    <input id="email" type="email" placeholder="Seu e-mail"
      required style="width:100%;padding:13px;margin-bottom:12px">

    <input id="password" type="password" placeholder="Sua senha"
      required minlength="8"
      style="width:100%;padding:13px;margin-bottom:15px">

    <button id="submitButton" type="submit"
      style="width:100%">
      Entrar
    </button>
  </form>

  <p id="authMessage" style="margin-top:15px;color:#c4a5fd"></p>

  <button id="closeAuth" type="button"
    style="margin-top:12px;background:#393044">
    Fechar
  </button>
`;

main.prepend(panel);

let mode = "login";
let enviandoFormulario = false;

const authTitle = document.getElementById("authTitle");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");
const submitButton = document.getElementById("submitButton");
const closeAuth = document.getElementById("closeAuth");

function openPanel(selectedMode) {
  mode = selectedMode;

  panel.style.display = "block";

  authTitle.textContent =
    mode === "register"
      ? "Criar sua conta"
      : "Entrar no ListAnime";

  nameInput.style.display =
    mode === "register" ? "block" : "none";

  submitButton.textContent =
    mode === "register" ? "Cadastrar" : "Entrar";

  authMessage.textContent = "";
}

closeAuth.onclick = () => {
  panel.style.display = "none";
};

authForm.addEventListener("submit", async event => {
  event.preventDefault();

  if (enviandoFormulario) return;

  enviandoFormulario = true;

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  authMessage.textContent = "Aguarde...";
  submitButton.disabled = true;

  try {
    if (mode === "register") {
      if (!name) {
        throw new Error("Informe seu nome.");
      }

      const result = await cadastrar(name, email, password);

      authMessage.textContent = result.session
        ? "Conta criada com sucesso!"
        : "Cadastro realizado! Confira seu e-mail.";

      if (result.session) {
        panel.style.display = "none";
      }

    } else {
      await entrar(email, password);

      authMessage.textContent = "Login realizado com sucesso!";
      panel.style.display = "none";
    }

  } catch (error) {
    authMessage.textContent =
      error.message || "Não foi possível concluir.";

  } finally {
    enviandoFormulario = false;
    submitButton.disabled = false;
  }
});

function atualizarMenu(session) {
  area.replaceChildren();

  if (session?.user) {
    const profileButton = document.createElement("button");

    profileButton.textContent = "Meu Perfil";
    profileButton.onclick = abrirPerfil;

    const logout = document.createElement("button");

    logout.textContent = "Sair";
    logout.style.background = "#393044";

    logout.onclick = async () => {
      logout.disabled = true;

      try {
        await sair();

        panel.style.display = "none";
        document.querySelector("#perfil")?.remove();

      } catch (error) {
        alert(error.message);

      } finally {
        logout.disabled = false;
      }
    };

    area.append(profileButton, logout);

  } else {
    const login = document.createElement("button");

    login.textContent = "Entrar";
    login.onclick = () => openPanel("login");

    const register = document.createElement("button");

    register.textContent = "Criar conta";
    register.onclick = () => openPanel("register");

    area.append(login, register);

    document.querySelector("#perfil")?.remove();
  }
}

// Inicialização centralizada pelo evento de autenticação.
supabase.auth.onAuthStateChange((event, session) => {
  atualizarMenu(session);

  if (event === "SIGNED_IN") {
    panel.style.display = "none";
  }
});


import { cadastrar, entrar, sair } from "./auth.js";
import { supabase } from "./supabase.js";

const header = document.querySelector("header");

const area = document.createElement("div");
area.id = "accountArea";
area.style.cssText = "display:flex;gap:8px;align-items:center;flex-wrap:wrap";

area.innerHTML = `
  <button id="loginButton">Entrar</button>
  <button id="registerButton">Criar conta</button>
`;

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
  <h2 id="authTitle" style="margin-bottom:18px">Entrar no ListAnime</h2>

  <form id="authForm">
    <input id="name" placeholder="Seu nome" 
      style="display:none;width:100%;padding:13px;margin-bottom:12px">

    <input id="email" type="email" placeholder="Seu e-mail"
      required style="width:100%;padding:13px;margin-bottom:12px">

    <input id="password" type="password" placeholder="Sua senha"
      required minlength="8"
      style="width:100%;padding:13px;margin-bottom:15px">

    <button id="submitButton" type="submit" style="width:100%">
      Entrar
    </button>
  </form>

  <p id="authMessage" style="margin-top:15px;color:#c4a5fd"></p>

  <button id="closeAuth" type="button"
    style="margin-top:12px;background:#393044">
    Fechar
  </button>
`;

document.querySelector("main").prepend(panel);

let mode = "login";

function openPanel(selectedMode) {
  mode = selectedMode;
  panel.style.display = "block";

  document.getElementById("authTitle").textContent =
    mode === "register" ? "Criar sua conta" : "Entrar no ListAnime";

  document.getElementById("name").style.display =
    mode === "register" ? "block" : "none";

  document.getElementById("submitButton").textContent =
    mode === "register" ? "Cadastrar" : "Entrar";

  document.getElementById("authMessage").textContent = "";
}

document.getElementById("loginButton").onclick =
  () => openPanel("login");

document.getElementById("registerButton").onclick =
  () => openPanel("register");

document.getElementById("closeAuth").onclick = () => {
  panel.style.display = "none";
};

document.getElementById("authForm").addEventListener(
  "submit",
  async event => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("authMessage");
    const submit = document.getElementById("submitButton");

    message.textContent = "Aguarde...";
    submit.disabled = true;

    try {
      if (mode === "register") {
        if (!name) throw new Error("Informe seu nome.");

        const result = await cadastrar(name, email, password);

        message.textContent = result.session
          ? "Conta criada com sucesso!"
          : "Cadastro realizado! Confira seu e-mail para confirmar a conta.";
      } else {
        await entrar(email, password);
        message.textContent = "Login realizado com sucesso!";
      }
    } catch (error) {
      message.textContent = error.message || "Não foi possível concluir.";
    } finally {
      submit.disabled = false;
    }
  }
);

supabase.auth.onAuthStateChange((_event, session) => {
  area.replaceChildren();

  if (session?.user) {
    const greeting = document.createElement("span");
    greeting.textContent =
      "Olá, " +
      (session.user.user_metadata?.display_name || session.user.email);

    const logout = document.createElement("button");
    logout.textContent = "Sair";
    logout.onclick = async () => {
      try {
        await sair();
      } catch (error) {
        alert(error.message);
      }
    };

    area.append(greeting, logout);
  } else {
    const login = document.createElement("button");
    login.textContent = "Entrar";
    login.onclick = () => openPanel("login");

    const register = document.createElement("button");
    register.textContent = "Criar conta";
    register.onclick = () => openPanel("register");

    area.append(login, register);
  }
});

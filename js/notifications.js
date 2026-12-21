import { supabase } from "./supabase.js";

const section = document.getElementById("notificacoes");
const status = document.getElementById("notificationsStatus");
const list = document.getElementById("notificationsList");
const unreadBadge = document.getElementById("notificationsBadge");
const markAllButton = document.getElementById("markAllNotifications");
let currentUser = null;

function formatDate(value) {
  return new Date(value).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short"
  });
}

function updateBadge(count) {
  if (!unreadBadge) return;
  unreadBadge.textContent = count > 99 ? "99+" : String(count);
  unreadBadge.hidden = count === 0;
}

function showMessage(text) {
  if (status) status.textContent = text;
}

async function markNotificationRead(notification) {
  if (!currentUser || notification.read_at) return;
  const { error } = await supabase
    .from("notifications")
    .update({read_at: new Date().toISOString()})
    .eq("id", notification.id)
    .eq("user_id", currentUser.id);
  if (error) throw error;
  notification.read_at = new Date().toISOString();
  await loadNotifications();
}

function renderNotifications(notifications) {
  if (!list) return;
  list.replaceChildren();
  if (!notifications.length) {
    list.appendChild(document.createElement("p")).textContent = "Você não tem notificações ainda.";
    return;
  }
  notifications.forEach(notification => {
    const item = document.createElement("article");
    item.className = `notification-item${notification.read_at ? "" : " notification-unread"}`;
    const title = document.createElement("strong");
    title.textContent = notification.title;
    const message = document.createElement("p");
    message.textContent = notification.message;
    const date = document.createElement("small");
    date.textContent = formatDate(notification.created_at);
    item.append(title, message, date);
    if (notification.link) {
      const link = document.createElement("a");
      link.href = notification.link;
      link.textContent = "Abrir";
      link.addEventListener("click", () => markNotificationRead(notification));
      item.appendChild(link);
    }
    if (!notification.read_at) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Marcar como lida";
      button.addEventListener("click", async () => {
        button.disabled = true;
        try {
          await markNotificationRead(notification);
        } catch (error) {
          showMessage(`Não foi possível marcar como lida: ${error.message || "erro desconhecido"}`);
          button.disabled = false;
        }
      });
      item.appendChild(button);
    }
    list.appendChild(item);
  });
}

export async function loadNotifications() {
  if (!currentUser) {
    updateBadge(0);
    renderNotifications([]);
    showMessage("Entre na sua conta para visualizar suas notificações.");
    return;
  }
  showMessage("Carregando notificações...");
  const {data, error} = await supabase
    .from("notifications")
    .select("id, actor_id, type, title, message, link, metadata, read_at, created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", {ascending: false})
    .limit(100);
  if (error) {
    showMessage(`Não foi possível carregar as notificações: ${error.message || "erro desconhecido"}`);
    return;
  }
  const notifications = data || [];
  updateBadge(notifications.filter(notification => !notification.read_at).length);
  showMessage(`${notifications.length} notificação${notifications.length === 1 ? "" : "ões"}.`);
  renderNotifications(notifications);
}

markAllButton?.addEventListener("click", async () => {
  if (!currentUser) return;
  markAllButton.disabled = true;
  try {
    const {error} = await supabase
      .from("notifications")
      .update({read_at: new Date().toISOString()})
      .eq("user_id", currentUser.id)
      .is("read_at", null);
    if (error) throw error;
    await loadNotifications();
  } catch (error) {
    showMessage(`Não foi possível marcar as notificações: ${error.message || "erro desconhecido"}`);
  } finally {
    markAllButton.disabled = false;
  }
});

supabase.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;
  queueMicrotask(loadNotifications);
});

export function setNotificationsUser(user) {
  currentUser = user || null;
  loadNotifications();
}

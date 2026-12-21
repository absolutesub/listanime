import { supabase } from "./supabase.js";

function validPublicUrl(value) {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

function applySiteSettings(settings) {
  if (!settings) return;

  const siteName = settings.site_name || "ListAnime";
  document.title = `${siteName} — Sua comunidade de animes`;
  document.documentElement.style.setProperty("--site-primary", settings.primary_color || "#8b5cf6");
  document.documentElement.style.setProperty("--site-secondary", settings.secondary_color || "#c4a5fd");
  document.documentElement.style.setProperty("--site-background", settings.background_color || "#100d1c");

  document.body.style.background = settings.background_color || "#100d1c";
  document.querySelector(".logo").textContent = siteName;
  document.querySelector(".logo").style.color = settings.primary_color || "#a78bfa";

  const logoUrl = validPublicUrl(settings.logo_url);
  if (logoUrl) {
    const logo = document.querySelector(".logo");
    logo.replaceChildren();
    const image = document.createElement("img");
    image.src = logoUrl;
    image.alt = siteName;
    image.style.cssText = "max-height:42px;max-width:180px;object-fit:contain;vertical-align:middle";
    logo.appendChild(image);
  }

  const faviconUrl = validPublicUrl(settings.favicon_url);
  if (faviconUrl) {
    let favicon = document.querySelector("link[data-site-favicon]");
    if (!favicon) {
      favicon = document.createElement("link");
      favicon.rel = "icon";
      favicon.dataset.siteFavicon = "true";
      document.head.appendChild(favicon);
    }
    favicon.href = faviconUrl;
  }
}

async function loadSiteSettings() {
  const { data, error } = await supabase
    .from("site_settings")
    .select("site_name, logo_url, mobile_logo_url, favicon_url, primary_color, secondary_color, background_color")
    .eq("id", "default")
    .maybeSingle();

  if (error) {
    console.warn("Não foi possível carregar as configurações visuais.", error);
    return;
  }
  applySiteSettings(data);
}

loadSiteSettings();

import { api } from './util.js';
import { renderHome } from './views/home.js';
import { renderMap } from './views/map.js';
import { renderBuilder } from './views/builder.js';
import { renderWorkspace } from './views/workspace.js';

export const state = { catalog: null };

export async function loadCatalog() {
  if (!state.catalog) state.catalog = await api('/catalog');
  return state.catalog;
}

const root = document.getElementById('app');

async function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [section, id, view] = hash.split('/');
  document.querySelectorAll('dialog[open]').forEach((d) => d.close()); // ningún diálogo sobrevive a un cambio de pantalla
  document.documentElement.style.removeProperty('--brand'); // cada empresa pone su color al abrirse
  window.scrollTo(0, 0);
  try {
    await loadCatalog(); // dentro del try: si la base de datos no responde, se avisa en vez de quedar en blanco
    if (section === 'mapa') return await renderMap(root);
    if (section === 'nueva') return await renderBuilder(root);
    if (section === 'e' && id) return await renderWorkspace(root, Number(id), view || 'resumen');
    return await renderHome(root);
  } catch (e) {
    root.innerHTML = `<div class="page"><div class="empty" style="margin-top:48px">
      <h2>No se pudo abrir esta vista</h2><p class="muted">${e.message}</p>${state.catalog
        ? '<a class="btn" href="#/">Volver al inicio</a>'
        : '<button class="btn" type="button" onclick="location.reload()">Reintentar</button>'}</div></div>`;
  }
}

window.addEventListener('hashchange', route);
route();

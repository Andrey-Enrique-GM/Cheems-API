// Vista de mangas (versión simple): lista, crea, edita y elimina usando la API
const campos = ["title", "description", "editorial"];
const limites = { title: 70, description: 100, editorial: 60 };

const lista = document.getElementById("grid");
const modal = document.getElementById("modal");
const form = document.getElementById("manga-form");
const buscador = document.getElementById("search");
let mangas = [];

// GET /mangas
async function cargar() {
    const resp = await fetch("/mangas");
    mangas = await resp.json();
    mostrar();
}

// Dibuja las tarjetas (filtradas por el buscador)
function mostrar() {
    const texto = buscador.value.toLowerCase();
    const visibles = mangas.filter(m => (m.title + " " + m.editorial).toLowerCase().includes(texto));

    lista.innerHTML = "";
    visibles.forEach(m => {
        const tarjeta = document.createElement("article");
        tarjeta.className = "card";
        tarjeta.innerHTML = `
            <h3 class="card__title"></h3>
            <span class="card__editorial"></span>
            <p class="card__desc"></p>
            <div class="card__actions">
                <button class="btn btn--small">Editar</button>
                <button class="btn btn--small btn--danger">Eliminar</button>
            </div>`;
        // textContent evita que el texto del usuario se interprete como HTML
        tarjeta.querySelector("h3").textContent = m.title;
        tarjeta.querySelector("span").textContent = m.editorial;
        tarjeta.querySelector("p").textContent = m.description;

        const [editar, eliminar] = tarjeta.querySelectorAll("button");
        editar.onclick = () => abrir(m);
        eliminar.onclick = () => borrar(m);
        lista.append(tarjeta);
    });

    document.getElementById("empty").hidden = visibles.length > 0;
    document.getElementById("counter").textContent = visibles.length + " de " + mangas.length + " mangas";
}

// Abre el formulario vacío (nuevo) o con los datos del manga (editar)
function abrir(manga) {
    form.reset();
    document.getElementById("manga-id").value = manga ? manga.id : "";
    document.getElementById("modal-title").textContent = manga ? "Editar manga" : "Nuevo manga";
    if (manga) campos.forEach(c => document.getElementById(c).value = manga[c]);
    contar();
    modal.hidden = false;
}

// Contador de caracteres (0/70, etc.)
function contar() {
    campos.forEach(c => {
        document.getElementById("count-" + c).textContent = document.getElementById(c).value.length + "/" + limites[c];
    });
}

// POST /manga (nuevo) o PUT /manga/<id> (editar)
form.onsubmit = async (e) => {
    e.preventDefault();

    // Validaciones
    const datos = {};
    for (const c of campos) {
        datos[c] = document.getElementById(c).value.trim();
        if (!datos[c]) return alert("El campo " + c + " es obligatorio");
        if (datos[c].length > limites[c]) return alert("El campo " + c + " no puede pasar de " + limites[c] + " caracteres");
    }

    const id = document.getElementById("manga-id").value;
    const resp = await fetch(id ? "/manga/" + id : "/manga", {
        method: id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos),
    });

    if (!resp.ok) {
        const error = await resp.json();
        return alert(error.message);
    }
    modal.hidden = true;
    cargar();
};

// DELETE /manga/<id>
async function borrar(manga) {
    if (!confirm('¿Eliminar "' + manga.title + '"?')) return;
    const resp = await fetch("/manga/" + manga.id, { method: "DELETE" });
    if (resp.ok) cargar();
    else alert("No se pudo eliminar");
}

// Eventos
document.getElementById("btn-new").onclick = () => abrir(null);
document.querySelectorAll("#modal [data-close]").forEach(el => el.onclick = () => modal.hidden = true);
buscador.oninput = mostrar;
campos.forEach(c => document.getElementById(c).oninput = contar);

cargar();
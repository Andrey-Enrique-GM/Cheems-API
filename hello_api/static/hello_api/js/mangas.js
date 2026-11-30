// Vista de mangas: consume la API de Cheems (GET /mangas, POST /manga, PUT/DELETE /manga/<id>)
(function () {
    "use strict";

    const API_LIST = "/mangas";
    const API_ITEM = "/manga";
    const LIMITS = { title: 70, description: 100, editorial: 60 };
    const LABELS = { title: "El título", description: "La descripción", editorial: "La editorial" };

    const $ = (id) => document.getElementById(id);
    const grid = $("grid");
    const emptyMsg = $("empty");
    const counter = $("counter");
    const search = $("search");
    const modal = $("modal");
    const confirmModal = $("confirm");
    const form = $("manga-form");
    const fields = ["title", "description", "editorial"];

    let mangas = [];
    let pendingDeleteId = null;
    let toastTimer = null;

    // ---------- Utilidades ----------
    function showToast(text, isError) {
        const toast = $("toast");
        toast.textContent = text;
        toast.classList.toggle("toast--error", Boolean(isError));
        toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
    }

    async function request(url, options) {
        const response = await fetch(url, options);
        let data = null;
        try { data = await response.json(); } catch (e) { /* respuesta sin cuerpo */ }
        if (!response.ok) {
            throw new Error((data && data.message) || "Error del servidor (" + response.status + ")");
        }
        return data;
    }

    // ---------- Render ----------
    function render() {
        const term = search.value.trim().toLowerCase();
        const visible = mangas.filter((m) =>
            m.title.toLowerCase().includes(term) || m.editorial.toLowerCase().includes(term)
        );

        grid.replaceChildren();
        visible.forEach((manga, index) => {
            const card = document.createElement("article");
            card.className = "card";
            card.style.animationDelay = Math.min(index * 40, 400) + "ms";

            const title = document.createElement("h3");
            title.className = "card__title";
            title.textContent = manga.title; // textContent evita inyección de HTML

            const editorial = document.createElement("span");
            editorial.className = "card__editorial";
            editorial.textContent = manga.editorial || "Sin editorial";

            const desc = document.createElement("p");
            desc.className = "card__desc";
            desc.textContent = manga.description || "Sin descripción";

            const actions = document.createElement("div");
            actions.className = "card__actions";

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "btn btn--small";
            editBtn.textContent = "Editar";
            editBtn.addEventListener("click", () => openForm(manga));

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn btn--small btn--danger";
            delBtn.textContent = "Eliminar";
            delBtn.addEventListener("click", () => openConfirm(manga));

            actions.append(editBtn, delBtn);
            card.append(title, editorial, desc, actions);
            grid.append(card);
        });

        emptyMsg.hidden = visible.length > 0;
        emptyMsg.textContent = mangas.length === 0
            ? "No hay mangas todavía. ¡Agrega el primero!"
            : "Ningún manga coincide con la búsqueda.";
        counter.textContent = visible.length + " de " + mangas.length + " mangas";
    }

    async function loadMangas() {
        try {
            mangas = await request(API_LIST);
            render();
        } catch (error) {
            showToast("No se pudo cargar la lista: " + error.message, true);
        }
    }

    // ---------- Formulario ----------
    function updateCounters() {
        fields.forEach((f) => {
            $("count-" + f).textContent = $(f).value.length + "/" + LIMITS[f];
        });
    }

    function clearErrors() {
        fields.forEach((f) => {
            $(f).classList.remove("invalid");
            form.querySelector('[data-error-for="' + f + '"]').textContent = "";
        });
    }

    function setError(field, message) {
        $(field).classList.add("invalid");
        form.querySelector('[data-error-for="' + field + '"]').textContent = message;
    }

    // Validación en el cliente (la API vuelve a validar en el servidor)
    function validate() {
        clearErrors();
        let valid = true;
        fields.forEach((f) => {
            const value = $(f).value.trim();
            if (!value) {
                setError(f, LABELS[f] + " es obligatorio.");
                valid = false;
            } else if (value.length > LIMITS[f]) {
                setError(f, LABELS[f] + " no puede pasar de " + LIMITS[f] + " caracteres.");
                valid = false;
            }
        });
        return valid;
    }

    function openForm(manga) {
        clearErrors();
        form.reset();
        $("manga-id").value = manga ? manga.id : "";
        $("modal-title").textContent = manga ? "Editar manga" : "Nuevo manga";
        if (manga) {
            fields.forEach((f) => { $(f).value = manga[f] || ""; });
        }
        updateCounters();
        modal.hidden = false;
        $("title").focus();
    }

    async function submitForm(event) {
        event.preventDefault();
        if (!validate()) return;

        const id = $("manga-id").value;
        const payload = {};
        fields.forEach((f) => { payload[f] = $(f).value.trim(); });

        const saveBtn = $("btn-save");
        saveBtn.disabled = true;
        try {
            await request(id ? API_ITEM + "/" + id : API_ITEM, {
                method: id ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            modal.hidden = true;
            showToast(id ? "Manga actualizado" : "Manga creado");
            await loadMangas();
        } catch (error) {
            showToast(error.message, true);
        } finally {
            saveBtn.disabled = false;
        }
    }

    // ---------- Eliminar ----------
    function openConfirm(manga) {
        pendingDeleteId = manga.id;
        $("confirm-text").textContent = "¿Seguro que deseas eliminar \"" + manga.title + "\"? Esta acción no se puede deshacer.";
        confirmModal.hidden = false;
    }

    async function deleteManga() {
        if (pendingDeleteId === null) return;
        const btn = $("btn-delete");
        btn.disabled = true;
        try {
            await request(API_ITEM + "/" + pendingDeleteId, { method: "DELETE" });
            confirmModal.hidden = true;
            showToast("Manga eliminado");
            await loadMangas();
        } catch (error) {
            showToast(error.message, true);
        } finally {
            btn.disabled = false;
            pendingDeleteId = null;
        }
    }

    // ---------- Eventos ----------
    $("btn-new").addEventListener("click", () => openForm(null));
    $("btn-delete").addEventListener("click", deleteManga);
    form.addEventListener("submit", submitForm);
    search.addEventListener("input", render);
    fields.forEach((f) => $(f).addEventListener("input", () => {
        updateCounters();
        $(f).classList.remove("invalid");
        form.querySelector('[data-error-for="' + f + '"]').textContent = "";
    }));

    document.querySelectorAll("[data-close]").forEach((el) => {
        el.addEventListener("click", () => {
            modal.hidden = true;
            confirmModal.hidden = true;
        });
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
            modal.hidden = true;
            confirmModal.hidden = true;
        }
    });

    loadMangas();
})();
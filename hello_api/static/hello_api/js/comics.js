
(function () {
    "use strict";

    // Rutas de la API
    const API_LIST = "/comics";
    const API_ITEM = "/comic";

    const LIMITS = {
        title: 70,
        description: 100,
        editorial: 60
    };

    const LABELS = {
        title: "El título",
        description: "La descripción",
        editorial: "La editorial"
    };

    const $ = (id) => document.getElementById(id);

    const grid = $("grid");
    const emptyMsg = $("empty");
    const counter = $("counter");
    const search = $("search");
    const modal = $("modal");
    const confirmModal = $("confirm");
    const form = $("comic-form");

    const fields = ["title", "description", "editorial"];

    let comics = [];
    let pendingDeleteId = null;
    let toastTimer = null;

    // Mostrar mensajes
    function showToast(text, isError) {
        const toast = $("toast");

        toast.textContent = text;
        toast.classList.toggle("toast--error", Boolean(isError));
        toast.hidden = false;

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.hidden = true;
        }, 2600);
    }

    // Realizar peticiones HTTP
    async function request(url, options) {
        const response = await fetch(url, options);

        let data = null;

        try {
            data = await response.json();
        } catch (e) {}

        if (!response.ok) {
            throw new Error(
                (data && data.message) ||
                "Error del servidor (" + response.status + ")"
            );
        }

        return data;
    }

    // Mostrar los comics
    function render() {
        const term = search.value.trim().toLowerCase();

        const visible = comics.filter((comic) =>
            comic.title.toLowerCase().includes(term) ||
            comic.editorial.toLowerCase().includes(term)
        );

        grid.replaceChildren();

        visible.forEach((comic, index) => {

            const card = document.createElement("article");
            card.className = "card";
            card.style.animationDelay =
                Math.min(index * 40, 400) + "ms";

            const title = document.createElement("h3");
            title.className = "card__title";
            title.textContent = comic.title;

            const editorial = document.createElement("span");
            editorial.className = "card__editorial";
            editorial.textContent =
                comic.editorial || "Sin editorial";

            const desc = document.createElement("p");
            desc.className = "card__desc";
            desc.textContent =
                comic.description || "Sin descripción";

            const actions = document.createElement("div");
            actions.className = "card__actions";

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "btn btn--small";
            editBtn.textContent = "Editar";

            editBtn.addEventListener("click", () => {
                openForm(comic);
            });

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "btn btn--small btn--danger";
            delBtn.textContent = "Eliminar";

            delBtn.addEventListener("click", () => {
                openConfirm(comic);
            });

            actions.append(editBtn, delBtn);

            card.append(title, editorial, desc, actions);

            grid.append(card);
        });

        emptyMsg.hidden = visible.length > 0;

        emptyMsg.textContent = comics.length === 0
            ? "No hay comics todavía. ¡Agrega el primero!"
            : "Ningún comic coincide con la búsqueda.";

        counter.textContent =
            visible.length + " de " + comics.length + " comics";
    }

    // Obtener todos los comics
    async function loadComics() {
        try {
            comics = await request(API_LIST);
            render();
        } catch (error) {
            showToast(
                "No se pudo cargar la lista: " + error.message,
                true
            );
        }
    }

    // Actualizar contadores de caracteres
    function updateCounters() {
        fields.forEach((field) => {
            $("count-" + field).textContent =
                $(field).value.length + "/" + LIMITS[field];
        });
    }

    // Limpiar errores
    function clearErrors() {
        fields.forEach((field) => {
            $(field).classList.remove("invalid");

            form.querySelector(
                '[data-error-for="' + field + '"]'
            ).textContent = "";
        });
    }

    // Mostrar error en un campo
    function setError(field, message) {
        $(field).classList.add("invalid");

        form.querySelector(
            '[data-error-for="' + field + '"]'
        ).textContent = message;
    }

    // Validar formulario
    function validate() {
        clearErrors();

        let valid = true;

        fields.forEach((field) => {
            const value = $(field).value.trim();

            if (!value) {
                setError(
                    field,
                    LABELS[field] + " es obligatorio."
                );

                valid = false;

            } else if (value.length > LIMITS[field]) {
                setError(
                    field,
                    LABELS[field] +
                    " no puede pasar de " +
                    LIMITS[field] +
                    " caracteres."
                );

                valid = false;
            }
        });

        return valid;
    }

    // Abrir formulario para crear o editar
    function openForm(comic) {
        clearErrors();
        form.reset();

        $("comic-id").value = comic ? comic.id : "";

        $("modal-title").textContent =
            comic ? "Editar comic" : "Nuevo comic";

        if (comic) {
            fields.forEach((field) => {
                $(field).value = comic[field] || "";
            });
        }

        updateCounters();

        modal.hidden = false;

        $("title").focus();
    }

    // Guardar o actualizar comic
    async function submitForm(event) {
        event.preventDefault();

        if (!validate()) return;

        const id = $("comic-id").value;

        const payload = {};

        fields.forEach((field) => {
            payload[field] = $(field).value.trim();
        });

        const saveBtn = $("btn-save");
        saveBtn.disabled = true;

        try {
            await request(
                id ? API_ITEM + "/" + id : API_ITEM,
                {
                    method: id ? "PUT" : "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify(payload)
                }
            );

            modal.hidden = true;

            showToast(
                id ? "Comic actualizado" : "Comic creado"
            );

            await loadComics();

        } catch (error) {
            showToast(error.message, true);

        } finally {
            saveBtn.disabled = false;
        }
    }

    // Confirmar eliminación
    function openConfirm(comic) {
        pendingDeleteId = comic.id;

        $("confirm-text").textContent =
            '¿Seguro que deseas eliminar "' +
            comic.title +
            '"? Esta acción no se puede deshacer.';

        confirmModal.hidden = false;
    }

    // Eliminar comic
    async function deleteComic() {
        if (pendingDeleteId === null) return;

        const btn = $("btn-delete");
        btn.disabled = true;

        try {
            await request(
                API_ITEM + "/" + pendingDeleteId,
                {
                    method: "DELETE"
                }
            );

            confirmModal.hidden = true;

            showToast("Comic eliminado");

            await loadComics();

        } catch (error) {
            showToast(error.message, true);

        } finally {
            btn.disabled = false;
            pendingDeleteId = null;
        }
    }

    // Eventos
    $("btn-new").addEventListener("click", () => {
        openForm(null);
    });

    $("btn-delete").addEventListener("click", deleteComic);

    form.addEventListener("submit", submitForm);

    search.addEventListener("input", render);

    fields.forEach((field) => {
        $(field).addEventListener("input", () => {
            updateCounters();

            $(field).classList.remove("invalid");

            form.querySelector(
                '[data-error-for="' + field + '"]'
            ).textContent = "";
        });
    });

    document.querySelectorAll("[data-close]").forEach((el) => {
        el.addEventListener("click", () => {
            modal.hidden = true;
            confirmModal.hidden = true;
        });
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            modal.hidden = true;
            confirmModal.hidden = true;
        }
    });

    // Cargar comics al entrar
    loadComics();

})();

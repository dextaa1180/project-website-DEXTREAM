const entities = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
};
/** Markup yang sudah aman: disisipkan `html` tanpa di-escape lagi. */
export class Html {
    value;
    constructor(value) {
        this.value = value;
    }
}
function render(value) {
    if (value instanceof Html)
        return value.value;
    if (Array.isArray(value))
        return value.map(render).join("");
    if (value === null || value === undefined || value === false)
        return "";
    return String(value).replace(/[&<>"']/g, (char) => entities[char]);
}
// Nilai atribut harus diapit tanda kutip; URL dari sumber lewatkan safeUrl dulu.
export function html(strings, ...values) {
    return new Html(strings.map((part, i) => (i === 0 ? part : render(values[i - 1]) + part)).join(""));
}
export function safeUrl(url) {
    if (typeof url !== "string")
        return "";
    try {
        const { protocol } = new URL(url);
        return protocol === "http:" || protocol === "https:" ? url : "";
    }
    catch {
        return "";
    }
}

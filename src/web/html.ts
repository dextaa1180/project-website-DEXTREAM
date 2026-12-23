const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Markup yang sudah aman: disisipkan `html` tanpa di-escape lagi. */
export class Html {
  constructor(readonly value: string) {}
}

function render(value: unknown): string {
  if (value instanceof Html) return value.value;
  if (Array.isArray(value)) return value.map(render).join("");
  if (value === null || value === undefined || value === false) return "";

  return String(value).replace(/[&<>"']/g, (char) => entities[char]!);
}

// Nilai atribut harus diapit tanda kutip; URL dari sumber lewatkan safeUrl dulu.
export function html(strings: TemplateStringsArray, ...values: unknown[]): Html {
  return new Html(
    strings.map((part, i) => (i === 0 ? part : render(values[i - 1]) + part)).join("")
  );
}

export function safeUrl(url: unknown): string {
  if (typeof url !== "string") return "";

  try {
    const { protocol } = new URL(url);

    return protocol === "http:" || protocol === "https:" ? url : "";
  } catch {
    return "";
  }
}

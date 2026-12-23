import assert from "node:assert/strict";
import { test } from "node:test";
import { html, safeUrl } from "../../src/web/html.js";

test("escape teks sumber", () => {
  assert.equal(html`<p>${'<script>"x"&\'</script>'}</p>`.value,
    "<p>&lt;script&gt;&quot;x&quot;&amp;&#39;&lt;/script&gt;</p>");
});
test("Html dan array tidak di-escape ulang, nilai kosong hilang", () => {
  assert.equal(html`${[html`<i>${"a<"}</i>`, html`<b></b>`]}${null}${undefined}${false}${0}`.value,
    "<i>a&lt;</i><b></b>0");
});
test("safeUrl hanya http/https", () => {
  assert.equal(safeUrl("https://a.test/x?y=1"), "https://a.test/x?y=1");
  for (const bad of ["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,x", "/relatif", "", undefined])
    assert.equal(safeUrl(bad), "");
});

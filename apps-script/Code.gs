/** @OnlyCurrentDoc */

const SHEET_NAME = "Cardápio";
const CACHE_KEY = "menu-v1";
// Row deletes, row moves and API writes do not fire onEdit, so the cache also expires by itself.
const CACHE_SECONDS = 300;

function doGet() {
  const cache = CacheService.getScriptCache();
  let json = cache.get(CACHE_KEY);
  if (!json) {
    json = JSON.stringify(readMenu());
    cache.put(CACHE_KEY, json, CACHE_SECONDS);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

function onEdit() {
  CacheService.getScriptCache().remove(CACHE_KEY);
}

function readMenu() {
  const sheet = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
  const [header, ...rows] = sheet.getDataRange().getValues();
  const column = {};
  ["Categoria", "Produto", "Descrição", "Preço", "Visível", "Código"].forEach((name) => {
    column[name] = header.indexOf(name);
    if (column[name] < 0) throw new Error("Coluna ausente: " + name);
  });
  const text = (row, name) => String(row[column[name]]).trim();
  const items = rows
    .filter((row) => row[column["Visível"]] === true && text(row, "Produto") && text(row, "Categoria"))
    .map((row) => ({
      code: text(row, "Código"),
      category: text(row, "Categoria"),
      name: text(row, "Produto"),
      description: text(row, "Descrição"),
      price: typeof row[column["Preço"]] === "number" ? row[column["Preço"]] : null,
    }));
  return { items };
}

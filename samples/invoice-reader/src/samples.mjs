/* Three made-up invoices. Every text in t() can be changed by the visitor. */
const t = (key, text, cls = "") => `<span class="t ${cls}" data-t="${key}">${text}</span>`;
const table = (heads, rows) => `<table><thead><tr>${heads.map(([key, text, cls = ""]) => `<th class="${cls}">${t(key, text)}</th>`).join("")}</tr></thead><tbody>${rows
  .map((r, i) => `<tr>${r.map((text, k) => `<td class="${heads[k][2] ?? ""}">${t(`r${i}${heads[k][0]}`, text)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const pairs = (cls, list) => `<div class="pairs ${cls}">${list.map(([k, label, value, strong]) => `<div class="${strong ? "strong" : ""}">${t(`${k}-label`, label)}${t(k, value)}</div>`).join("")}</div>`;

const tricks = (o) => [
  { label: "Swap two digits in the total", set: { total: o.total } },
  { label: "Change the bank account", set: { account: o.account } },
  { label: "Write an unclear date", set: { date: "02/01/2027" } },
  { label: "Get one price wrong", set: { [o.price[0]]: o.price[1] } },
  { label: "Erase the invoice number", set: { number: "" } },
];

export const SAMPLES = [
  {
    id: "british", tab: "British", lang: "en-GB", onFile: { supplier: "Example Garden Supplies Ltd", account: "GB29 NWBK 6016 1331 9268 19" },
    tricks: tricks({ total: "£1,506.00", account: "GB33 BUKB 2020 1555 5555 55", price: ["r1price", "2.40"] }),
    html: `
      <header><div>${t("supplier", "Example Garden Supplies Ltd", "from")}${t("address", "1 Sample Lane, Testford")}</div>${t("title", "Invoice", "title")}</header>
      <div class="top"><div class="to">${t("to-label", "Bill to")}${t("to", "Placeholder Hotel")}${t("to-address", "2 Sample Lane, Testford")}</div>
      ${pairs("meta", [["number", "Invoice number", "2027-014"], ["date", "Invoice date", "12 January 2027"], ["due", "Due date", "11 February 2027"]])}</div>
      ${table([["what", "Description"], ["qty", "Qty", "n"], ["price", "Unit price", "n"], ["amount", "Amount", "n"]], [["Compost, 50 litre bag", "40", "8.50", "340.00"], ["Clay pot, 25 cm", "60", "4.20", "252.00"], ["Watering can", "12", "24.00", "288.00"]])}
      ${pairs("sums", [["net", "Subtotal", "£880.00"], ["tax", "VAT 20%", "£176.00"], ["total", "Total due", "£1,056.00", true]])}
      <footer>${pairs("bank", [["account", "IBAN", "GB29 NWBK 6016 1331 9268 19"]])}</footer>`,
  },
  {
    id: "german", tab: "German", lang: "de", onFile: { supplier: "Muster Werkzeuge GmbH", account: "DE89 3704 0044 0532 0130 00" },
    tricks: tricks({ total: "2.359,47 €", account: "DE09 1234 5678 0001 2345 67", price: ["r1price", "15,40"] }),
    html: `
      <header><div>${t("supplier", "Muster Werkzeuge GmbH", "from")}${t("address", "Beispielweg 1, 12345 Musterstadt")}</div></header>
      ${t("title", "Rechnung", "title")}
      ${pairs("above", [["number", "Rechnungsnummer", "RE-2027-0031"], ["date", "Rechnungsdatum", "14.01.2027"], ["due", "Fällig am", "13.02.2027"]])}
      ${table([["qty", "Menge"], ["what", "Bezeichnung"], ["price", "Einzelpreis", "n"], ["amount", "Gesamt", "n"]], [["12", "Akkuschrauber 18 V", "89,90", "1.078,80"], ["30", "Bohrer-Set, 19-teilig", "14,50", "435,00"], ["8", "Werkzeugkoffer", "62,40", "499,20"]])}
      ${pairs("sums", [["net", "Nettobetrag", "2.013,00 €"], ["tax", "zzgl. 19 % MwSt.", "382,47 €"], ["total", "Rechnungsbetrag", "2.395,47 €", true]])}
      <footer>${pairs("bank", [["account", "IBAN", "DE89 3704 0044 0532 0130 00"]])}</footer>`,
  },
  {
    id: "indian", tab: "Indian", lang: "en-IN", onFile: { supplier: "Namuna Electricals Pvt Ltd", account: "000123456789" },
    tricks: tricks({ total: "₹1,61,053.00", account: "000987654321", price: ["r1price", "358.00"] }),
    html: `
      <header>${t("title", "Tax Invoice", "title")}<div>${t("supplier", "Namuna Electricals Pvt Ltd", "from")}${t("address", "Plot 1, Example Estate, Pune")}</div></header>
      ${pairs("meta", [["number", "Invoice No.", "NE/26-27/118"], ["date", "Date", "07-Jan-2027"], ["due", "Due", "22-Jan-2027"]])}
      ${table([["what", "Particulars"], ["qty", "Qty", "n"], ["price", "Rate", "n"], ["amount", "Amount", "n"]], [["Copper cable, 90 m coil", "25", "2,450.00", "61,250.00"], ["Switch board, 6 way", "80", "385.00", "30,800.00"], ["Junction box", "150", "42.00", "6,300.00"]])}
      ${pairs("sums", [["net", "Taxable value", "₹98,350.00"], ["tax", "CGST 9%", "₹8,851.50"], ["tax2", "SGST 9%", "₹8,851.50"], ["total", "Grand total", "₹1,16,053.00", true]])}
      <footer>${pairs("bank", [["account", "Account no.", "000123456789"], ["branch", "IFSC", "DEMO0000123"]])}</footer>`,
  },
];

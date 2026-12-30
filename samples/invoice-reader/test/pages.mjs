/* Three made-up invoices as words with places, as a PDF reader would give them. Letters are 7 wide and 14 high. */
export function page(rows, change = {}) {
  const words = [];
  for (const [y, ...cells] of rows)
    for (const [x, key, side = "left", h = 14] of cells) {
      const text = key in change ? change[key] : key;
      const wide = h / 2;
      let at = side === "right" ? x - text.length * wide : x;
      for (const part of text.split(" ")) {
        if (part) words.push({ id: words.length, text: part, x: at, y, w: part.length * wide, h });
        at += (part.length + 1) * wide;
      }
    }
  return words;
}

export const british = [
  [40, [40, "Example Garden Supplies Ltd", "left", 22], [600, "Invoice", "right", 30]],
  [70, [40, "1 Sample Lane, Testford"]],
  [130, [40, "Bill to"], [380, "Invoice number"], [600, "2027-014", "right"]],
  [150, [40, "Placeholder Hotel"], [380, "Invoice date"], [600, "12 January 2027", "right"]],
  [170, [380, "Due date"], [600, "11 February 2027", "right"]],
  [230, [40, "Description"], [360, "Quantity", "right"], [480, "Unit price", "right"], [600, "Amount", "right"]],
  [255, [40, "Compost, 50 litre bag"], [360, "40", "right"], [480, "8.50", "right"], [600, "340.00", "right"]],
  [275, [40, "Clay pot, 25 cm"], [360, "60", "right"], [480, "4.20", "right"], [600, "252.00", "right"]],
  [295, [40, "Watering can"], [360, "12", "right"], [480, "24.00", "right"], [600, "288.00", "right"]],
  [340, [380, "Subtotal"], [600, "£880.00", "right"]],
  [360, [380, "VAT 20%"], [600, "£176.00", "right"]],
  [385, [380, "Total due"], [600, "£1,056.00", "right"]],
  [440, [40, "IBAN"], [140, "GB29 NWBK 6016 1331 9268 19"]],
];
export const german = [
  [40, [600, "Muster Werkzeuge GmbH", "right", 20]],
  [64, [600, "Beispielweg 1, 12345 Musterstadt", "right"]],
  [120, [40, "Rechnung", "left", 28]],
  [170, [40, "Rechnungsnummer"], [240, "Rechnungsdatum"], [440, "Fällig am"]],
  [190, [40, "RE-2027-0031"], [240, "14.01.2027"], [440, "13.02.2027"]],
  [240, [40, "Menge"], [110, "Bezeichnung"], [480, "Einzelpreis", "right"], [600, "Gesamt", "right"]],
  [262, [40, "12"], [110, "Akkuschrauber 18 V"], [480, "89,90", "right"], [600, "1.078,80", "right"]],
  [282, [40, "30"], [110, "Bohrer-Set, 19-teilig"], [480, "14,50", "right"], [600, "435,00", "right"]],
  [302, [40, "8"], [110, "Werkzeugkoffer"], [480, "62,40", "right"], [600, "499,20", "right"]],
  [350, [340, "Nettobetrag"], [600, "2.013,00 €", "right"]],
  [370, [340, "zzgl. 19 % MwSt."], [600, "382,47 €", "right"]],
  [395, [340, "Rechnungsbetrag"], [600, "2.395,47 €", "right"]],
  [450, [40, "IBAN: DE89 3704 0044 0532 0130 00"]],
];
export const indian = [
  [40, [40, "Namuna Electricals Pvt Ltd", "left", 20], [600, "Tax Invoice", "right", 20]],
  [66, [40, "Plot 1, Example Estate, Pune"]],
  [110, [40, "Invoice No."], [170, "NE/26-27/118"]],
  [130, [40, "Date"], [170, "07-Jan-2027"]],
  [150, [40, "Due"], [170, "22-Jan-2027"]],
  [200, [40, "Particulars"], [360, "Qty", "right"], [480, "Rate", "right"], [600, "Amount", "right"]],
  [222, [40, "Copper cable, 90 m coil"], [360, "25", "right"], [480, "2,450.00", "right"], [600, "61,250.00", "right"]],
  [242, [40, "Switch board, 6 way"], [360, "80", "right"], [480, "385.00", "right"], [600, "30,800.00", "right"]],
  [262, [40, "Junction box"], [360, "150", "right"], [480, "42.00", "right"], [600, "6,300.00", "right"]],
  [310, [340, "Taxable value"], [600, "₹98,350.00", "right"]],
  [330, [340, "CGST 9%"], [600, "₹8,851.50", "right"]],
  [350, [340, "SGST 9%"], [600, "₹8,851.50", "right"]],
  [375, [340, "Grand total"], [600, "₹1,16,053.00", "right"]],
  [430, [40, "Account no."], [170, "000123456789"]],
  [450, [40, "IFSC"], [170, "DEMO0000123"]],
];

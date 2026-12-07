/* Facturoso web: everything that has to be filled in before publishing, in one place for the four pages.
   Empty values are fine: each page adapts (download "coming soon", donations "coming soon", form switched off).
   The English pages (en/) use the same values; a key ending in "En" (and "noteEn" in a donation way) replaces its
   Spanish twin there, for the texts and the links that change with the language. */
window.FACTUROSO = {
  // The download is free. Before it starts, descargar.html asks whether the visitor wants to donate; 0 = free.
  // One file per system. The page offers the visitor's own system first and lets them switch to the other one;
  // a system with an empty link is not offered. Both empty: the download page says "coming soon".
  downloadUrl: "https://github.com/Cokedrilo/Facturoso/releases/download/v1.4.0/Facturoso-1.4.0-portable.zip",  // Windows: the direct link to the portable .zip
  downloadNote: "Versión 1.4.0 · 44 MB",  // a line under the button for Windows, e.g. "Versión 1.4.0 · 44 MB" (empty: no line)
  downloadUrlMac: "https://github.com/Cokedrilo/Facturoso/releases/download/v1.4.0/Facturoso-1.4.0-mac.dmg",  // macOS: the direct link to the .dmg (Apple silicon)
  downloadNoteMac: "Versión 1.4.0 · 47 MB",  // the same line for the Mac, e.g. "Versión 1.4.0 · 47 MB"
  downloadNoteEn: "Version 1.4.0 · 44 MB",   // those two lines on the English pages
  downloadNoteMacEn: "Version 1.4.0 · 47 MB",
  amounts: [0, 3, 5, 10],  // the amounts offered before downloading; the visitor can also type another one
  currency: "€",

  // Donations: one way per entry, in this order. They are used by the question before the download and by the
  // donations page. Empty list: the download is offered without the question and the donations page says "soon".
  // "url" is the platform's page. If the platform also takes the amount in the link, add "amountUrl" with {amount}
  // where it goes: the question before the download uses it with the chosen amount. Without it, the visitor types
  // the amount on the platform's own page.
  // "embedUrl": the platform's panel to show inside the page (an iframe), so the visitor never leaves the site. It
  // is loaded only when the visitor chooses to donate. "embedHeight" is its height in pixels (Ko-fi: 712).
  donate: [
    { name: "Ko-fi", url: "https://ko-fi.com/jorgesarria",
      embedUrl: "https://ko-fi.com/jorgesarria/?hidefeed=true&widget=true&embed=true&preview=true",
      embedHeight: 712, note: "Con tarjeta o PayPal, sin registrarte", noteEn: "By card or PayPal, no sign-up needed" }
    // { name: "PayPal", url: "https://paypal.me/...", amountUrl: "https://paypal.me/.../{amount}EUR", note: "" }
  ],

  // Suggestions: where the form's messages go. Fill in ONE of the two; with both empty the form is switched off.
  suggestionsEmail: "",  // an address: the form opens the visitor's mail program with the message already written
  suggestionsUrl: "https://formspree.io/f/mvkrgzdp",  // or the address of a form service (Formspree, Getform...): the form is sent there

  manualUrl: "",         // link to the manual in PDF (empty: the link to it is hidden)
  softwareUrl: "https://jorgesarria.xyz/software",  // the Software section of the personal site ("" hides the links back to it)
  softwareUrlEn: "https://jorgesarria.xyz/en/software",  // the same section in the English site
  contactUrl: ""         // mailto: or a contact page (empty: the contact line is hidden)
};

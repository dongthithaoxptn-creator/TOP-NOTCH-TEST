/* ===== Teacher settings =====
   sheetUrl: paste your Google Apps Script "Web app" URL here (it ends in /exec).
   classes:  your class names, e.g. ["TNF 1", "TN1 2"]. Students then pick their class from a list.
             Leave it empty ([]) and students type their class instead.
   otherSites: links shown at the bottom of the home page. */
window.TN_CONFIG = {
  sheetUrl: "https://script.google.com/macros/s/AKfycbzYhwM5LLZeM19U2oxEl-cWniR1LOyM1NBAH66oRkytTgMGa8YEGHlQ8nlD3D-fnHnEcA/exec",
  maxPlays: 1,   // how many times a student may play each listening recording (each recording already repeats every conversation)
  classes: [],
  otherSites: []     /* e.g. [["A2 Key practice site", "https://..."]] */
};

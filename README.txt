=======================================
  MaterialBase – Material Search System
=======================================

HOW TO RUN
----------
1. Extract this ZIP to any folder on your computer.
2. Open the folder and double-click "index.html"
   — OR —
   Serve it with any local web server (recommended for best performance):

   Using Python (built-in):
     python3 -m http.server 8080
   Then open: http://localhost:8080

   Using VS Code:
     Install "Live Server" extension, right-click index.html → "Open with Live Server"

WHY A SERVER?
-------------
The app fetches data/materials.json via a Fetch request.
Most modern browsers block this when opening index.html directly from the file system
(CORS / file:// restriction). A local server avoids this.

Python 3 comes pre-installed on macOS and Linux.
On Windows, download from https://python.org

FEATURES
--------
✓ Search 23,182+ materials instantly
✓ Search by Material Number, Description, or EAN/UPC Barcode
✓ Filter by field (All / Material # / Description / Barcode)
✓ Highlighted search matches in results
✓ Click any card to view full material details
✓ Copy details to clipboard
✓ Fully mobile-responsive
✓ Works offline (once loaded)

FILES
-----
index.html          – Main page
css/style.css       – Stylesheet
js/app.js           – Application logic
data/materials.json – Material database (23,182 records)
README.txt          – This file

=======================================

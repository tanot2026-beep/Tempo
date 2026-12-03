# AMR Plate Report - offline desktop app

Portable Windows app (one .exe, no install, no internet needed) that wraps
`electron/PlateReport.html` (PM / CM work-order report maker).

Build: Actions tab > "Build Windows app (.exe)" > Run workflow (also runs on
every push to main that changes electron/). Download `AMR-Plate-Report.exe`
from Artifacts. Thai instructions: HOW-TO-BUILD-TH.txt

PDF buttons open a Save dialog. The "PDF per CM (ZIP)" button still produces a
ZIP with make-pdf.bat, which needs Edge or Chrome installed.

#!/bin/sh
# BD2 баримтуудыг (XeLaTeX) compile хийнэ. Шаардлага: texlive-xetex, DejaVu фонт.
cd "$(dirname "$0")" || exit 1
for f in poster final_report manual; do
  xelatex -interaction=nonstopmode $f.tex >/dev/null && xelatex -interaction=nonstopmode $f.tex >/dev/null && echo "built $f.pdf"
done
cp poster.pdf ../V-1-8_Poster.pdf; cp final_report.pdf ../V-1-8_Final_Report.pdf; cp manual.pdf ../V-1-8_Manual_Final.pdf

#!/bin/bash
# Photograph and measure pages, two browsers at a time at most, so the Mac stays usable.
#   shot.sh jobs.json outdir      (job format: see shoot.py in ~/grad-advisor-agent/work/portfolio/tools)
L=/tmp/portfolio-shot-lock; while :; do for i in 1 2; do if mkdir "$L$i" 2>/dev/null; then S="$L$i"; break 2; fi; [ -n "$(find "$L$i" -maxdepth 0 -mmin +4 2>/dev/null)" ] && rmdir "$L$i" 2>/dev/null; done; sleep 2; done
trap 'rmdir "$S"' EXIT
/opt/anaconda3/bin/python3 -B ~/grad-advisor-agent/work/portfolio/tools/shoot.py "$1" $((9400 + RANDOM % 400)) "${2:-.}"

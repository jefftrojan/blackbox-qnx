#!/bin/sh
# Run on a QNX 8.0 target. Elapsed labels are sample numbers, not precise times.
set -e
i=1
while [ "$i" -le "${1:-5}" ]; do
    echo "@@ sample $i"
    pidin -F "%a %b %28n %p %J %B"
    i=$((i+1))
    sleep 1
done

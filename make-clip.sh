#!/bin/zsh
# Cut a short, looping-friendly MP3 clip from a full song into assets/audio/.
#
#   ./make-clip.sh <source file> <name> <start> <end>
#   ./make-clip.sh ~/Downloads/palagi.m4a palagi 1:02 2:32
#
# The source can be MP3, M4A, WAV, anything ffmpeg reads.
# Times can be seconds (62) or m:ss (1:02). Levels every clip to the same loudness
# and adds a soft fade in/out so the clip loops smoothly. Needs ffmpeg (brew install ffmpeg). Your source file is not changed.
set -e
[[ $# -eq 4 ]] || { sed -n '2,9p' "$0"; exit 1; }
src=$1; name=$2
secs() { [[ $1 == *:* ]] && echo $(( ${1%%:*} * 60 + 10#${1##*:} )) || echo $1; }
s=$(secs $3); e=$(secs $4); d=$(( e - s ))
(( d > 5 )) || { echo "End must be at least 5 s after start"; exit 1; }
out="$(dirname "$0")/assets/audio/$name.mp3"
tmp=$(mktemp -t clip).mp3
ffmpeg -nostdin -loglevel error -y -ss $s -t $d -i "$src" -vn \
  -af "loudnorm=I=-14:TP=-1.5:LRA=11,afade=t=in:st=0:d=0.8,afade=t=out:st=$(( d - 3 )):d=2.5" \
  -c:a libmp3lame -b:a 128k -ar 44100 "$tmp"
mv "$tmp" "$out"
echo "Saved $out  (${d}s, $(du -h "$out" | cut -f1))"

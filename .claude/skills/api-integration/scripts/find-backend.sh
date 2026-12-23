#!/usr/bin/env bash
# In ra đường dẫn tuyệt đối của repo backend (taytrongbantay-backend) trên máy này.
# Không tìm thấy: exit 1, in lý do ra stderr.
#
#   BE=$(bash .claude/skills/api-integration/scripts/find-backend.sh) || echo "không có BE"
#
# Thứ tự tìm:
#   1. Biến môi trường TTBT_BACKEND_DIR (đặt khi repo nằm chỗ lạ)
#   2. <repo frontend>/../../Laravel/taytrongbantay-backend   (bố cục máy gốc: Workspace/{Laravel,NextJS}/...)
#   3. <repo frontend>/../taytrongbantay-backend              (hai repo nằm cạnh nhau)
#   4. Tìm thư mục tên taytrongbantay-backend trong $HOME (sâu tối đa 6 cấp, bỏ qua node_modules, vendor, .cache...)
# Thư mục hợp lệ: có file artisan và git remote trỏ tới repo taytrongbantay-backend
# (composer.json của backend vẫn mang tên mặc định laravel/laravel nên không dùng để nhận diện).

set -u
NAME="taytrongbantay-backend"

is_backend() {
    local dir="$1"
    [ -f "$dir/artisan" ] || return 1
    git -C "$dir" remote -v 2>/dev/null | grep -q "/$NAME\(\.git\)\?[[:space:]]"
}

found() {
    (cd "$1" && pwd -P)
    exit 0
}

if [ -n "${TTBT_BACKEND_DIR:-}" ]; then
    if is_backend "$TTBT_BACKEND_DIR"; then found "$TTBT_BACKEND_DIR"; fi
    echo "TTBT_BACKEND_DIR=$TTBT_BACKEND_DIR không phải repo $NAME, tìm tiếp..." >&2
fi

ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel 2>/dev/null || pwd)
for candidate in "$ROOT/../../Laravel/$NAME" "$ROOT/../$NAME"; do
    if is_backend "$candidate"; then found "$candidate"; fi
done

while IFS= read -r dir; do
    if is_backend "$dir"; then found "$dir"; fi
done < <(find "$HOME" -maxdepth 6 \
    \( -name node_modules -o -name vendor -o -name .cache -o -name .git -o -name Library -o -name .Trash -o -name snap \) -prune \
    -o -type d -name "$NAME" -print 2>/dev/null)

echo "Không tìm thấy repo $NAME trên máy này (đặt TTBT_BACKEND_DIR=<đường dẫn> nếu repo nằm ngoài \$HOME)." >&2
exit 1

---
name: plan-issues
description: Tách một mô tả nghiệp vụ (đoạn văn, ghi chú họp, file, mockup, hoặc một mục BRD) thành cây GitHub issue Epic → User Story → Task (+ Decision cho câu hỏi còn mở) của TayTrongBanTay, cho người dùng duyệt plan, rồi tạo hàng loạt ở đúng repo (task FE ở frontend, còn lại ở backend), gắn vào Project "TayTrongBanTay Platform", nối sub-issue, và chuyển phần cập nhật BRD sang repo backend (skill update-brd). Dùng khi được yêu cầu "lên danh sách issue/task cho tính năng ...", "break down yêu cầu này", "tạo epic/story/task từ mô tả", "planning sprint từ BRD", "tách task FE cho màn ...".
argument-hint: <mô tả nghiệp vụ | đường dẫn file> [ghi chú: milestone, ưu tiên, chỉ FE...]
---

# Mô tả nghiệp vụ → Epic → Story → Task

Tham số nhận được: `$ARGUMENTS`
- Văn bản mô tả, hoặc đường dẫn file (`.md`, `.txt`, `.docx` → đọc bằng `brd_docx.py to-md`). Ghi chú của người dùng ưu tiên hơn playbook này.
- Quy ước mã, label, repo, milestone, field, mẫu body: [../create-issue/reference/conventions.md](../create-issue/reference/conventions.md). Đọc trước.
- Script: `S=.claude/skills/create-issue/scripts/gh_issues.py`.
- Repo backend trên máy (**chỉ đọc**, không sửa, không chạy `composer`/`artisan`):
  `BE=$(bash .claude/skills/api-integration/scripts/find-backend.sh)`, `B="$BE/.claude/skills/update-brd/scripts/brd_docx.py"`.
  Không tìm thấy backend → báo người dùng một dòng, vẫn lập plan nhưng task `[BE]`/`[ADMIN]` chỉ ở mức nghiệp vụ, và bỏ bước đọc BRD.

## 1. Thu thập bối cảnh (không đoán)
```bash
python3 $S scan                                                   # mã đã dùng ở cả 2 repo
gh issue list -R fujimiya-shion/taytrongbantay-backend --state open --label "type: epic"
gh issue list -R fujimiya-shion/taytrongbantay-backend --state all --label "type: story" --limit 300
gh issue list -R fujimiya-shion/taytrongbantay-frontend --state all --label "type: story"
gh api repos/fujimiya-shion/taytrongbantay-backend/milestones --jq '.[] | "\(.title) \(.due_on)"'
git -C "$BE" branch --show-current                                # ghi rõ đang đọc BE ở branch nào, không tự pull/switch
python3 $B to-md "$BE/docs/BRD_TayTrongBanTay_Phase1.docx" <tmp>/brd.md   # BRD hiện tại (cần pandoc)
ls "$BE/app/Module"                                               # module backend đang có
ls src/sites/*/{features,repositories}                            # màn hình / repository FE đang có (repo này)
grep -rn '"mock"' src/sites/*/ioc/data-sources.ts                 # repository FE còn chạy mock
```
- Đọc `src/sites/<domain>/features/`, `repositories/`, route `src/app/<domain>/` để task `[FE]` gọi đúng site, màn hình, repository
  sẵn có, và biết phần nào đã làm (vd đã có mock → task FE chỉ còn "nối API thật").
- Đọc route / DTO backend (`$BE/app/Module/*/Inbound/Rest/V1/{Route,Dto}`) để biết endpoint nào đã có → task FE gọi thẳng API hay phải mock trước.
- Tính năng đã có Epic/Story phủ → thêm Story/Task vào Epic có sẵn (parent `#n`), không tạo Epic trùng. Story có sẵn mà chỉ thiếu task → chỉ thêm Task.
- Đối chiếu với BRD: mâu thuẫn với quyết định đã chốt (BRD 7.1) thì nêu ra, không tự chọn.

## 2. Phân tích mô tả
Lập bảng nháp (chỉ trong đầu / file tạm):
1. **Vai trò** tham gia (Guest, Youth member, ACHD, Admin, super_admin...).
2. **Khả năng** người dùng cần → mỗi khả năng có giá trị riêng, kiểm thử độc lập = 1 Story (INVEST). Story quá lớn (> 1 sprint, > ~5 AC) thì tách.
3. **Luật nghiệp vụ** → Business rules đánh số trong Story; mỗi luật có ít nhất 1 AC Given/When/Then.
4. **Câu hỏi chưa rõ**:
   - Làm đổi cấu trúc cây (có Story này không, thuộc module nào, ai làm) → hỏi người dùng ngay (AskUserQuestion, tối đa 4 câu/lần).
   - Chỉ đổi chi tiết hành vi, PO phải quyết → tạo issue **Decision** `[DEC-NN]` + label `needs decision` trên Story/Task bị ảnh hưởng.
5. **Task** cho mỗi Story theo tầng: `[BE]` (use case / API / migration theo AGENTS.md của backend), `[ADMIN]` (màn Filament `/admin` hoặc `/mentor`),
   `[FE]` (repo này), `[DEVOPS]`, `[QA]`, `[DOCS]` khi thật sự cần. Task ≤ 3 ngày (Size ≤ L), một PR.
   - Task `[FE]` ghi rõ site (`quiz.taytrongbantay.com`…), route group (`(main)` / `(play)`), màn hình; To do theo luồng AGENTS.md:
     entity → repository (+ test) → IoC → store → component → page → i18n. Màn lớn thì tách (vd "UI + mock" và "nối API thật").
   - Endpoint backend chưa có → task FE dùng mock (AGENTS.md §5) và `## Related` trỏ tới task `[BE]` tương ứng (`{{S1T1}}`).
6. **Ưu tiên / milestone / size**: theo ghi chú người dùng; không có thì P0 nếu MVP bắt buộc, milestone theo lộ trình BRD 7.3, size ước lượng.
7. **Phụ thuộc**: Story/Task phụ thuộc nhau → ghi trong `## Dependencies` / `## Related` bằng `{{KEY}}`.

## 3. Viết plan (thư mục tạm, vd scratchpad của session: `<tmp>/plan-<slug>/`)
```
plan.json           thứ tự: Decision → Epic → Story → Task (cha trước con)
bodies/<key>.md     body từng issue, tiếng Anh, đúng mẫu
overview.md         bảng tóm tắt cho người dùng duyệt
```
- Key gợi ý: `D1`, `E1`, `S1`, `S1T1`... Tham chiếu trong body bằng `{{S1}}`, kể cả dòng đầu (`Story {{S1}}`, `Epic {{E1}}` hoặc `Epic #3` nếu cha có sẵn).
- `repo` mặc định của script là backend → issue FE **phải** ghi `"repo": "fujimiya-shion/taytrongbantay-frontend"`.
  `{{KEY}}` khác repo được script tự đổi thành `owner/repo#n`. Cha có sẵn ở repo khác: `"parent": "fujimiya-shion/taytrongbantay-backend#40"`.
- `parent`: Story → Epic, Task → Story, Decision → `fujimiya-shion/taytrongbantay-backend#1` (EPIC-00).
- `fields.Size` cho Story và Task; `fields."Start date"` cho Epic mới. Status mặc định `Backlog`.
- Mã liên tục, không nhảy số: US-NN.(max+1), TASK-NN.MM.(max+1).

`overview.md`:
```markdown
| Key | Mã | Repo | Title | Priority | Size | Milestone | Parent |
|---|---|---|---|---|---|---|---|
| E1 | EPIC-11 | BE | Reporting – ... | P1 | – | Sprint 3 | – |
| S1 | US-11.01 | BE | ... | P1 | M | Sprint 3 | E1 |
| S1T1 | TASK-11.01.1 [BE] | BE | ... | P1 | S | Sprint 3 | S1 |
| S1T2 | TASK-11.01.2 [FE] | FE | ... | P1 | M | Sprint 3 | S1 |
```
Kèm: số issue theo loại và theo repo, danh sách Decision mới và Story bị `needs decision`, giả định đã đặt ra.

## 4. Duyệt rồi tạo
1. `python3 $S apply <dir>/plan.json --dry-run` phải sạch lỗi (label, milestone, field, ID trùng, parent).
2. Gửi người dùng `overview.md` + giả định + câu hỏi còn lại. Tạo hàng loạt issue là việc ra ngoài, khó thu hồi:
   **chỉ tạo khi người dùng đồng ý plan**. Sửa plan theo góp ý, dry-run lại.
3. `python3 $S apply <dir>/plan.json` → tạo, gắn Project 3, set field, nối sub-issue, thay `{{KEY}}`.
   Lỗi giữa chừng: sửa nguyên nhân, chạy lại cùng lệnh (script đọc `plan.result.json`, làm nốt phần còn thiếu, không tạo trùng).
4. Kiểm tra nhanh: `gh api repos/<repo>/issues/<epic>/sub_issues --jq '.[].title'`, mở Project xem field.

## 5. Cập nhật BRD (ở repo backend)
BRD (`docs/BRD_TayTrongBanTay_Phase1.docx`) nằm trong repo backend; repo này không sửa nó.
Plan có nghiệp vụ mới / Decision mới → sau khi tạo xong:
1. Chép thư mục plan ra chỗ bền (scratchpad có thể bị dọn), vd `cp -r <tmp>/plan-<slug> "$BE/../plan-<slug>"` hoặc chỗ người dùng chọn.
2. Đề nghị người dùng mở session ở repo backend và chạy `/update-brd <đường dẫn plan.result.json>` (kèm mô tả nghiệp vụ gốc).
   Có thể dùng gợi ý session (suggestSession) với đủ ngữ cảnh: đường dẫn plan, Epic/Story/Decision vừa tạo.
3. Người dùng không muốn cập nhật BRD lần này → nói rõ BRD đang lệch với issue.
Plan chỉ có task FE thuần kỹ thuật → không cần cập nhật BRD.

## 6. Báo cáo
- Cây issue có link (Epic → Story → Task), ghi repo của từng issue, Decision mới, issue có `needs decision`.
- Giả định đã đặt (priority, milestone, size) để người dùng chỉnh trên Project.
- Trạng thái BRD: đã chuyển sang backend (đường dẫn plan) / không cần / người dùng bỏ qua.
- Muốn làm luôn một task FE → skill `implement-ticket`.

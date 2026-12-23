---
name: create-issue
description: Tạo MỘT GitHub issue (Epic, User Story, Task, Decision, bug) cho TayTrongBanTay từ mô tả của người dùng — đúng mã [US-..]/[TASK-..], label, milestone, mẫu body, đúng repo (task FE ở frontend, còn lại ở backend) — rồi gắn vào GitHub Project "TayTrongBanTay Platform" (Status, Priority, Module, Size, Category, ngày) và nối làm sub-issue của issue cha. Dùng khi được yêu cầu "tạo issue", "tạo task FE cho ...", "thêm story vào epic #3", "log bug ...". Muốn tách cả một mô tả nghiệp vụ thành Epic → Story → Task thì dùng plan-issues.
argument-hint: <mô tả issue> [parent #n] [repo/area/priority/size/milestone nếu đã biết]
---

# Tạo một GitHub issue và gắn vào Project

Tham số nhận được: `$ARGUMENTS`

Quy ước (mã, label, repo, milestone, field, mẫu body): [reference/conventions.md](reference/conventions.md). Đọc trước khi viết.
Script: `S=.claude/skills/create-issue/scripts/gh_issues.py` (gọi `gh`; cần scope `project`: `gh auth refresh -s project`).
Repo backend trên máy (chỉ đọc): `BE=$(bash .claude/skills/api-integration/scripts/find-backend.sh)`.

Đang ở repo frontend, nhưng Epic / Story / Decision và task BE / ADMIN / DEVOPS / QA / DOCS vẫn tạo ở **repo backend**
(khai báo `repo` trong plan). Chỉ task `[FE]` và Story chỉ có phần FE nằm ở repo này.

## 1. Xác định loại issue và vị trí
1. Loại: Epic / Story / Task / Decision / bug. Không rõ thì suy từ mô tả (kết quả cho người dùng → Story; việc kỹ thuật → Task; câu hỏi chờ PO → Decision).
2. Issue cha:
   - Task cần Story cha, Story cần Epic cha, Decision thuộc Epic #1 (backend). Người dùng nêu số thì dùng số đó — số trần `#n`
     hiểu theo repo của issue đang tạo; Story ở backend thì task FE ghi cha dạng `fujimiya-shion/taytrongbantay-backend#n`.
   - Không nêu: tìm ứng viên ở cả 2 repo:
     ```bash
     gh issue list -R fujimiya-shion/taytrongbantay-backend --state all --label "type: story" --search "<từ khoá>"
     gh issue list -R fujimiya-shion/taytrongbantay-frontend --state all --label "type: story" --search "<từ khoá>"
     ```
     đọc `gh issue view <n> -R <repo>`. Có một ứng viên rõ ràng thì dùng và nói ra; nhiều ứng viên hoặc không có thì hỏi.
3. Repo theo AREA (bảng trong conventions.md): FE → frontend, còn lại → backend.
4. Mã: `python3 $S scan` (quét cả 2 repo), lấy số lớn nhất trong nhóm của cha + 1
   (vd Story US-02.09 đã có TASK-02.09.1 → TASK-02.09.2).

## 2. Viết nội dung
- Tiếng Anh, đúng mẫu body của loại đó. Dòng đầu body ghi Story/Epic cha, milestone, priority, size.
- Lấy milestone, priority, module từ issue cha nếu người dùng không nói. Size: ước lượng (XS < 2h, S ≤ ½ ngày, M ≤ 1 ngày, L ≤ 3 ngày, XL thì tách).
- Story: AC Given/When/Then, business rule đánh số. Task: To do dạng checklist cụ thể, Done when.
- Task `[FE]` / bug FE: đọc code repo này để gọi đúng tên site, màn hình, repository, store
  (`src/sites/<domain>/{features,repositories,stores}`, route `src/app/<domain>/`), và biết phần nào đã có
  (vd đã có `mock-x.repository.ts` → task chỉ còn "đổi `ioc/data-sources.ts` sang `api`, xóa mock"). To do theo luồng của AGENTS.md:
  entity → repository (+ test) → IoC → store → component → page → i18n (mọi locale).
- Task cần API: đối chiếu backend (`$BE/app/Module/*/Inbound/Rest/V1/{Route,Dto}`) để ghi đúng endpoint / field;
  endpoint chưa có thì ghi rõ "mock trước theo AGENTS.md §5" và nêu task BE liên quan trong `## Related`.
- Không bịa tên bảng/cột/endpoint: task BE thì xem `$BE/app/Module/...` hoặc giữ ở mức nghiệp vụ. Không có repo BE thì giữ ở mức nghiệp vụ và nói rõ.
- Tra BRD khi cần ngữ cảnh (cần `pandoc`):
  `python3 "$BE/.claude/skills/update-brd/scripts/brd_docx.py" to-md "$BE/docs/BRD_TayTrongBanTay_Phase1.docx" <tmp>/brd.md`.

## 3. Xác nhận rồi tạo
1. Ghi plan 1 phần tử vào thư mục tạm (scratchpad của session), body để trong file `.md` cạnh plan:
   ```json
   {"issues": [{"key": "T1", "repo": "fujimiya-shion/taytrongbantay-frontend",
     "title": "[TASK-02.09.2][FE] ...", "body_file": "t1.md",
     "labels": ["type: task", "area: frontend", "module: identity", "priority: P0"],
     "milestone": "Sprint 1 · Identity, Catalog, QuestionBank", "assignees": [],
     "parent": "fujimiya-shion/taytrongbantay-backend#40", "fields": {"Size": "M"}}]}
   ```
   (Mặc định của script là repo backend → luôn ghi `repo` cho issue FE.)
2. `python3 $S apply <plan.json> --dry-run` phải sạch lỗi.
3. Cho người dùng xem: title, repo, parent, labels, milestone, field, và body. Tạo issue là việc ra ngoài (người khác thấy ngay),
   nên **hỏi xác nhận trước khi tạo**, trừ khi người dùng đã nói rõ "tạo luôn".
4. `python3 $S apply <plan.json>` → tạo issue, thêm vào Project 3, set field, nối sub-issue.

## 4. Sau khi tạo
- Báo: link issue, Project field đã set, cha.
- Issue phụ thuộc một Decision chưa chốt → có label `needs decision` và ghi `#DEC` trong Dependencies.
- Nội dung làm thay đổi nghiệp vụ trong BRD (yêu cầu mới, đổi luật, quyết định mới) → BRD nằm ở repo backend: đề nghị người dùng
  chạy skill `update-brd` **trong repo backend**. Task kỹ thuật thuần thì không cần.
- Lỗi giữa chừng: sửa nguyên nhân rồi chạy lại `apply` với cùng file plan. Script đọc `<plan>.result.json`, không tạo lại issue đã có,
  và làm nốt bước còn thiếu (gắn Project, set field, nối sub-issue).
- Muốn bắt tay làm luôn task FE vừa tạo → skill `implement-ticket`.

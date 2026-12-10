# Deploy (Docker Swarm + Ansible + Nginx)

Một lệnh duy nhất, không downtime:

```bash
./deploy.sh <env>                    # deploy version của commit hiện tại (build + push nếu GHCR chưa có)
./deploy.sh <env> 0.1.0-abcd123      # deploy một tag cụ thể
./deploy.sh rollback <env> 0.1.0     # deploy lại một image ĐÃ có trên GHCR (không build, không provision lại server)
./deploy.sh env init|edit|check <env>
./deploy.sh version                  # tag image của HEAD

DEPLOY_SERVICES=web ./deploy.sh <env>             # chỉ rollout nhóm site `web`, các nhóm khác giữ nguyên version
DEPLOY_SERVICES=web ./deploy.sh rollback <env> 0.1.0
```

`<env>` là thư mục trong `deploy/ansible/inventories/` (`staging`, `production`).

## Mô hình

```
                      HTTPS (Let's Encrypt, 1 chứng chỉ / nhóm site)
 client ──► Nginx (nhóm host `lb`) ─┬─ taytrongbantay.com, www ──► upstream web  ─┬─► node-1 :3000  service <stack>_web_node-1
                                    │                                             └─► node-2 :3000  service <stack>_web_node-2
                                    └─ quiz.…, teacher.… ─────────► upstream learn ─┬─► node-1 :3010  service <stack>_learn_node-1
                                                                                     └─► node-2 :3010  service <stack>_learn_node-2
                                         Docker Swarm (số manager lẻ), stack `taytrongbantay-frontend`
```

### Nhiều site, một image

Một repo / một image phục vụ nhiều site theo header `Host` (site key = domain production: `taytrongbantay.com`, `quiz.taytrongbantay.com`; sau này `teacher.taytrongbantay.com`).
Trong `group_vars/all/vars.yml`, `app_services` là danh sách **nhóm site**:

```yaml
app_services:
  web:                      # tên nhóm: chữ thường + số (tối đa 16 ký tự), là hậu tố tên service
    sites: taytrongbantay.com   # giá trị env SITES của container (site key cách nhau bởi dấu phẩy, hoặc `all`)
    domains: [taytrongbantay.com, www.taytrongbantay.com]   # server_name Nginx + 1 chứng chỉ Let's Encrypt
    port: 3000              # port của instance trên mỗi host
  learn:
    sites: quiz.taytrongbantay.com,teacher.taytrongbantay.com
    domains: [quiz.taytrongbantay.com, teacher.taytrongbantay.com]
    port: 3010
    # tuỳ chọn:
    # ports: [3011, 3012]   # nhiều instance trên mỗi host (thay cho `port`, dùng khi chỉ có 1 server)
    # hosts: [production-node-1, production-node-2]   # chỉ chạy trên các host này (mặc định: mọi host Swarm)
    # memory_limit: 768m    # mặc định: app_memory_limit
    # cert_name: learn      # tên chứng chỉ trong /etc/letsencrypt/live/ (mặc định: domain đầu tiên)
```

- Mỗi **instance** = (nhóm, host, port) là **một service Swarm riêng** (1 replica, gắn vào host bằng label `ttbt.node`), tên `taytrongbantay-frontend_<nhóm>_<host>` (thêm `-<port>` khi nhóm có nhiều `ports`). Tất cả dùng chung image và file env; chỉ khác `SITES`, `HOSTNAME`, `PORT`.
- Mỗi nhóm có **upstream Nginx riêng**, server Nginx riêng (`server_name` = `domains`) và **chứng chỉ riêng** chứa mọi domain của nhóm. Thêm / bớt domain thì lần deploy sau tự xin lại chứng chỉ (certbot `--cert-name … --expand`), HTTPS của các nhóm khác không bị ảnh hưởng.
- Mỗi nhóm cần **≥ 2 instance** (2 host, hoặc 2 `ports` trên 1 host) để deploy không downtime. Port không được trùng giữa các nhóm trên cùng host; một domain chỉ thuộc một nhóm (preflight kiểm tra).
- Các nhóm scale / rollout độc lập: thêm host hoặc port cho một nhóm, hoặc `DEPLOY_SERVICES=<nhóm>[,<nhóm>…]` để chỉ rollout nhóm đó (các nhóm khác giữ spec đã deploy, không restart).
- Mọi domain của một nhóm phải nằm trong `SITE_HOSTS_<SITE>` (file env) của các site trong `sites` của nhóm (với `sites: all`: trong bất kỳ `SITE_HOSTS_*` nào), nếu không app không biết phục vụ site nào cho domain đó. Preflight dừng deploy khi thiếu (bỏ qua được bằng `app_skip_site_hosts_check: true`).

### Mạng, Nginx

- Container dùng **mạng của host** (`network: host`):
  - app (Next.js standalone) nghe ở `HOSTNAME:PORT` do deploy tự đặt: `127.0.0.1` khi LB nằm cùng server (port app không lộ ra internet), nếu không thì `app_private_ip` / `ansible_host` (ghi đè bằng `app_bind_address`);
  - HEALTHCHECK của image gọi `127.0.0.1`, nên stack ghi đè healthcheck thành `wget -qO- http://<HOSTNAME>:<PORT>/healthz`;
  - port của app phải còn trống trên server. Deploy kiểm tra trước khi tạo instance mới và dừng kèm thông báo nếu port đã bị chương trình khác chiếm.
- Nginx chuyển **mọi path** về app (`/api/*` của app chính là API gateway), gửi `Host`, `X-Forwarded-For`, `X-Forwarded-Proto`, `X-Forwarded-Host`, `X-Real-IP`, và **giữ nguyên** `Cookie`, `Origin`, `Referer`, `Sec-Fetch-*` (gateway kiểm tra các header này; đừng thêm `proxy_set_header` xoá chúng).
- `/_next/static/` được cache ở Nginx (`proxy_cache`, file có hash nên bất biến) và trình duyệt (Next.js gửi `Cache-Control: public, max-age=31536000, immutable`). Trong lúc rollout, instance cũ chưa có file của version mới (và ngược lại): request `/_next/static/` bị 404 được thử lại trên instance khác.
- Upstream `least_conn`, `keepalive`; instance lỗi kết nối / 502 / 503 / 504 thì thử instance kế tiếp.

### Deploy từng instance

Theo thứ tự nhóm trong `app_services`, rồi thứ tự host trong inventory:

1. đánh dấu instance `down` trong upstream Nginx, reload, chờ request đang chạy xong (`rollout_drain_seconds`);
2. cập nhật service của instance đó (stop-first), các instance khác giữ nguyên;
3. chờ container **healthy** (`wait-for-service.sh`), rồi gọi `http://<HOSTNAME>:<PORT>/healthz` trực tiếp từ máy LB;
4. đưa instance trở lại upstream, rồi mới sang instance tiếp theo.

Cuối cùng gọi `https://<domain>/healthz` qua LB cho mọi domain của các nhóm vừa rollout.

- **Instance lỗi:** service được trả về spec cũ (Swarm cũng tự rollback nhờ `failure_action: rollback`), instance quay lại upstream, deploy dừng với exit code ≠ 0. Các instance sau không bị đụng tới.
- **Idempotent:** spec đã deploy của từng instance (image, env, secret, host, RAM) lưu ở `/opt/taytrongbantay-frontend/<env>/nodes/<instance>.json` trên manager. Instance nào có spec không đổi thì bỏ qua, không restart. Lịch sử ở `/opt/taytrongbantay-frontend/<env>/releases.log`.
- Instance / nhóm bị xoá khỏi inventory thì service tương ứng bị xoá ở lần deploy sau.

## Cấu hình

| File | Nội dung | Trong git |
|------|----------|-----------|
| `deploy/ansible/inventories/<env>/hosts.yml` | IP các node (`ansible_host`, tuỳ chọn `app_private_ip`, `app_bind_address`), user, port SSH (`ansible_port`), nhóm `swarm_managers`, `swarm_workers`, `lb` | Có |
| `deploy/ansible/inventories/<env>/group_vars/all/vars.yml` | `app_image`, `app_services` (nhóm site: sites, domains, port), e-mail Let's Encrypt, giới hạn RAM | Có |
| `deploy/env/app-env.schema.yml` | Danh sách biến của app: bắt buộc, secret, mặc định, định dạng | Có |
| `deploy/env/<env>.env` | Biến môi trường của app (`KEY=value`), gồm secret và tài khoản GHCR | Có, **mã hoá ansible-vault** |

Inventory hiện dùng **IP tài liệu** (`203.0.113.x`) và e-mail `ops@example.com`: preflight từ chối deploy cho tới khi thay bằng giá trị thật (các dòng `TODO`). Staging: 1 server (Swarm manager + Nginx), nhóm `web` chạy 2 instance trên `127.0.0.1:3001` và `:3002`, domain `staging.taytrongbantay.com`. Production: 2 node + 1 LB, nhóm `web` trên port 3000, domain `taytrongbantay.com` + `www.taytrongbantay.com`.

Ansible tự cài mọi thứ ở mỗi lần chạy (idempotent): Docker Engine (repo chính thức, Ubuntu 22.04 / 24.04; Docker có sẵn ≥ 26 được giữ nguyên), khởi tạo / join Swarm và gắn label node, đăng nhập GHCR, Nginx + Certbot (giữ nguyên nếu đã cài), chứng chỉ SSL (webroot, tự gia hạn và reload Nginx), rồi đến app. Nginx có sẵn trên server được giữ nguyên: Ansible chỉ quản lý `conf.d/taytrongbantay-frontend-<env>*.conf` (tên file, upstream, cache có tên môi trường nên staging và production dùng chung được một LB).

## File env theo môi trường

- Mỗi môi trường một file `deploy/env/<env>.env`, mã hoá bằng **vault id riêng** (`staging`, `production`): mật khẩu staging không giải mã được production. Repo chưa có file nào: tạo bằng `./deploy.sh env init <env>`.
- Mật khẩu vault đọc từ `~/.taytrongbantay/vault-<env>` nếu có (quyền `600`, **không** để trong repo; đổi thư mục bằng `TTBT_VAULT_DIR`), nếu không thì hỏi khi chạy.
- `./deploy.sh env init <env>` tạo file từ schema (mã hoá ngay) rồi mở editor. `env edit` sửa và kiểm tra lại. `env check` chỉ kiểm tra.
- Kiểm tra trước khi đụng tới server:
  - đủ key bắt buộc;
  - không có key lạ (gõ sai), key do deploy tự đặt, hay `NEXT_PUBLIC_*` (bị inline lúc build, cùng một image phải chạy mọi môi trường);
  - đúng định dạng (URL, số nguyên trong khoảng cho phép, danh sách hostname, prefix bắt đầu bằng `/`);
  - `GATEWAY_GUARD_SECRET` ≥ 32 byte;
  - mọi domain của `app_services` có trong `SITE_HOSTS_*` tương ứng.
- Phân loại biến:
  - `env`: biến môi trường của container;
  - `secret` (`GATEWAY_GUARD_SECRET`): **Docker secret**, mount ở `/run/secrets/GATEWAY_GUARD_SECRET`, deploy đặt `GATEWAY_GUARD_SECRET_FILE=/run/secrets/GATEWAY_GUARD_SECRET` (app đọc mọi secret theo quy ước `<KEY>_FILE`); không xuất hiện trong `docker service inspect` hay file stack. Tên Docker secret gồm hash nội dung: đổi giá trị thì tạo secret mới, secret cũ bị xoá khi không còn instance nào dùng;
  - `deploy` (`GHCR_USERNAME`, `GHCR_TOKEN` quyền `read:packages`): chỉ dùng để đăng nhập registry, không gửi vào app.
- Biến do deploy tự đặt (không ghi vào file env): `APP_VERSION`, `SITES` (từ `app_services.<nhóm>.sites`), `HOSTNAME`, `PORT`, `GATEWAY_GUARD_SECRET_FILE`. `NODE_ENV` do image đặt.
- Đổi giá trị env rồi chạy `./deploy.sh <env>` với cùng tag: các instance được restart lần lượt với giá trị mới. `rollback` chỉ đổi image và dùng file env hiện tại. Muốn quay lại env cũ thì revert file mã hoá trong git rồi deploy.

### Mẫu nội dung (`deploy/env/staging.env` sau khi giải mã)

Không commit file plaintext; đây chỉ là ví dụ, `env init` sinh khung tương tự từ schema.

```dotenv
# Backend Laravel, chỉ server gọi (bắt buộc)
BACKEND_URL=https://api-staging.taytrongbantay.com
# Tuỳ chọn (giá trị mặc định)
BACKEND_API_PREFIX=/api/v1
BACKEND_TIMEOUT_MS=15000

# Secret (bắt buộc, ≥ 32 byte): openssl rand -base64 48
GATEWAY_GUARD_SECRET=<chuỗi ngẫu nhiên>
GATEWAY_GUARD_TTL_SECONDS=7200

# Host của từng site: SITE_HOSTS_<SITE KEY viết hoa, ký tự khác chữ/số → _>; phải chứa mọi domain của nhóm phục vụ site đó
SITE_HOSTS_TAYTRONGBANTAY_COM=staging.taytrongbantay.com
# SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM=quiz-staging.taytrongbantay.com
# SITE_HOSTS_TEACHER_TAYTRONGBANTAY_COM=teacher-staging.taytrongbantay.com

# Tài khoản pull image từ GHCR (token read:packages)
GHCR_USERNAME=<github user hoặc bot>
GHCR_TOKEN=<token>
```

Production tương tự, với `SITE_HOSTS_TAYTRONGBANTAY_COM=taytrongbantay.com,www.taytrongbantay.com`.

## Tag image

Lấy từ `git describe --tags --always --abbrev=7`, bỏ chữ `v` ở đầu:

| `git describe` | Tag image |
|----------------|-----------|
| `0.1.0` / `v0.1.0` (commit đúng là tag) | `0.1.0` |
| `0.1.0-3-gabcd123` | `0.1.0-abcd123` |
| `abcd123` (chưa có tag) | `abcd123` |

Build bị từ chối khi working tree còn thay đổi chưa commit. Image `ghcr.io/fujimiya-shion/taytrongbantay-frontend` (`app_image` trong `vars.yml`, biến `DEPLOY_IMAGE` ghi đè được), build từ `docker/node/Dockerfile`, stage `production`, build arg `APP_VERSION` (= tag) và `VCS_REF` (= commit), platform `linux/amd64` (`DEPLOY_PLATFORM`). Cần `docker login ghcr.io` với token có quyền `write:packages` để push.

## Lần đầu cho một môi trường

1. Tạo server Ubuntu 22.04 / 24.04: ít nhất 2 instance cho mỗi nhóm site (2 server, hoặc 1 server với `ports`) và 1 máy LB (có thể là chính server app). User `deploy` có sudo không cần mật khẩu, đăng nhập bằng SSH key.
2. Mạng riêng giữa các node mở 2377/tcp, 7946/tcp+udp, 4789/udp (Swarm). Khi LB là máy khác, port app chỉ cho LB truy cập (security group / firewall, ngoài phạm vi Ansible). LB mở 80/443.
3. Trỏ DNS của mọi domain trong `app_services` về IP của LB (cần cho HTTP-01 của Let's Encrypt). Khi thử nghiệm, đặt `letsencrypt_staging: true` để không bị giới hạn số lần cấp.
4. Điền `hosts.yml` và `vars.yml` (thay mọi `TODO`). User SSH và SSH key khác nhau theo từng người / máy nên không ghi vào repo. Mỗi người tạo file `~/.taytrongbantay/<env>.conf` (không commit), `deploy.sh` sẽ đọc file này; hoặc `export` hai biến này trong shell:
   ```
   DEPLOY_SSH_USER=root              # root hoặc user có sudo không cần mật khẩu (mặc định: deploy)
   DEPLOY_SSH_KEY=~/.ssh/id_ed25519  # mặc định: ~/.ssh/taytrongbantay_<env>
   ```
5. `mkdir -p ~/.taytrongbantay && echo '<mật khẩu>' > ~/.taytrongbantay/vault-staging && chmod 600 ~/.taytrongbantay/vault-staging`, rồi `./deploy.sh env init staging` và commit `deploy/env/staging.env` (đã mã hoá).
6. `./deploy.sh staging`.

Thêm một site mới (vd `quiz.taytrongbantay.com`): thêm site vào app (skill `add-site`), thêm nhóm (hoặc thêm site vào `sites` của nhóm có sẵn) trong `app_services` với domain và port riêng, thêm `SITE_HOSTS_QUIZ_TAYTRONGBANTAY_COM` bằng `./deploy.sh env edit <env>`, trỏ DNS, rồi `./deploy.sh <env>`.

Công cụ cần trên máy deploy: `git`, `docker` (buildx), `ansible-core` ≥ 2.15, `python3` (+ PyYAML, có sẵn cùng Ansible).

## Kiểm tra cấu hình deploy (không cần server)

```bash
python3 -m unittest discover -s deploy/tests                  # parse / validate file env
deploy/tests/test-version.sh                                  # tag image từ git, tham số sai
deploy/tests/render-check.sh staging                          # render stack + Nginx, kiểm bằng docker stack config và nginx -t
deploy/tests/render-check.sh production
deploy/tests/render-check.sh deploy/tests/inventories/multisite/hosts.yml   # 3 nhóm site, 2 node + LB riêng
cd deploy/ansible && ansible-playbook --syntax-check -i inventories/staging/hosts.yml site.yml
```

`render-check.sh` cũng chạy phần kiểm tra inventory của preflight (`layout.yml`, `site_hosts.yml`).

## Giới hạn

- Một máy LB (chưa HA).
- Trong lúc rollout, hai version cùng chạy: request `/_next/static/` được xử lý (thử lại + cache), nhưng client đang ở version cũ có thể gặp version mới khi điều hướng. Next.js xử lý việc này bằng `deploymentId` (xem `node_modules/next/dist/docs/app/api-reference/config/next-config-js/deploymentId.md`) (reload trang khi lệch version); nên đặt `deploymentId` từ `APP_VERSION` lúc build trong `next.config.ts`.
- Key mã hoá Server Functions được sinh lúc build và nằm trong image, nên mọi instance của cùng một image dùng chung key (không cần `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` ở runtime).
- Cache của Next.js (ISR / `use cache`) nằm trong từng container, không chia sẻ giữa các instance.

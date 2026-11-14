# OAuth client: grant và response dạng mảng chuỗi

Ngày 13/11/2026: đã áp migration `database/migrations/20261113-oauth-client-string-arrays.sql` trên DB cloud đang cấu hình.

- `oauth_client.grant_types`: `text[]`.
- `oauth_client.response_types`: `text[]`.
- Đã xóa hai PostgreSQL enum `oauth_grant_type_enum`, `oauth_response_type_enum` bằng RESTRICT, không CASCADE.
- So sánh fingerprint toàn bộ hàng trước/sau trong transaction xác nhận giữ nguyên 31 client, gồm NULL, mảng rỗng và thứ tự phần tử. Không xuất secret hoặc nội dung client trong log.
- SQL đã được chạy hai lần trong transaction để kiểm tra idempotency. Probe ghi chuỗi ngoài enum cũ được rollback bằng savepoint trước commit.

Schema Drizzle dùng `text(...).array()`. Các SQL nghiệp vụ và script provisioning hiện hành đã đổi cast sang `text[]`; lịch sử Drizzle cũ được giữ nguyên.

Validation API vẫn chỉ nhận grant mà provider hiện hỗ trợ và response `code`; bỏ PostgreSQL enum không tự bật grant mới. Native credential provisioning kiểm tra response type trước khi gọi Better Auth.

Kiểm chứng: 25 test Vitest trong 5 suite liên quan đạt; typecheck và lint các file được kiểm tra đều đạt. Migration không thay đổi genericOAuth, client secret, grant đang cấp hoặc đăng nhập. Source SSO mới cần được deploy để truy vấn Commerce notification sử dụng cast `text[]`.

Chạy kiểm tra có rollback:

```sh
bun database/migrate-oauth-client-string-arrays.mjs
```

Áp migration nếu triển khai môi trường khác:

```sh
bun database/migrate-oauth-client-string-arrays.mjs --apply
```

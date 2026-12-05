# Quản trị OAuth bằng DB

Better Auth và OAuth Provider dùng phiên bản 1.7.21. URL/policy client,
resource và liên kết client–resource dùng các bảng hiện có. Bảng mới
`oauth_scope_revision` chỉ lưu những phiên bản catalog scope đã xuất bản.

DB cloud đã được cập nhật và tách client trong phiên triển khai ngày 27/10/2026.
Xem kết quả và client ID local tại [biên bản migration](oauth-cloud-migration-vi.md).

## Triển khai lần đầu

Migration tiếp nhận/tách client cũ đã hoàn tất; script tự tạo hậu tố `-local` và
manifest sửa link local đã được gỡ. Không chạy lại migration để đồng bộ registry.
Tạo/sửa client và resource link qua giao diện quản trị/API native Better Auth;
client ID và port không mang ý nghĩa phân quyền hay môi trường.

## Xác thực redirect-policy

Trước khi triển khai bản chuyển đổi, xuất bản scope `sso:redirect-policy:read`
trong catalog, rồi cấp scope này cho từng confidential client được phép gọi
redirect-policy qua `client_credentials`. Resource phải có identifier bằng
origin của `BETTER_AUTH_URL`. Bật resource, cho phép scope này theo policy,
và link từng client qua API quản trị OAuth Provider.

Caller xin JWT tại `/auth/oauth2/token` với `resource` là identifier trên
và gửi `Authorization: Bearer <access_token>` tới route redirect-policy.
Nếu client đăng ký `client_secret_basic`, gửi HTTP Basic đến token endpoint.
Cấu hình TTL của access token tối đa 600 giây. Triển khai đồng thời caller cũ
của redirect-policy nếu còn tồn tại ngoài workspace.

Với luồng Commerce, triển khai SSO trước các app và service gửi Bearer. SSO chỉ
chấp nhận token có một audience Commerce đang bật và kiểm tra binding với
client đã xác minh. Caller tiếp tục đối chiếu audience và subject trong kết quả.

## Khởi tạo registry OAuth

1. Sao lưu và kiểm tra DB đích. Chạy migration bổ sung trước khi deploy code:

   ```sh
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f database/setup-oauth-registry.sql
   ```

   Lệnh dùng biến môi trường shell đã được cấu hình an toàn; không đọc
   `.env.local`. Migration không sửa client/resource/token/link hiện có.
   Revision 1 giữ đúng 31 scope provider cũ; không tự kích hoạt tên scope mới
   chỉ vì tên đó đã xuất hiện trong một policy DB.
   Chạy lại không thay đổi revision đã tồn tại.

2. Deploy SSO sau khi tạo catalog trong DB. SSO đọc revision có số lớn nhất.
   Catalog trống hoặc lỗi DB làm request khởi tạo auth thất bại.
3. Vào `/admin/oauth/client`, dùng tài khoản master để mở từng client cũ và
   bấm **Adopt for central management**. Thao tác chuyển ownership sang
   `sso-administration`, có audit; không đổi client ID, secret hoặc policy.
   Chỉ client do SSO quản lý chung mới được dùng để bổ sung trusted origins/CORS.
   Origin của chính SSO vẫn đến từ env, nên quản trị viên vẫn đăng nhập SSO được.
4. Tách từng client đang trộn local/production: tạo client local mới, giữ client
   ID production hiện tại, bỏ URL local khỏi bản production sau khi cập nhật
   consumer local. Không tự sao chép secret hoặc consent sang client mới.
   Việc đổi consumer client ID là một thay đổi cấu hình deployment riêng.

Seed JSON hiện có tách hai môi trường; các ID có hậu tố `-local` là dữ liệu
bootstrap, không phải fallback của client production. Seed không phải dữ liệu DB
thực tế. Không chạy lại seed để “đồng bộ” policy production. Các script seed
desktop/website cũ sẽ yêu cầu review nếu bản ghi thực tế khác manifest.

## Thêm ứng dụng / đổi domain

- Tạo ứng dụng ở `/admin/oauth/client/create`; chọn Local hoặc Production.
- Điền homepage, callback chính xác, URL sau logout và backchannel logout.
  Production chỉ dùng HTTPS; Local dùng địa chỉ loopback. Không trộn môi trường.
- `metadata.environment` trong DB là nguồn môi trường; không suy luận từ tên/ID.
  HTTP chỉ được phép với `localhost`, IPv4 `127.0.0.0/8` hoặc IPv6 `::1`.
  Không giới hạn danh sách cổng/path: callback và logout vẫn phải khớp URI đã
  đăng ký cho đúng client. Không wildcard, fragment, userinfo hoặc HTTP bên ngoài.
- Chỉ phiên admin/master được tạo/sửa client local. Policy áp dụng cả gateway và
  API native; cập nhật từng trường vẫn được kiểm tra cùng dữ liệu hiện tại trong DB.
  Dynamic/unauthenticated registration bị tắt. Không thêm env cho policy này.
- Confidential client nhận secret một lần sau khi tạo; lưu vào secret manager
  trước khi chuyển trang. List/Get không trả secret.
- Public client dùng PKCE và `token_endpoint_auth_method=none`.
- Chọn scope từ revision đang hoạt động, không tự cấp mọi scope cho client mới.
- Tạo/chỉnh resource ở `/admin/oauth/resource`, rồi vào client để Link/Unlink
  các resource cần thiết. Có tìm kiếm/phân trang; không tự link tất cả service.
- Cấu hình client ID và URL/resource tương ứng ở deployment của ứng dụng.

Các URL này cập nhật qua DB/API quản trị, không phải sửa source SSO. Đổi domain
callback không tự đổi audience. Identifier resource là audience và được giữ
bất biến: nếu cần audience mới, tạo resource mới, chuyển client/service sang
audience mới rồi thu hồi resource cũ theo kế hoạch.

## Xuất bản scope mới

1. Kiểm tra các client cũ có scope ceiling rõ ràng. Catalog từ chối publish nếu
   còn client có `scopes = NULL`, vì Better Auth hiểu đó là không giới hạn scope.
   Dùng form client để đặt danh sách quyền tường minh trước.
2. Master vào `/admin/oauth/scope`, thêm tên scope, bấm Publish next revision.
3. Sau khi publish, thêm scope vào policy client/resource và cấu hình consumer.

Runtime kiểm tra revision trong DB, dùng lại Better Auth khi revision còn khớp
và khởi tạo instance mới khi revision đổi. Các request đồng thời chia sẻ lần
nạp đang chạy. Publish giữ lịch sử và chỉ cho xóa scope khi đã gỡ các tham chiếu.

Scope máy–máy chỉ dành cho confidential client có grant `client_credentials`.
Thay đổi ceiling cần master. Khai báo catalog, liên kết resource và user consent
không tự cấp quyền máy–máy. Service vẫn kiểm tra issuer/audience/scope và quyền
trên dữ liệu. Thay đổi policy không làm JWT đã phát hành tự mất hiệu lực ngay.

## Bootstrap resource

`database/seed-oauth-resources.ts` yêu cầu cờ `--local` rõ ràng và chỉ thêm identifier còn thiếu. Không cập nhật
TTL, scope, metadata, trạng thái, không bật lại resource đã tắt và không khôi phục
link đã gỡ. Các URL localhost trong manifest chỉ là ví dụ local/bootstrap;
production được tạo qua giao diện quản trị, không lấy manifest đó làm nguồn chuẩn.

## Tài liệu và ranh giới tùy biến

- https://better-auth.com/docs/plugins/oauth-provider
- https://better-auth.com/docs/reference/options#trustedorigins

Client/resource CRUD, resource link, PKCE và kiểm tra redirect là Better Auth.
Catalog revision, quy trình publish/deploy và audit gateway là phần Gorth xây
thêm. Native API vẫn kiểm tra ownership; role admin không tự bỏ qua ownership.
Client mới thuộc reference quản trị chung, client cũ phải được master tiếp nhận
rõ ràng trước khi quản trị qua API native. Không sửa thư viện hoặc lockfile.

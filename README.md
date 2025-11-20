# Woo Product Crawl

Trình thu thập dữ liệu (crawler) đơn giản giúp lấy thông tin sản phẩm từ các trang WooCommerce như [Bể Siêu Trong 5 Mặt 90x45x45](https://vuaqua.vn/kinh-sieu-trong/be-sieu-trong-5-mat-90x45x45/).

## Yêu cầu

- Node.js >= 18
- Kết nối internet tới website WooCommerce cần crawl

## Cài đặt

```bash
npm install
```

### Cấu hình WooCommerce REST API

1. Tạo file `.env` dựa trên `.env.example`.
2. Thêm URL cửa hàng và bộ `Consumer Key/Secret` có quyền `write`.
3. (Tuỳ chọn) thay đổi `WOOCOMMERCE_DEFAULT_STATUS` thành `publish` nếu muốn đăng trực tiếp.

## Sử dụng

Chạy lệnh sau và truyền URL sản phẩm muốn thu thập:

```bash
npm run crawl -- https://vuaqua.vn/kinh-sieu-trong/be-sieu-trong-5-mat-90x45x45/
```

Có thể truyền nhiều URL cùng lúc (script sẽ xử lý tuần tự và báo cáo summary):

```bash
npm run crawl -- URL1 URL2 URL3
```

Kết quả sẽ trả về JSON gồm các trường:

- `name`: Tên sản phẩm
- `price`: Giá (chuỗi gốc, giá trị số, đơn vị tiền)
- `shortDescriptionHtml`: Mô tả ngắn (HTML)
- `descriptionHtml`: Mô tả chi tiết (HTML)
- `inventory`: Trạng thái kho (in stock / out of stock / preorder / unknown)
- `categories`: Danh mục
- `tags`: Thẻ sản phẩm
- `images`: Danh sách URL ảnh
- `scrapedAt`: thời gian lấy dữ liệu

### Đăng sản phẩm lên WooCommerce

Sau khi cấu hình `.env`, thêm cờ `--publish` để tạo sản phẩm mới:

```bash
npm run crawl -- https://vuaqua.vn/kinh-sieu-trong/be-sieu-trong-5-mat-90x45x45/ --publish
```

- Mặc định sản phẩm được tạo ở trạng thái `draft`. Có thể đổi bằng `--status=publish` hoặc cập nhật biến `WOOCOMMERCE_DEFAULT_STATUS`.
- Script sẽ tự động tạo danh mục/thẻ còn thiếu trước khi gán cho sản phẩm.
- Khi truyền nhiều link kèm `--publish`, mỗi link sẽ được crawl và đăng lần lượt; cuối lệnh sẽ in bảng tổng kết thành công/thất bại.

### Quy trình 2 bước: crawl từ file URL rồi mới publish

1. Tạo file `urls.txt`, mỗi dòng là 1 URL sản phẩm (có thể dùng `#` để comment).

2. **Bước 1 – Crawl và lưu ra JSON (chưa publish):**

```bash
npm run crawl:file -- urls.txt products.json
```

- `urls.txt`: file chứa list URL.
- `products.json`: file kết quả (nếu bỏ trống sẽ mặc định là `products.json` trong thư mục hiện tại).

3. Kiểm tra/ chỉnh sửa `products.json` theo ý bạn.

4. **Bước 2 – Publish từ file JSON:**

```bash
npm run publish:file -- products.json publish
```

- Tham số thứ hai (`publish`) là trạng thái WooCommerce muốn tạo (vd: `draft`, `publish`, `pending`). Nếu bỏ trống sẽ dùng mặc định trong `.env`.
- Các dòng crawl thất bại trong `products.json` sẽ được bỏ qua khi publish.

## Tuỳ chỉnh

- Có thể thay đổi header khi gọi `crawlWooProduct(url, { headers })`.
- Có thể tái sử dụng hàm `crawlWooProduct` hoặc `publishWooProduct` bằng cách import từ `src/`.

## Lưu ý

- WooCommerce có thể thay đổi cấu trúc HTML, cần cập nhật lại selector trong `src/crawlWooProduct.js` nếu thiếu dữ liệu.
- Tôn trọng robots.txt và điều khoản sử dụng của website khi crawl dữ liệu.


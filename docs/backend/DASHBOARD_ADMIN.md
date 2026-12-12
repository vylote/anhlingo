# Dashboard quản trị

Hợp đồng bổ sung: GET `/api/v1/admin/dashboard?days=7|30` và GET `/api/v1/admin/health`. Cả hai yêu cầu phiên đăng nhập ADMIN và trả envelope `{code,message,result}`.

- Dashboard: `generatedAt`, `days`, `timezone=UTC`, `totals`, `activity`, `daily`. Ngày thống kê theo UTC; khoảng thời gian gồm hôm nay và các ngày trước. Dữ liệu flashcard là số thẻ có lần ôn gần nhất trong khoảng, không phải lịch sử mọi lượt ôn. `activeLearners` là số tài khoản STUDENT có hoạt động bài học, bài thi hoặc lần ôn gần nhất.
- Health: trạng thái PostgreSQL, Redis, Kafka và heartbeat worker; thời gian probe, thời điểm đo, uptime và RSS của tiến trình API. Worker chỉ báo tốt khi tất cả consumer có tín hiệu heartbeat mới; không suy từ kết nối broker. Không đo sức khỏe dịch vụ AI bằng cách phát sinh yêu cầu trả phí.
- AI: đếm tác vụ sinh JSON và tác vụ giải thích bài thi hoàn tất từ khi triển khai bộ đo, gồm thành công/thất bại và thời gian xử lý trung bình; thống kê theo UTC trong Redis, giữ 45 ngày. Không phải số HTTP request đến nhà cung cấp (một tác vụ có thể retry hoặc gọi nhiều batch). Không có dữ liệu trả null, không giả là 0.
- Lỗi truy vấn thống kê trả lỗi API; lỗi từng thành phần health trả trạng thái `unknown` hoặc `unavailable` riêng. Không trả lỗi thô, địa chỉ nội bộ hoặc bí mật cấu hình ra client.

## Cách đọc và vận hành

- Khởi động lại API và Kafka worker sau khi cập nhật. Worker bản cũ chưa phát heartbeat sẽ hiển thị chưa xác định dù tiến trình vẫn chạy.
- Mỗi worker phát tín hiệu 10 giây/lần; đánh giá độ mới tối đa 45 giây và khóa hết hạn sau 60 giây. Đó là liveness của consumer, không bảo đảm toàn bộ sự kiện đã được xử lý đúng; chưa đo consumer lag.
- Health được cache tối đa 5 giây; các probe có thời gian chờ 2 giây. Kiểm tra kết nối không phát sinh yêu cầu AI.
- Chỉ số API gồm số request hoàn tất, bị ngắt, trung bình thời gian phản hồi và tỉ lệ lỗi HTTP 5xx của /api/v1 từ lúc tiến trình API hiện tại khởi động. Đây không phải cửa sổ 7/30 ngày hoặc thống kê toàn cụm.
- popularTopics và lowScoreTopics lấy tối đa 5 chủ đề có dữ liệu trong kỳ; điểm thấp chỉ xét chủ đề có bài thi, kèm số bài để tránh hiểu trung bình ít mẫu là đánh giá chắc chắn.
- Số liệu từ dữ liệu demo/seed vẫn được tính nếu các bản ghi đó nằm trong khoảng thống kê.

## Xác minh

Đã kiểm tra HTTP local qua router có middleware phân quyền: khách 401, học viên 403, days không hợp lệ 400; ADMIN lấy đủ chuỗi 7/30 ngày. PostgreSQL/Redis/Kafka local trả probe thành công. Thử Redis không kết nối được: health PostgreSQL vẫn giữ kết quả, worker/AI không được giả là hoạt động hoặc bằng 0.

Đã kiểm tra có kiểm soát logic heartbeat: chưa đủ consumer, đủ consumer, consumer crash và cleanup; bộ đếm tác vụ AI thành công/thất bại. Không gọi AI trả phí để kiểm tra số liệu. Chưa nghiệm thu giao diện trình duyệt hoặc consumer worker thật sau khi triển khai; cần khởi động worker mới và đối chiếu heartbeat.

## Theo dõi Kafka worker

Tab **Vận hành → Kafka consumer** tự tải lại mỗi 30 giây khi trang đang hiển thị. Dữ liệu dùng endpoint health hiện có, chỉ quản trị viên được truy cập.

- Mỗi dòng là một consumer group: topic, trạng thái heartbeat, tổng lag, lượt hoàn tất/lỗi, thời gian xử lý trung bình, lần xử lý gần nhất, partition/offset và lỗi gần nhất.
- Heartbeat ghi mỗi 10 giây; quá 45 giây không được coi là sẵn sàng. Một group có thể chạy trên nhiều worker; chỉ cần một instance còn sẵn sàng thì dòng group hiển thị sẵn sàng, không đảm bảo tất cả partition đều hoạt động.
- Lag là chênh lệch offset cuối topic và offset group đã commit, cộng các partition. Chưa có commit hoặc không đọc được thì hiển thị chưa xác định. Lag có thể gồm thông điệp đang xử lý/chờ commit, không đồng nghĩa số tác vụ thất bại.
- Hoàn tất là handler trả về bình thường, gồm cả sự kiện bỏ qua hợp lệ. Lỗi là lượt handler gặp lỗi, kể cả lỗi parse đã bị bắt và phản hồi AI có trạng thái FAILED. Retry được tính thêm lượt; không phải số tác vụ duy nhất.
- Thời gian trung bình consumer tính từ bắt đầu đến kết thúc handler, gồm lượt hoàn tất và lỗi; khác thời gian phản hồi HTTP API.
- Bộ đếm theo ngày UTC, theo bộ lọc 7/30 ngày. Redis giữ dữ liệu tối đa 45 ngày; mất Redis thì mất lịch sử này. Lần xử lý/lỗi gần nhất không giới hạn theo bộ lọc ngày.
- Chỉ lưu loại/mã lỗi, topic, partition, offset và thời gian; không ghi payload, tài khoản, token hoặc nội dung bài làm. Ghi metric thất bại không ngắt nghiệp vụ.

Sau cập nhật, khởi động lại backend API và worker để worker dùng bộ đo mới. Không cần migration CSDL hay MongoDB cho phần này. Đây là bảng giám sát, chưa phải hệ thống cảnh báo gửi ra ngoài hoặc kho lưu log lâu dài.

Đã kiểm tra đọc health với PostgreSQL/Redis/Kafka local: lấy được 6 group và offset/lag. Kiểm tra handler kiểm soát được lượt hoàn tất, lỗi ném ra, lỗi đã bắt, lỗi AI và không lưu thông báo chứa payload. Chưa khởi chạy consumer thật để tránh tiêu thụ sự kiện tồn hoặc gọi AI ngoài ý muốn; chưa xác minh UI trong trình duyệt.

## Tổng quan cộng đồng học viên

Tab Học tập dùng `community` trong kết quả dashboard:

- `studiedToday`: học viên có streak log hôm nay, theo timezone ghi nhận mới nhất của người đó.
- `goals`, `tiers`: số học viên theo mục tiêu và trình độ hiện tại, có nhóm chưa chọn/chưa đánh giá. Không giới hạn theo bộ lọc ngày.
- `leaderboard`: tối đa 5 học viên từ bảng điểm Redis hiện có; Redis không đọc được trả null. Chưa gọi là xếp hạng tuần vì chưa có xác minh cơ chế reset theo tuần.
- `currentStreaks`: 5 chuỗi hiện tại dài nhất, còn hoạt động hôm nay hoặc hôm qua theo timezone gần nhất.
- `recordStreaks`: 5 chuỗi dài nhất từ lịch sử streak log; UI lấy chuỗi đầu để hiển thị kỷ lục và người đạt. Không khôi phục được lịch sử đã bị xóa.
- `popularTopics`: tối đa 5 chủ đề, xếp theo số học viên khác nhau hoàn thành bài học/nộp bài thi, rồi số lượt, trong kỳ UTC. Không suy thành hành vi yêu thích.
- `scores`: phân bố điểm các lượt học viên nộp bài trong kỳ UTC, gồm làm lại. Các khoảng không có lượt chưa có phần tử dữ liệu.

Tab Học tập thay các tổng số bài/thẻ/phiên khó diễn giải bằng tổng quan cộng đồng, bảng có tên học viên và biểu đồ có chú giải. Truy vấn thực tế local đã xác minh nhóm mục tiêu/trình độ, chuỗi, chủ đề, phân bố điểm và bảng điểm. Chưa kiểm tra hiển thị trình duyệt.

## Sáu nhóm Học tập

Giao diện tổ chức đúng sáu nhóm: cộng đồng; xếp hạng và duy trì; chủ đề được quan tâm; kết quả học tập; bài học và lộ trình; ôn từ vựng.

Dashboard bổ sung `learning`:
- `lessons`: lượt hoàn thành và số học viên hoàn thành trong kỳ; số phiên bài học chưa hoàn thành hiện có (không khẳng định đang online).
- `lessonTopics`: tối đa 5 chủ đề theo số người hoàn thành, rồi lượt hoàn thành trong kỳ.
- `pathCoverage`: tổng chủ đề cấu hình cho từng mục tiêu trên mọi trình độ; không phải số chủ đề đã mở của một học viên.
- `topicScores`: tối đa 5 chủ đề điểm trung bình thấp, kèm số người và lượt thi trong kỳ, chỉ tính tài khoản học viên.
- `vocabulary`: thẻ MASTERED/LEARNING hiện có theo tài khoản–từ; số học viên có thẻ chưa thành thạo đến hạn; số bản ghi thưởng lần đầu thành thạo mới trong kỳ có exp dương (loại bản ghi chuyển đổi cũ không thưởng).
- `vocabularyTopics`: tối đa 5 chủ đề nhiều người sở hữu thẻ nhất, kèm số thẻ thành thạo/đang học hiện tại.

Không dùng số phiên còn lưu để suy tỷ lệ bỏ học. Không suy tỷ lệ nhớ hoặc tổng lượt ôn từ lần ôn gần nhất. Truy vấn `learning` đã chạy thành công với DB local cho cả 7/30 ngày; JSX đã được kiểm tra cú pháp, chưa xác minh trực tiếp trên trình duyệt.

## Giới hạn desktop

Mọi route quản trị, gồm đăng nhập, đi qua AdminDesktopOnly. Viewport dưới 1024px chỉ hiển thị thông báo bắt buộc dùng desktop; từ 1024px mới mount trang quản trị. Ngưỡng quản lý trong constants/admin-ui.js. Kiểm tra theo viewport, không suy thiết bị từ user-agent; bật chế độ desktop vẫn cần viewport đạt ngưỡng. Đây là giới hạn giao diện, quyền API vẫn do backend kiểm tra.

Đã xác minh trực tiếp trình duyệt: đủ 6 nhóm trên desktop, bộ lọc 7/30 ngày, đổi sáng/tối; 390px và 1023px hiển thị thông báo, 1024px mở dashboard; mở trực tiếp cấu hình khi màn hình hẹp cũng bị chặn. Không có lỗi JavaScript ghi nhận trong phiên kiểm tra dashboard.

import AdminPanel from "./AdminPanel";
import StatGrid from "./StatGrid";
import goals from "../../../shared/learning-goals.json";
import { ADMIN_VALUE_CLASS, ADMIN_TABLE_HEAD_CLASS } from "../constants/admin-ui";
const goalLabels = Object.fromEntries(goals.map(goal => [goal.id, goal.label]));
import { DASHBOARD_CHART_COLORS as colors, DASHBOARD_TIER_LABELS as tierLabels } from "../constants/dashboard";
function Distribution({ items = [], labels = {}, donut = false }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  let position = 0;
  const segments = items.map((item, index) => {
    const start = position;
    position += total ? item.count / total * 100 : 0;
    return `${colors[index % colors.length]} ${start}% ${position}%`;
  });
  if (!total) return <p className="text-sm text-gray-500 dark:text-gray-400">Chưa có dữ liệu.</p>;
  return <div className={`flex gap-5 ${donut ? "flex-col items-start sm:flex-row sm:items-center" : "flex-col"}`}>
    {donut && <div aria-hidden="true" className="grid h-32 w-32 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${segments.join(",")})` }}><div className="grid h-24 w-24 place-content-center rounded-full bg-study-surface text-center dark:bg-[#18232c]"><strong className={ADMIN_VALUE_CLASS}>{total}</strong><span className="text-xs text-gray-500 dark:text-gray-400">học viên</span></div></div>}
    <ul className="w-full min-w-0 flex-1 space-y-2 text-xs">{items.map((item,index) => <li key={item.code}><div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2"><span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: colors[index % colors.length] }} />{labels[item.code] || (item.code === "UNSET" ? "Chưa chọn" : item.code)}</span><span className={ADMIN_VALUE_CLASS}>{item.count} · {(item.count/total*100).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%</span></div>{!donut && <div aria-hidden="true" className="mt-1 h-1.5 overflow-hidden rounded-full bg-study-muted dark:bg-gray-700"><div className="h-full rounded-full" style={{ width: `${item.count/total*100}%`, background: colors[index % colors.length] }} /></div>}</li>)}</ul>
  </div>;
}
function DataTable({ headings, rows, empty = "Chưa có dữ liệu." }) {
  if (!rows.length) return <p className="text-xs text-gray-500 dark:text-gray-400">{empty}</p>;
  return <div className="overflow-x-auto rounded-lg border border-data-divider"><table className="data-table w-full text-left text-xs"><thead className={`${ADMIN_TABLE_HEAD_CLASS} text-center`}><tr>{headings.map(heading => <th key={heading} className="p-2 font-medium">{heading}</th>)}</tr></thead><tbody>{rows.map((cells,index) => <tr key={index}>{cells.map((cell,i) => <td key={i} className={`p-2 ${i === cells.length-1 ? ADMIN_VALUE_CLASS : ""}`}>{cell}</td>)}</tr>)}</tbody></table></div>;
}
export default function AdminLearningOverview({ data, days }) {
  const community = data.community || {};
  const totals = data.totals || {};
  const learning = data.learning || {};
  const vocabulary = learning.vocabulary || {};
  const sectionTitle = "mb-3 text-sm font-semibold";
  return <div className="space-y-3">
    <AdminPanel title="1. Cộng đồng học viên">
      <StatGrid items={[["Tổng học viên",totals.students],["Đã học hôm nay",community.studiedToday],[`Tài khoản mới · ${days} ngày`,totals.newUsers],[`Học viên hoạt động · ${days} ngày`,data.activity?.activeLearners]]} />
      <div className="mt-4 grid gap-5 md:grid-cols-2"><div><h3 className={sectionTitle}>Mục tiêu học</h3><Distribution items={community.goals} labels={goalLabels} donut /></div><div><h3 className={sectionTitle}>Trình độ hiện tại</h3><Distribution items={community.tiers} labels={tierLabels} /></div></div>
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">Mục tiêu và trình độ tính toàn bộ học viên. Hoạt động gồm hoàn thành bài học, nộp bài thi hoặc ôn thẻ. Hôm nay theo múi giờ ghi nhận gần nhất của từng người.</p>
    </AdminPanel>
    <AdminPanel title="2. Xếp hạng và duy trì học tập">
      <div className="grid gap-4 md:grid-cols-2"><div><h3 className={sectionTitle}>Điểm kinh nghiệm hiện có</h3><DataTable headings={["Hạng","Học viên","Điểm"]} rows={(community.leaderboard || []).map(item => [item.rank,item.username,item.exp])} empty={community.leaderboard === null ? "Chưa đọc được bảng điểm." : "Chưa có học viên được xếp hạng."} /></div>
      <div><h3 className={sectionTitle}>Chuỗi học đang duy trì</h3><DataTable headings={["Học viên","Số ngày"]} rows={(community.currentStreaks || []).map(item => [item.username,`${item.days} ngày`])} empty="Chưa có học viên giữ chuỗi." />{community.recordStreaks?.[0] && <p className="mt-3 text-sm">Kỷ lục ghi nhận: <strong>{community.recordStreaks[0].username}</strong> · <strong className={ADMIN_VALUE_CLASS}>{community.recordStreaks[0].days} ngày</strong><span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">Ngày cuối chuỗi: {String(community.recordStreaks[0].end_date).slice(0,10)}</span></p>}</div></div>
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">Bảng điểm và chuỗi học hiện tại không phụ thuộc bộ lọc ngày. Kỷ lục tính từ lịch sử còn lưu trong hệ thống.</p>
    </AdminPanel>
    <div className="grid items-start gap-3 xl:grid-cols-2">
      <AdminPanel title={`3. Chủ đề được quan tâm · ${days} ngày`}><DataTable headings={["Chủ đề","Học viên","Lượt học / thi"]} rows={(community.popularTopics || []).map(item => [item.title,item.learners,item.sessions])} /><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Xếp theo số học viên khác nhau hoàn thành bài học hoặc nộp bài thi. Không phải lượt yêu thích.</p></AdminPanel>
      <AdminPanel title={`4. Kết quả học tập · ${days} ngày`}><h3 className={sectionTitle}>Phân bố điểm thi / 10</h3><Distribution items={community.scores} /><h3 className="mb-2 mt-4 text-sm font-semibold">Chủ đề có điểm trung bình thấp</h3><DataTable headings={["Chủ đề","Học viên","Lượt thi","Điểm / 10"]} rows={(learning.topicScores || []).map(item => [item.title,item.learners,item.attempts,item.average])} /><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Tính mỗi lượt nộp, gồm làm lại. Cần đọc cùng số lượt thi trước khi đánh giá chủ đề khó.</p></AdminPanel>
      <AdminPanel title="5. Bài học và lộ trình"><StatGrid items={[[`Lượt hoàn thành · ${days} ngày`,learning.lessons?.completed],[`Người hoàn thành · ${days} ngày`,learning.lessons?.learners],["Phiên chưa hoàn thành hiện có",learning.lessons?.activeSessions]]} /><h3 className="mb-2 mt-4 text-sm font-semibold">Chủ đề hoàn thành bài học trong kỳ</h3><DataTable headings={["Chủ đề","Học viên","Lượt hoàn thành"]} rows={(learning.lessonTopics || []).map(item => [item.title,item.learners,item.completed])} /><h3 className="mb-2 mt-4 text-sm font-semibold">Nội dung lộ trình theo mục tiêu</h3><DataTable headings={["Mục tiêu","Chủ đề cấu hình"]} rows={(learning.pathCoverage || []).map(item => [goalLabels[item.goal] || item.goal,item.topics])} /><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Số chủ đề cấu hình gồm các trình độ; lộ trình cá nhân còn phụ thuộc trình độ và điều kiện mở khóa. Phiên chưa hoàn thành có thể là phiên tạm dừng.</p></AdminPanel>
      <AdminPanel title="6. Ôn từ vựng"><StatGrid items={[["Thẻ thành thạo hiện có",vocabulary.mastered],["Thẻ đang học",vocabulary.learning],["Học viên có thẻ đến hạn",vocabulary.dueLearners],[`Lần đầu thành thạo · ${days} ngày`,vocabulary.newMastery]]} /><h3 className="mb-2 mt-4 text-sm font-semibold">Chủ đề có nhiều người sở hữu thẻ</h3><DataTable headings={["Chủ đề","Học viên","Thành thạo","Đang học"]} rows={(learning.vocabularyTopics || []).map(item => [item.title,item.learners,item.mastered,item.learning])} /><p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Thẻ tính theo tài khoản–từ, không phải số từ duy nhất trong từ điển. Lần đầu thành thạo tính từ bản ghi thưởng mới, không gồm dữ liệu chuyển đổi cũ. Chưa dùng chỉ số tỷ lệ nhớ vì chưa có lịch sử từng lượt ôn.</p></AdminPanel>
    </div>
    <p className="text-xs text-gray-500 dark:text-gray-400">Các chỉ số trong kỳ tính theo {days} ngày UTC. Mỗi danh sách hiển thị tối đa 5 dòng.</p>
  </div>;
}

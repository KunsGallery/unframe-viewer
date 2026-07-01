export default function AdminResultsTable({ rows }) {
  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="section-kicker">작품별 결과</p>
          <h2 className="section-title">작품별 누적 반응</h2>
        </div>
      </div>

      <div className="table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>순위</th>
              <th>작가 / 작품</th>
              <th>오래 남은</th>
              <th>공간 연계</th>
              <th>깊은 탐색</th>
              <th>합계</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="admin-table__rank">{row.rank}</td>
                <td>
                  <strong>{row.artist ?? row.artistName}</strong>
                  <span>{row.title ?? row.artworkTitle}</span>
                </td>
                <td>{row.q1_votes}표</td>
                <td>{row.q2_votes}표</td>
                <td>{row.q3_votes}표</td>
                <td>{row.total}표</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

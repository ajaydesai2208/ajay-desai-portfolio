import PropTypes from "prop-types";

export function Timeline({ data }) {
  return (
    <ol className="work-timeline" role="list">
      {data.map(({ job, title, date, summary, detailLabel, contents, anchor }) => (
        <li key={job} id={anchor} tabIndex={anchor ? -1 : undefined}>
          <div className="work-career-role">
            <p className="work-date">{date}</p>
            <h3>{job}</h3>
            <p className="work-role">{title}</p>
          </div>
          <div className="work-scope">
            <p className="work-career-outcome">{summary}</p>
            <details className="work-career-detail">
              <summary>{detailLabel}</summary>
              <ul role="list">
                {contents.map(({ heading, body }) => (
                  <li key={heading}>
                    <h4>{heading}</h4>
                    <p>{body}</p>
                  </li>
                ))}
              </ul>
            </details>
          </div>
        </li>
      ))}
    </ol>
  );
}

Timeline.propTypes = {
  data: PropTypes.arrayOf(PropTypes.shape({
    job: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    date: PropTypes.string.isRequired,
    summary: PropTypes.string.isRequired,
    detailLabel: PropTypes.string.isRequired,
    contents: PropTypes.arrayOf(PropTypes.shape({
      heading: PropTypes.string.isRequired,
      body: PropTypes.string.isRequired,
    })).isRequired,
    anchor: PropTypes.string,
  })).isRequired,
};

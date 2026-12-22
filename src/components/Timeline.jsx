import PropTypes from "prop-types";

const decisions = {
  Revvable: {
    caption: "Collections · One approval for the collection and its page",
    steps: ["Group vehicles by price and type", "Prepare the collection and its page", "Dealer approves both once"],
  },
  "JPMorgan Chase": {
    caption: "Compliance reporting · From several hours to under 30 minutes",
    steps: ["1.2M+ daily transactions", "Process transactions with Elasticsearch", "Risk managers get reports in under 30 min"],
  },
  "Syracuse University": {
    caption: "Legal retrieval · Find relevant passages across 100,000+ documents",
    steps: ["Process uploaded PDFs asynchronously", "Index document embeddings in Weaviate", "Retrieve passages that match a question"],
  },
  LTIMindtree: {
    caption: "Claims and compliance reporting · From 45 minutes to under 20",
    steps: ["Claims and compliance data", "Rewrite PostgreSQL queries and add indexes", "Run reports in under 20 min"],
  },
};

export function Timeline({ data }) {
  return (
    <ol className="shell4-timeline" role="list">
      {data.map(({ job, title, date, summary, detailLabel, contents, anchor }) => {
        const decision = decisions[job];
        return (
          <li key={job} id={anchor} tabIndex={anchor ? -1 : undefined}>
            <p className="shell4-date">{date}</p>
            <div className="shell4-role">
              <h3>{job}</h3>
              <p className="shell4-role-title">{title}</p>
              <p className="shell4-outcome">{summary}</p>
              <details className="shell4-detail">
                <summary>{detailLabel}</summary>
                {decision && (
                  <figure className="shell4-decision">
                    <figcaption>{decision.caption}</figcaption>
                    <ol role="list">
                      {decision.steps.map(step => <li key={step}>{step}</li>)}
                    </ol>
                  </figure>
                )}
                <ul className="shell4-evidence" role="list">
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
        );
      })}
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

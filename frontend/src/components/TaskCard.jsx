const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const statusMeta = {
  Pending: { badge: 'badge-pending', progress: 20, stripe: 'pending' },
  'In Progress': { badge: 'badge-progress', progress: 65, stripe: 'progress' },
  Completed: { badge: 'badge-completed', progress: 100, stripe: 'completed' },
};

export default function TaskCard({ task, onEdit, onDelete }) {
  const meta = statusMeta[task.status] || statusMeta.Pending;

  return (
    <article className={`task-card task-card-${meta.stripe}`}>
      <div className="task-card-top">
        <span className={`status-badge ${meta.badge}`}>{task.status}</span>
        <div className="card-actions">
          <button
            className="icon-btn"
            onClick={() => onEdit(task)}
            title="Edit task"
            aria-label={`Edit ${task.title}`}
          >
            ✎
          </button>
          <button
            className="icon-btn danger"
            onClick={() => onDelete(task)}
            title="Delete task"
            aria-label={`Delete ${task.title}`}
          >
            🗑
          </button>
        </div>
      </div>

      <h3 className="task-title">{task.title}</h3>
      <p className="task-desc">{task.description}</p>

      <div className="task-dates">
        <span className="date-pill">Due: {formatDate(task.dueDate)}</span>
        <span className="date-created">Created: {formatDate(task.createdAt)}</span>
      </div>

      <div className="progress-wrapper">
        <div className="progress-header">
          <span>Progress</span>
          <span>{task.status === 'Completed' ? 'Done' : `${meta.progress}%`}</span>
        </div>
        <div className="progress-track">
          <div
            className={`progress-fill ${meta.badge}`}
            style={{ width: `${meta.progress}%` }}
          />
        </div>
      </div>
    </article>
  );
}

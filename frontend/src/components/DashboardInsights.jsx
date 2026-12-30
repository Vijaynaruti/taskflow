const getDateStart = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
};

const formatRelativeTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';

  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function DashboardInsights({ tasks, stats }) {
  const total = stats.total || 0;
  const completed = stats.completed || 0;
  const completion = total ? Math.round((completed / total) * 100) : 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekEnd = new Date(today);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const dueSoon = tasks
    .filter((task) => task.status !== 'Completed')
    .map((task) => ({ task, dueDate: getDateStart(task.dueDate) }))
    .filter(({ dueDate }) => dueDate && dueDate <= weekEnd)
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 4);

  const recentActivity = [...tasks]
    .sort((a, b) => {
      const aTime = new Date(a.updatedAt || a.createdAt || 0).getTime();
      const bTime = new Date(b.updatedAt || b.createdAt || 0).getTime();
      return bTime - aTime;
    })
    .slice(0, 4);

  return (
    <section className="dashboard-insights" aria-label="Dashboard insights">
      <article className="insight-card progress-insight">
        <div className="insight-heading">
          <div>
            <span className="insight-eyebrow">Overall progress</span>
            <h2>Task completion</h2>
          </div>
        </div>
        <div className="completion-content">
          <div
            className="completion-ring"
            style={{ '--completion': `${completion * 3.6}deg` }}
            aria-label={`${completion}% of tasks completed`}
          >
            <div className="completion-ring-inner">
              <strong>{completion}%</strong>
              <span>complete</span>
            </div>
          </div>
          <div className="completion-breakdown">
            <div><span className="legend-dot dot-pending" />Pending <strong>{stats.pending}</strong></div>
            <div><span className="legend-dot dot-progress" />In progress <strong>{stats.inProgress}</strong></div>
            <div><span className="legend-dot dot-completed" />Completed <strong>{stats.completed}</strong></div>
          </div>
        </div>
      </article>

      <article className="insight-card due-insight">
        <div className="insight-heading">
          <div>
            <span className="insight-eyebrow">Next 7 days</span>
            <h2>Due soon</h2>
          </div>
          <span className="insight-count">{dueSoon.length}</span>
        </div>
        <div className="due-list">
          {dueSoon.length ? dueSoon.map(({ task, dueDate }) => (
            <div className="due-item" key={task._id}>
              <span className={`due-status ${task.status === 'In Progress' ? 'progress' : ''}`} />
              <div>
                <strong>{task.title}</strong>
                <span className={dueDate < today ? 'overdue' : ''}>
                  {dueDate < today
                    ? 'Overdue'
                    : dueDate.getTime() === today.getTime()
                      ? 'Due today'
                      : dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          )) : (
            <p className="insight-empty">No upcoming deadlines</p>
          )}
        </div>
      </article>

      <article className="insight-card activity-insight">
        <div className="insight-heading">
          <div>
            <span className="insight-eyebrow">Workspace</span>
            <h2>Recent activity</h2>
          </div>
        </div>
        <div className="activity-list">
          {recentActivity.length ? recentActivity.map((task) => (
            <div className="activity-item" key={task._id}>
              <span className={`activity-icon activity-${task.status.toLowerCase().replace(' ', '-')}`}>
                {task.status === 'Completed' ? '✓' : task.status === 'In Progress' ? '↻' : '◷'}
              </span>
              <div>
                <strong>{task.title}</strong>
                <span>{task.status} · {formatRelativeTime(task.updatedAt || task.createdAt)}</span>
              </div>
            </div>
          )) : (
            <p className="insight-empty">No recent activity</p>
          )}
        </div>
      </article>
    </section>
  );
}

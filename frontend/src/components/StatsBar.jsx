export default function StatsBar({ stats }) {
  const cards = [
    { label: 'Total Tasks', value: stats.total, color: 'blue' },
    { label: 'Pending', value: stats.pending, color: 'amber' },
    { label: 'In Progress', value: stats.inProgress, color: 'indigo' },
    { label: 'Completed', value: stats.completed, color: 'green' },
  ];

  return (
    <section className="stats-grid" aria-label="Task statistics">
      {cards.map((card) => (
        <div key={card.label} className={`stat-card stat-${card.color}`}>
          <span className="stat-label">{card.label}</span>
          <strong className="stat-value">{card.value}</strong>
        </div>
      ))}
    </section>
  );
}

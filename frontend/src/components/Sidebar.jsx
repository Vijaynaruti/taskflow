const navItems = [
  { label: 'Dashboard', value: 'All', icon: '⊞' },
  { label: 'Pending', value: 'Pending', icon: '◷' },
  { label: 'In Progress', value: 'In Progress', icon: '↻' },
  { label: 'Completed', value: 'Completed', icon: '✓' },
];

export default function Sidebar({ activeFilter, onSelectFilter, onNewTask }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-dot" />
        <span className="brand-name">TaskFlow</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.value}
            className={`nav-item ${activeFilter === item.value ? 'active' : ''}`}
            onClick={() => onSelectFilter(item.value)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="btn-primary full-width" onClick={onNewTask}>
          + Create Task
        </button>
      </div>
    </aside>
  );
}

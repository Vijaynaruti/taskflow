import { useCallback, useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import StatsBar from '../components/StatsBar';
import DashboardInsights from '../components/DashboardInsights';
import TaskCard from '../components/TaskCard';
import TaskModal from '../components/TaskModal';
import {
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
} from '../services/taskService';

const COLUMNS = ['Pending', 'In Progress', 'Completed'];

export default function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetchTasks({ search, status: statusFilter });
      setTasks(res.data);
      setStats(res.stats);
    } catch (err) {
      setError(err.message || 'Failed to load tasks. Check if the backend is running.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(loadTasks, 250);
    return () => clearTimeout(timer);
  }, [loadTasks]);

  const handleOpenCreate = () => {
    setEditingTask(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (task) => {
    setEditingTask(task);
    setModalOpen(true);
  };

  const handleSaveTask = async (taskData) => {
    try {
      setSubmitting(true);
      setError('');
      if (editingTask) {
        await updateTask(editingTask._id, taskData);
      } else {
        await createTask(taskData);
      }
      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (task) => {
    const confirmed = window.confirm(`Delete "${task.title}"?`);
    if (!confirmed) return;

    try {
      setError('');
      await deleteTask(task._id);
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  };

  const visibleColumns =
    statusFilter === 'All' ? COLUMNS : COLUMNS.filter((c) => c === statusFilter);

  return (
    <div className="app-shell">
      <Sidebar
        activeFilter={statusFilter}
        onSelectFilter={setStatusFilter}
        onNewTask={handleOpenCreate}
      />

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>All Tasks</h1>
            <p className="subtitle">Manage, track, and complete your work in one place.</p>
          </div>

          <div className="topbar-controls">
            <input
              type="search"
              className="search-input"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="btn-primary" onClick={handleOpenCreate}>
              + New Task
            </button>
          </div>
        </header>

        <div className="filter-tabs" role="tablist">
          {['All', ...COLUMNS].map((tab) => (
            <button
              key={tab}
              role="tab"
              aria-selected={statusFilter === tab}
              className={`tab-btn ${statusFilter === tab ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <StatsBar stats={stats} />
        <DashboardInsights tasks={tasks} stats={stats} />

        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <div className="state-box">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="state-box">
            <p>No tasks found matching your criteria.</p>
            <button className="btn-primary" onClick={handleOpenCreate}>
              Create your first task
            </button>
          </div>
        ) : (
          <section className={`kanban-board cols-${visibleColumns.length}`}>
            {visibleColumns.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col);
              return (
                <div
                  key={col}
                  className={`kanban-column column-${col.toLowerCase().replace(' ', '-')}`}
                >
                  <div className="column-header">
                    <h2>
                      {col} <span className="col-count">({colTasks.length})</span>
                    </h2>
                    <button
                      className="icon-btn"
                      onClick={handleOpenCreate}
                      title={`Add task to ${col}`}
                    >
                      +
                    </button>
                  </div>

                  <div className="column-list">
                    {colTasks.length === 0 ? (
                      <div className="empty-col">No {col.toLowerCase()} tasks</div>
                    ) : (
                      colTasks.map((task) => (
                        <TaskCard
                          key={task._id}
                          task={task}
                          onEdit={handleOpenEdit}
                          onDelete={handleDeleteTask}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      <TaskModal
        isOpen={modalOpen}
        task={editingTask}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTask}
        isSubmitting={submitting}
      />
    </div>
  );
}

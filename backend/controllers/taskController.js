const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Task = require('../models/Task');

const localTasksFile = path.join(__dirname, '..', 'data', 'tasks.json');

const useLocalStore = () => mongoose.connection.readyState !== 1;

const readLocalTasks = () => {
  try {
    if (!fs.existsSync(localTasksFile)) return [];
    const tasks = JSON.parse(fs.readFileSync(localTasksFile, 'utf8'));
    return Array.isArray(tasks) ? tasks : [];
  } catch {
    return [];
  }
};

const writeLocalTasks = (tasks) => {
  fs.mkdirSync(path.dirname(localTasksFile), { recursive: true });
  fs.writeFileSync(localTasksFile, JSON.stringify(tasks, null, 2));
};

const makeLocalId = () => {
  const random = Math.random().toString(16).slice(2).padEnd(24, '0');
  return random.slice(0, 24);
};

const calculateStats = (tasks) => ({
  total: tasks.length,
  pending: tasks.filter((task) => task.status === 'Pending').length,
  inProgress: tasks.filter((task) => task.status === 'In Progress').length,
  completed: tasks.filter((task) => task.status === 'Completed').length,
});

// @desc    Get all tasks (with optional search & status filter) + stats
// @route   GET /api/tasks
exports.getTasks = async (req, res, next) => {
  try {
    const { search, status } = req.query;
    const filter = {};

    if (status && status !== 'All') {
      const allowed = ['Pending', 'In Progress', 'Completed'];
      if (!allowed.includes(status)) {
        res.status(400);
        throw new Error('Invalid status filter value');
      }
      filter.status = status;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    if (useLocalStore()) {
      let tasks = readLocalTasks();
      if (status && status !== 'All') tasks = tasks.filter((task) => task.status === status);
      if (search && search.trim()) {
        const term = search.trim().toLowerCase();
        tasks = tasks.filter(
          (task) =>
            task.title.toLowerCase().includes(term) ||
            task.description.toLowerCase().includes(term)
        );
      }
      tasks.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      return res.status(200).json({
        success: true,
        count: tasks.length,
        stats: calculateStats(readLocalTasks()),
        data: tasks,
      });
    }

    const tasks = await Task.find(filter).sort({ createdAt: 1 });

    // Calculate global dashboard statistics across all tasks
    const allTasks = await Task.find({}, 'status');
    const stats = {
      total: allTasks.length,
      pending: allTasks.filter((t) => t.status === 'Pending').length,
      inProgress: allTasks.filter((t) => t.status === 'In Progress').length,
      completed: allTasks.filter((t) => t.status === 'Completed').length,
    };

    res.status(200).json({
      success: true,
      count: tasks.length,
      stats,
      data: tasks,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task by ID
// @route   GET /api/tasks/:id
exports.getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (useLocalStore()) {
      const task = readLocalTasks().find((item) => item._id === id);
      if (!task) {
        res.status(404);
        throw new Error('Task not found');
      }
      return res.status(200).json({ success: true, data: task });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid task ID format');
    }

    const task = await Task.findById(id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new task
// @route   POST /api/tasks
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, status, dueDate } = req.body;

    if (!title || !description || !dueDate) {
      res.status(400);
      throw new Error('Title, description, and due date are required');
    }

    if (useLocalStore()) {
      const allowedStatuses = ['Pending', 'In Progress', 'Completed'];
      const taskStatus = allowedStatuses.includes(status) ? status : 'Pending';
      const now = new Date().toISOString();
      const task = {
        _id: makeLocalId(),
        title: title.trim(),
        description: description.trim(),
        status: taskStatus,
        dueDate: new Date(dueDate).toISOString(),
        createdAt: now,
        updatedAt: now,
      };
      const tasks = readLocalTasks();
      tasks.push(task);
      writeLocalTasks(tasks);
      return res.status(201).json({
        success: true,
        message: 'Task created successfully',
        data: task,
      });
    }

    const task = await Task.create({
      title,
      description,
      status: status || 'Pending',
      dueDate,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update an existing task
// @route   PUT /api/tasks/:id
exports.updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (useLocalStore()) {
      const tasks = readLocalTasks();
      const index = tasks.findIndex((task) => task._id === id);
      if (index === -1) {
        res.status(404);
        throw new Error('Task not found');
      }
      const { title, description, status, dueDate } = req.body;
      tasks[index] = {
        ...tasks[index],
        title: title ?? tasks[index].title,
        description: description ?? tasks[index].description,
        status: status ?? tasks[index].status,
        dueDate: dueDate ? new Date(dueDate).toISOString() : tasks[index].dueDate,
        updatedAt: new Date().toISOString(),
      };
      writeLocalTasks(tasks);
      return res.status(200).json({
        success: true,
        message: 'Task updated successfully',
        data: tasks[index],
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid task ID format');
    }

    const { title, description, status, dueDate } = req.body;
    const task = await Task.findByIdAndUpdate(
      id,
      { title, description, status, dueDate },
      { new: true, runValidators: true }
    );

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
exports.deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (useLocalStore()) {
      const tasks = readLocalTasks();
      const index = tasks.findIndex((task) => task._id === id);
      if (index === -1) {
        res.status(404);
        throw new Error('Task not found');
      }
      tasks.splice(index, 1);
      writeLocalTasks(tasks);
      return res.status(200).json({
        success: true,
        message: 'Task deleted successfully',
        data: { id },
      });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400);
      throw new Error('Invalid task ID format');
    }

    const task = await Task.findByIdAndDelete(id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
      data: { id },
    });
  } catch (error) {
    next(error);
  }
};

'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, Check, Clock, AlertCircle, ChevronDown, ChevronUp, Calendar, ListTodo } from 'lucide-react'
import { format, isToday, isTomorrow, isPast, isThisWeek, parseISO } from 'date-fns'

type Priority = 'Critical' | 'High' | 'Medium' | 'Low'
type Category = 'Work' | 'Personal' | 'Study' | 'Health' | 'Custom'
type Status = 'Pending' | 'In Progress' | 'Completed'

interface Task {
  id: string
  name: string
  deadline?: string
  priority: Priority
  category: Category
  status: Status
  estimatedTime?: string
  createdAt: string
}

interface ProductivityStats {
  totalTasks: number
  completedTasks: number
  completionRate: number
  overdueTasks: number
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskInput, setTaskInput] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newTask, setNewTask] = useState({
    name: '',
    deadline: '',
    priority: 'Medium' as Priority,
    category: 'Personal' as Category,
    estimatedTime: ''
  })
  const [filter, setFilter] = useState<'all' | 'today' | 'upcoming' | 'overdue'>('all')
  const [expandedSections, setExpandedSections] = useState({
    critical: true,
    high: true,
    medium: true,
    low: true
  })

  useEffect(() => {
    const savedTasks = localStorage.getItem('tasks')
    if (savedTasks) {
      setTasks(JSON.parse(savedTasks))
    }
  }, [])

  useEffect(() => {
    if (tasks.length > 0) {
      localStorage.setItem('tasks', JSON.stringify(tasks))
    }
  }, [tasks])

  const parseNaturalLanguage = (input: string) => {
    const lowerInput = input.toLowerCase()
    let priority: Priority = 'Medium'
    let category: Category = 'Personal'
    let deadline = ''

    if (lowerInput.includes('urgent') || lowerInput.includes('critical') || lowerInput.includes('asap')) {
      priority = 'Critical'
    } else if (lowerInput.includes('important') || lowerInput.includes('high priority')) {
      priority = 'High'
    } else if (lowerInput.includes('low priority') || lowerInput.includes('when possible')) {
      priority = 'Low'
    }

    if (lowerInput.includes('work') || lowerInput.includes('meeting') || lowerInput.includes('project')) {
      category = 'Work'
    } else if (lowerInput.includes('study') || lowerInput.includes('learn') || lowerInput.includes('assignment')) {
      category = 'Study'
    } else if (lowerInput.includes('gym') || lowerInput.includes('exercise') || lowerInput.includes('health')) {
      category = 'Health'
    }

    if (lowerInput.includes('today')) {
      deadline = format(new Date(), 'yyyy-MM-dd')
    } else if (lowerInput.includes('tomorrow')) {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      deadline = format(tomorrow, 'yyyy-MM-dd')
    }

    return { priority, category, deadline }
  }

  const quickAddTask = () => {
    if (!taskInput.trim()) return

    const parsed = parseNaturalLanguage(taskInput)
    const task: Task = {
      id: Date.now().toString(),
      name: taskInput,
      deadline: parsed.deadline,
      priority: parsed.priority,
      category: parsed.category,
      status: 'Pending',
      createdAt: new Date().toISOString()
    }

    setTasks([...tasks, task])
    setTaskInput('')
  }

  const addTask = () => {
    if (!newTask.name.trim()) return

    const task: Task = {
      id: Date.now().toString(),
      name: newTask.name,
      deadline: newTask.deadline || undefined,
      priority: newTask.priority,
      category: newTask.category,
      status: 'Pending',
      estimatedTime: newTask.estimatedTime || undefined,
      createdAt: new Date().toISOString()
    }

    setTasks([...tasks, task])
    setNewTask({
      name: '',
      deadline: '',
      priority: 'Medium',
      category: 'Personal',
      estimatedTime: ''
    })
    setShowAddForm(false)
  }

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id))
  }

  const toggleTaskStatus = (id: string) => {
    setTasks(tasks.map(task => {
      if (task.id === id) {
        if (task.status === 'Pending') return { ...task, status: 'In Progress' as Status }
        if (task.status === 'In Progress') return { ...task, status: 'Completed' as Status }
        return { ...task, status: 'Pending' as Status }
      }
      return task
    }))
  }

  const isOverdue = (task: Task) => {
    if (!task.deadline || task.status === 'Completed') return false
    return isPast(parseISO(task.deadline)) && !isToday(parseISO(task.deadline))
  }

  const filterTasks = (tasks: Task[]) => {
    return tasks.filter(task => {
      if (filter === 'all') return true
      if (filter === 'today' && task.deadline) return isToday(parseISO(task.deadline))
      if (filter === 'upcoming' && task.deadline) {
        return (isTomorrow(parseISO(task.deadline)) || isThisWeek(parseISO(task.deadline))) && !isToday(parseISO(task.deadline))
      }
      if (filter === 'overdue') return isOverdue(task)
      return false
    })
  }

  const groupTasksByPriority = (tasks: Task[]) => {
    const filtered = filterTasks(tasks)
    return {
      critical: filtered.filter(t => t.priority === 'Critical' && t.status !== 'Completed'),
      high: filtered.filter(t => t.priority === 'High' && t.status !== 'Completed'),
      medium: filtered.filter(t => t.priority === 'Medium' && t.status !== 'Completed'),
      low: filtered.filter(t => t.priority === 'Low' && t.status !== 'Completed'),
      completed: filtered.filter(t => t.status === 'Completed')
    }
  }

  const getStats = (): ProductivityStats => {
    const total = tasks.length
    const completed = tasks.filter(t => t.status === 'Completed').length
    const overdue = tasks.filter(t => isOverdue(t)).length
    return {
      totalTasks: total,
      completedTasks: completed,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      overdueTasks: overdue
    }
  }

  const grouped = groupTasksByPriority(tasks)
  const stats = getStats()

  const PrioritySection = ({ title, tasks, color, icon, expanded, onToggle }: {
    title: string
    tasks: Task[]
    color: string
    icon: React.ReactNode
    expanded: boolean
    onToggle: () => void
  }) => {
    if (tasks.length === 0) return null

    return (
      <div className="mb-4">
        <button
          onClick={onToggle}
          className={`w-full flex items-center justify-between p-3 rounded-lg ${color} text-white font-semibold mb-2 hover:opacity-90 transition-opacity`}
        >
          <div className="flex items-center gap-2">
            {icon}
            <span>{title}</span>
            <span className="bg-white/20 px-2 py-0.5 rounded-full text-sm">{tasks.length}</span>
          </div>
          {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        {expanded && (
          <div className="space-y-2">
            {tasks.map(task => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        )}
      </div>
    )
  }

  const TaskCard = ({ task }: { task: Task }) => (
    <div className={`bg-white p-4 rounded-lg shadow-sm border-l-4 ${
      task.status === 'Completed' ? 'border-green-500 opacity-60' :
      isOverdue(task) ? 'border-red-500' :
      task.priority === 'Critical' ? 'border-red-600' :
      task.priority === 'High' ? 'border-orange-500' :
      task.priority === 'Medium' ? 'border-yellow-500' :
      'border-gray-300'
    }`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <button
              onClick={() => toggleTaskStatus(task.id)}
              className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-colors ${
                task.status === 'Completed' ? 'bg-green-500 border-green-500' :
                task.status === 'In Progress' ? 'bg-blue-500 border-blue-500' :
                'border-gray-300 hover:border-gray-400'
              }`}
            >
              {task.status === 'Completed' && <Check size={16} className="text-white" />}
              {task.status === 'In Progress' && <Clock size={16} className="text-white" />}
            </button>
            <h3 className={`font-medium ${task.status === 'Completed' ? 'line-through text-gray-500' : 'text-gray-800'}`}>
              {task.name}
            </h3>
          </div>
          <div className="flex flex-wrap gap-2 ml-8">
            {task.deadline && (
              <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${
                isOverdue(task) ? 'bg-red-100 text-red-700' :
                isToday(parseISO(task.deadline)) ? 'bg-blue-100 text-blue-700' :
                'bg-gray-100 text-gray-600'
              }`}>
                <Calendar size={12} />
                {isToday(parseISO(task.deadline)) ? 'Today' :
                 isTomorrow(parseISO(task.deadline)) ? 'Tomorrow' :
                 format(parseISO(task.deadline), 'MMM d, yyyy')}
              </span>
            )}
            <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-700">
              {task.category}
            </span>
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">
              {task.status}
            </span>
            {task.estimatedTime && (
              <span className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700 flex items-center gap-1">
                <Clock size={12} />
                {task.estimatedTime}
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => deleteTask(task.id)}
          className="text-red-500 hover:text-red-700 transition-colors p-1"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <ListTodo size={40} className="text-indigo-600" />
            <h1 className="text-4xl font-bold text-gray-800">Smart To-Do List</h1>
          </div>
          <p className="text-gray-600">AI-powered task management to boost your productivity</p>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm text-center">
            <div className="text-2xl font-bold text-indigo-600">{stats.totalTasks}</div>
            <div className="text-sm text-gray-600">Total Tasks</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm text-center">
            <div className="text-2xl font-bold text-green-600">{stats.completedTasks}</div>
            <div className="text-sm text-gray-600">Completed</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm text-center">
            <div className="text-2xl font-bold text-blue-600">{stats.completionRate}%</div>
            <div className="text-sm text-gray-600">Completion</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm text-center">
            <div className="text-2xl font-bold text-red-600">{stats.overdueTasks}</div>
            <div className="text-sm text-gray-600">Overdue</div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4 text-gray-800">Quick Add Task</h2>
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={taskInput}
              onChange={(e) => setTaskInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && quickAddTask()}
              placeholder="e.g., 'Tomorrow submit assignment urgent' or 'Buy groceries'"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={quickAddTask}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
            >
              Add
            </button>
          </div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="text-sm text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
          >
            <Plus size={16} />
            Advanced Options
          </button>

          {showAddForm && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-3">
              <input
                type="text"
                value={newTask.name}
                onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                placeholder="Task name"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  value={newTask.deadline}
                  onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="text"
                  value={newTask.estimatedTime}
                  onChange={(e) => setNewTask({ ...newTask, estimatedTime: e.target.value })}
                  placeholder="Est. time (e.g., 2h)"
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as Priority })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Critical">Critical</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
                <select
                  value={newTask.category}
                  onChange={(e) => setNewTask({ ...newTask, category: e.target.value as Category })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Work">Work</option>
                  <option value="Personal">Personal</option>
                  <option value="Study">Study</option>
                  <option value="Health">Health</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <button
                onClick={addTask}
                className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                Create Task
              </button>
            </div>
          )}
        </div>

        <div className="mb-6 flex gap-2 flex-wrap">
          {(['all', 'today', 'upcoming', 'overdue'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg font-medium capitalize transition-colors ${
                filter === f
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <PrioritySection
            title="Critical Priority"
            tasks={grouped.critical}
            color="bg-red-600"
            icon={<AlertCircle size={20} />}
            expanded={expandedSections.critical}
            onToggle={() => setExpandedSections({ ...expandedSections, critical: !expandedSections.critical })}
          />
          <PrioritySection
            title="High Priority"
            tasks={grouped.high}
            color="bg-orange-500"
            icon={<AlertCircle size={20} />}
            expanded={expandedSections.high}
            onToggle={() => setExpandedSections({ ...expandedSections, high: !expandedSections.high })}
          />
          <PrioritySection
            title="Medium Priority"
            tasks={grouped.medium}
            color="bg-yellow-500"
            icon={<Clock size={20} />}
            expanded={expandedSections.medium}
            onToggle={() => setExpandedSections({ ...expandedSections, medium: !expandedSections.medium })}
          />
          <PrioritySection
            title="Low Priority"
            tasks={grouped.low}
            color="bg-gray-500"
            icon={<Clock size={20} />}
            expanded={expandedSections.low}
            onToggle={() => setExpandedSections({ ...expandedSections, low: !expandedSections.low })}
          />

          {grouped.completed.length > 0 && (
            <div className="mb-4">
              <div className="w-full flex items-center gap-2 p-3 rounded-lg bg-green-500 text-white font-semibold mb-2">
                <Check size={20} />
                <span>Completed</span>
                <span className="bg-white/20 px-2 py-0.5 rounded-full text-sm">{grouped.completed.length}</span>
              </div>
              <div className="space-y-2">
                {grouped.completed.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            </div>
          )}
        </div>

        {tasks.length === 0 && (
          <div className="text-center py-12 bg-white rounded-lg shadow-sm">
            <ListTodo size={48} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">No tasks yet</h3>
            <p className="text-gray-500">Add your first task to get started!</p>
          </div>
        )}

        {tasks.length > 0 && (
          <div className="mt-8 p-6 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg text-white shadow-lg">
            <h3 className="font-semibold mb-2">Productivity Tip</h3>
            <p className="text-sm opacity-90">
              {stats.overdueTasks > 0
                ? `You have ${stats.overdueTasks} overdue task${stats.overdueTasks > 1 ? 's' : ''}. Focus on completing them first!`
                : stats.completionRate >= 80
                ? 'Great job! You\'re crushing it! Keep up the momentum.'
                : stats.completionRate >= 50
                ? 'You\'re making good progress! Try breaking large tasks into smaller ones.'
                : 'Start with your high-priority tasks to build momentum for the day.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

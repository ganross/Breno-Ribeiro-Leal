import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";

const STORAGE_KEY = "taskflow_app_state_v1";

// 1. Estado Global com Context API + useReducer
const TaskContext = createContext(null);

const defaultState = {
  tasks: [],
  filter: "todas", // "todas" | "pendentes" | "concluidas"
  priorityFilter: "todas", // "todas" | "alta" | "media" | "baixa"
  searchQuery: "",
};

function loadInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaultState;
    const parsed = JSON.parse(saved);
    return {
      ...defaultState,
      ...parsed,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    };
  } catch {
    return defaultState;
  }
}

function taskReducer(state, action) {
  switch (action.type) {
    case "ADD_TASK": {
      const title = action.payload.title.trim();
      if (!title) return state;

      const novaTarefa = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        priority: action.payload.priority || "media",
        completed: false,
        createdAt: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      return {
        ...state,
        tasks: [novaTarefa, ...state.tasks],
      };
    }

    case "TOGGLE_TASK": {
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.payload
            ? { ...task, completed: !task.completed }
            : task
        ),
      };
    }

    case "EDIT_TASK": {
      const nextTitle = action.payload.title.trim();
      if (!nextTitle) return state;

      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.payload.id ? { ...task, title: nextTitle } : task
        ),
      };
    }

    case "DELETE_TASK": {
      return {
        ...state,
        tasks: state.tasks.filter((task) => task.id !== action.payload),
      };
    }

    case "CLEAR_COMPLETED": {
      return {
        ...state,
        tasks: state.tasks.filter((task) => !task.completed),
      };
    }

    case "SET_FILTER": {
      return {
        ...state,
        filter: action.payload,
      };
    }

    case "SET_PRIORITY_FILTER": {
      return {
        ...state,
        priorityFilter: action.payload,
      };
    }

    case "SET_SEARCH": {
      return {
        ...state,
        searchQuery: action.payload,
      };
    }

    default:
      return state;
  }
}

function TaskProvider({ children }) {
  const [state, dispatch] = useReducer(taskReducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignora erros de armazenamento se o navegador bloquear
    }
  }, [state]);

  return (
    <TaskContext.Provider value={{ state, dispatch }}>
      {children}
    </TaskContext.Provider>
  );
}

function useTasks() {
  const context = useContext(TaskContext);
  if (!context) {
    throw new Error("useTasks deve ser usado dentro de TaskProvider");
  }
  return context;
}

const PRIORITY_META = {
  alta: {
    label: "Alta",
    bg: "#fee2e2",
    color: "#b91c1c",
    dot: "#ef4444",
  },
  media: {
    label: "Média",
    bg: "#fef3c7",
    color: "#b45309",
    dot: "#f59e0b",
  },
  baixa: {
    label: "Baixa",
    bg: "#dcfce7",
    color: "#15803d",
    dot: "#22c55e",
  },
};

// 2. Componente Tarefa
function Tarefa({ task }) {
  const { dispatch } = useTasks();
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);

  const priorityInfo = PRIORITY_META[task.priority] || PRIORITY_META.media;

  const handleSaveEdit = () => {
    if (!draftTitle.trim()) {
      setDraftTitle(task.title);
      setIsEditing(false);
      return;
    }
    dispatch({
      type: "EDIT_TASK",
      payload: { id: task.id, title: draftTitle },
    });
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSaveEdit();
    if (e.key === "Escape") {
      setDraftTitle(task.title);
      setIsEditing(false);
    }
  };

  return (
    <li
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "12px 14px",
        borderRadius: "14px",
        backgroundColor: task.completed ? "#f8fafc" : "#ffffff",
        border: "1px solid #e2e8f0",
        boxShadow: task.completed ? "none" : "0 1px 2px rgba(15, 23, 42, 0.04)",
        transition: "all 0.18s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "12px",
          flex: 1,
          minWidth: 0,
        }}
      >
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => dispatch({ type: "TOGGLE_TASK", payload: task.id })}
          style={{
            width: "18px",
            height: "18px",
            accentColor: "#4f46e5",
            cursor: "pointer",
            flexShrink: 0,
          }}
        />

        {isEditing ? (
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            style={{
              flex: 1,
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1.5px solid #4f46e5",
              fontSize: "0.95rem",
              outline: "none",
            }}
          />
        ) : (
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                fontSize: "0.96rem",
                fontWeight: 500,
                textDecoration: task.completed ? "line-through" : "none",
                color: task.completed ? "#94a3b8" : "#0f172a",
                wordBreak: "break-word",
              }}
            >
              {task.title}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "5px",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: "999px",
                  backgroundColor: priorityInfo.bg,
                  color: priorityInfo.color,
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    backgroundColor: priorityInfo.dot,
                  }}
                />
                {priorityInfo.label}
              </span>
              <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>
                às {task.createdAt}
              </span>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
        {isEditing ? (
          <button
            type="button"
            onClick={handleSaveEdit}
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "#4f46e5",
              color: "#fff",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Salvar
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setDraftTitle(task.title);
              setIsEditing(true);
            }}
            title="Editar tarefa"
            style={{
              padding: "6px 9px",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
              backgroundColor: "#f8fafc",
              color: "#334155",
              fontSize: "0.8rem",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Editar
          </button>
        )}

        <button
          type="button"
          onClick={() => dispatch({ type: "DELETE_TASK", payload: task.id })}
          title="Excluir tarefa"
          style={{
            padding: "6px 9px",
            borderRadius: "8px",
            border: "1px solid #fee2e2",
            backgroundColor: "#fff5f5",
            color: "#dc2626",
            fontSize: "0.8rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Excluir
        </button>
      </div>
    </li>
  );
}

// Formulário de criação com estado local (useState)
function FormularioTarefa() {
  const { dispatch } = useTasks();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("media");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Escreva o nome da tarefa para adicionar.");
      return;
    }

    dispatch({
      type: "ADD_TASK",
      payload: { title, priority },
    });
    setTitle("");
    setError("");
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        backgroundColor: "#f8fafc",
        padding: "14px",
        borderRadius: "16px",
        border: "1px solid #e2e8f0",
      }}
    >
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError("");
          }}
          placeholder="O que precisa ser feito hoje?"
          style={{
            flex: "1 1 200px",
            padding: "11px 14px",
            borderRadius: "12px",
            border: "1px solid #cbd5e1",
            backgroundColor: "#ffffff",
            fontSize: "0.95rem",
            color: "#0f172a",
            outline: "none",
          }}
        />

        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          aria-label="Prioridade da tarefa"
          style={{
            padding: "11px 12px",
            borderRadius: "12px",
            border: "1px solid #cbd5e1",
            backgroundColor: "#ffffff",
            fontSize: "0.9rem",
            fontWeight: 500,
            color: "#334155",
            cursor: "pointer",
          }}
        >
          <option value="alta">Alta</option>
          <option value="media">Média</option>
          <option value="baixa">Baixa</option>
        </select>

        <button
          type="submit"
          style={{
            padding: "11px 18px",
            borderRadius: "12px",
            border: "none",
            background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)",
            color: "#ffffff",
            fontSize: "0.92rem",
            fontWeight: 600,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(79, 70, 229, 0.25)",
          }}
        >
          + Adicionar
        </button>
      </div>

      {error && (
        <span style={{ color: "#dc2626", fontSize: "0.84rem", fontWeight: 500 }}>
          {error}
        </span>
      )}
    </form>
  );
}

// 3. Componente ListaDeTarefas (filtros, busca e lista)
function ListaDeTarefas() {
  const { state, dispatch } = useTasks();
  const [compactView, setCompactView] = useState(false);

  const visibleTasks = state.tasks.filter((task) => {
    const matchesStatus =
      state.filter === "concluidas"
        ? task.completed
        : state.filter === "pendentes"
        ? !task.completed
        : true;

    const matchesPriority =
      state.priorityFilter === "todas"
        ? true
        : task.priority === state.priorityFilter;

    const matchesSearch = task.title
      .toLowerCase()
      .includes(state.searchQuery.trim().toLowerCase());

    return matchesStatus && matchesPriority && matchesSearch;
  });

  const completedCount = state.tasks.filter((t) => t.completed).length;
  const pendingCount = state.tasks.length - completedCount;

  const filters = [
    { key: "todas", label: `Todas (${state.tasks.length})` },
    { key: "pendentes", label: `Pendentes (${pendingCount})` },
    { key: "concluidas", label: `Concluídas (${completedCount})` },
  ];

  return (
    <section style={{ marginTop: "18px" }}>
      {/* Barra de busca e visualização */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          marginBottom: "12px",
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <input
          type="search"
          value={state.searchQuery}
          onChange={(e) =>
            dispatch({ type: "SET_SEARCH", payload: e.target.value })
          }
          placeholder="Buscar tarefa..."
          style={{
            flex: "1 1 180px",
            padding: "9px 12px",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            fontSize: "0.88rem",
            color: "#0f172a",
            backgroundColor: "#fff",
          }}
        />

        <select
          value={state.priorityFilter}
          onChange={(e) =>
            dispatch({ type: "SET_PRIORITY_FILTER", payload: e.target.value })
          }
          aria-label="Filtrar por prioridade"
          style={{
            padding: "9px 10px",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            fontSize: "0.86rem",
            color: "#334155",
            backgroundColor: "#fff",
            cursor: "pointer",
          }}
        >
          <option value="todas">Prioridade: Todas</option>
          <option value="alta">Só Alta</option>
          <option value="media">Só Média</option>
          <option value="baixa">Só Baixa</option>
        </select>

        <button
          type="button"
          onClick={() => setCompactView((prev) => !prev)}
          style={{
            padding: "9px 12px",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            backgroundColor: compactView ? "#eef2ff" : "#fff",
            color: compactView ? "#4338ca" : "#475569",
            fontSize: "0.85rem",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {compactView ? "Espaçado" : "Compacto"}
        </button>
      </div>

      {/* Chips de status */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "14px",
        }}
      >
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {filters.map((item) => {
            const active = state.filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  dispatch({ type: "SET_FILTER", payload: item.key })
                }
                style={{
                  padding: "7px 13px",
                  borderRadius: "999px",
                  border: active ? "1px solid #4f46e5" : "1px solid #e2e8f0",
                  backgroundColor: active ? "#4f46e5" : "#ffffff",
                  color: active ? "#ffffff" : "#475569",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={() => dispatch({ type: "CLEAR_COMPLETED" })}
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: "transparent",
              color: "#dc2626",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Limpar concluídas
          </button>
        )}
      </div>

      {/* Lista */}
      {visibleTasks.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "32px 16px",
            borderRadius: "16px",
            backgroundColor: "#f8fafc",
            border: "1px dashed #cbd5e1",
            color: "#64748b",
            fontSize: "0.92rem",
          }}
        >
          Nenhuma tarefa corresponde aos filtros atuais.
        </div>
      ) : (
        <ul
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            display: "flex",
            flexDirection: "column",
            gap: compactView ? "6px" : "10px",
          }}
        >
          {visibleTasks.map((task) => (
            <Tarefa key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  );
}

// Cabeçalho com resumo de progresso estilo app
function AppHeader() {
  const { state } = useTasks();
  const total = state.tasks.length;
  const done = state.tasks.filter((t) => t.completed).length;
  const progress = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <header style={{ marginBottom: "18px" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <div>
          <span
            style={{
              fontSize: "0.75rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "#4f46e5",
            }}
          >
            Workspace Pessoal
          </span>
          <h1
            style={{
              margin: "2px 0 0",
              fontSize: "1.55rem",
              fontWeight: 700,
              color: "#0f172a",
              letterSpacing: "-0.02em",
            }}
          >
            Gerenciador de Tarefas
          </h1>
        </div>

        <div
          style={{
            textAlign: "right",
            backgroundColor: "#eef2ff",
            padding: "8px 12px",
            borderRadius: "12px",
          }}
        >
          <div style={{ fontSize: "1rem", fontWeight: 700, color: "#4338ca" }}>
            {progress}%
          </div>
          <div style={{ fontSize: "0.72rem", color: "#4f46e5", fontWeight: 500 }}>
            {done} de {total}
          </div>
        </div>
      </div>

      {/* Barra de progresso */}
      <div
        style={{
          marginTop: "14px",
          height: "8px",
          width: "100%",
          borderRadius: "999px",
          backgroundColor: "#e2e8f0",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            borderRadius: "999px",
            background: "linear-gradient(90deg, #4f46e5 0%, #06b6d4 100%)",
            transition: "width 0.25s ease",
          }}
        />
      </div>
    </header>
  );
}

// 4. Componente Principal App
export default function App() {
  return (
    <TaskProvider>
      <div
        style={{
          minHeight: "100vh",
          background:
            "radial-gradient(circle at top left, #eef2ff 0%, #f1f5f9 55%, #e2e8f0 100%)",
          padding: "32px 16px",
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif',
          boxSizing: "border-box",
        }}
      >
        <main
          style={{
            maxWidth: "600px",
            margin: "0 auto",
            backgroundColor: "#ffffff",
            borderRadius: "24px",
            padding: "24px",
            boxShadow: "0 20px 45px rgba(15, 23, 42, 0.08)",
            border: "1px solid rgba(226, 232, 240, 0.9)",
          }}
        >
          <AppHeader />
          <FormularioTarefa />
          <ListaDeTarefas />
        </main>
      </div>
    </TaskProvider>
  );
}
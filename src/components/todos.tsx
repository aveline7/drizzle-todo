"use client";

import { ChangeEvent, FC, useState } from "react";
import { addTodo, deleteTodo, editTodo, toggleTodo } from "../todoAction";
import { todoType } from "../types/todoType";
import AddTodo from "./addTodo";

interface Props {
  todo: todoType;
  changeTodoText: (id: number, text: string) => Promise<void>;
  toggleIsTodoDone: (id: number) => Promise<void>;
  deleteTodoItem: (id: number) => Promise<void>;
}

const Todo: FC<Props> = ({
  todo,
  changeTodoText,
  toggleIsTodoDone,
  deleteTodoItem,
}) => {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(todo.text);
  const [isDone, setIsDone] = useState(todo.done);

  const handleTextChange = (e: ChangeEvent<HTMLInputElement>) => {
    setText(e.target.value);
  };

  const handleIsDone = async () => {
    await toggleIsTodoDone(todo.id);
    setIsDone((prev) => !prev);
  };

  const handleEdit = () => setEditing(true);

  const handleSave = async () => {
    await changeTodoText(todo.id, text);
    setEditing(false);
  };

  const handleCancel = () => {
    setEditing(false);
    setText(todo.text);
  };

  const handleDelete = async () => {
    if (confirm("Вы уверены, что хотите удалить эту задачу?")) {
      await deleteTodoItem(todo.id);
    }
  };

  return (
    <div className="flex min-h-[90px] items-center gap-5 rounded-xl border border-[#e7e7e7] px-[22px] py-4">
      <input
        type="checkbox"
        aria-label={`Отметить задачу «${todo.text}» выполненной`}
        className="h-[18px] w-[18px] shrink-0 accent-blue-600"
        checked={isDone}
        onChange={handleIsDone}
      />
      <input
        type="text"
        aria-label={`Текст задачи «${todo.text}»`}
        value={text}
        onChange={handleTextChange}
        readOnly={!editing}
        className={`min-w-0 flex-1 rounded-md border bg-transparent px-1 py-1 text-[21px] text-[#171717] outline-none ${
          editing
            ? "border-[#d7d7d7] focus:border-[#2463f5] focus:ring-2 focus:ring-blue-100"
            : "border-transparent"
        } ${isDone ? "line-through" : ""}`}
      />
      <div className="ml-auto flex shrink-0 gap-1.5">
        {editing ? (
          <button
            type="button"
            onClick={handleSave}
            className="h-11 min-w-[78px] rounded-md bg-[#52a0ed] px-4 text-[20px] text-white transition-colors hover:bg-[#398de2]"
          >
            Save
          </button>
        ) : (
          <button
            type="button"
            onClick={handleEdit}
            className="h-11 min-w-[78px] rounded-md bg-[#52a0ed] px-4 text-[20px] text-white transition-colors hover:bg-[#398de2]"
          >
            Edit
          </button>
        )}
        {editing ? (
          <button
            type="button"
            onClick={handleCancel}
            className="h-11 min-w-[88px] rounded-md bg-[#f45f68] px-3 text-[20px] text-white transition-colors hover:bg-[#e94a55]"
          >
            Close
          </button>
        ) : (
          <button
            type="button"
            onClick={handleDelete}
            className="h-11 min-w-[88px] rounded-md bg-[#f45f68] px-3 text-[20px] text-white transition-colors hover:bg-[#e94a55]"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
};

export default function Todos({ todos }: { todos: todoType[] }) {
  const handleAdd = async (text: string) => {
    await addTodo(text);
  };

  return (
    <main className="mx-auto w-full max-w-[976px] flex-1 px-6 pb-12 pt-14">
      <header className="mb-11">
        <p className="mb-2 text-[18px] font-semibold tracking-[0.12em] text-[#2463f5]">
          DRIZZLE + NEXT.JS
        </p>
        <h1 className="text-[48px] font-bold leading-[1.1] tracking-[-0.035em] text-[#171717]">
          Мои задачи
        </h1>
        <p className="mt-3 text-[23px] leading-8 text-[#666]">
          Добавляйте задачи и отмечайте выполненные.
        </p>
      </header>
      <AddTodo createTodo={handleAdd} />
      <div className="mt-11 flex flex-col gap-4">
        {todos.map((todo) => (
          <Todo
            key={todo.id}
            todo={todo}
            changeTodoText={editTodo}
            toggleIsTodoDone={toggleTodo}
            deleteTodoItem={deleteTodo}
          />
        ))}
      </div>
    </main>
  );
}
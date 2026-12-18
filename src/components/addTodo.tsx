"use client";

import { ChangeEvent, FC, FormEvent, useState } from "react";

interface Props {
  createTodo: (value: string) => Promise<void>;
}

const AddTodo: FC<Props> = ({ createTodo }) => {
  const [input, setInput] = useState("");

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    setInput(e.target.value);
  };

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = input.trim();
    if (!value) return;

    await createTodo(value);
    setInput("");
  };

  return (
    <form onSubmit={handleAdd} className="flex w-full gap-3">
      <input
        type="text"
        aria-label="Новая задача"
        placeholder="Например, купить продукты"
        className="h-[68px] min-w-0 flex-1 rounded-xl border border-[#d7d7d7] bg-white px-[22px] text-[21px] text-[#171717] outline-none placeholder:text-[#999] focus:border-[#2463f5] focus:ring-2 focus:ring-blue-100"
        onChange={handleInput}
        value={input}
      />
      <button
        type="submit"
        className="h-[68px] w-[162px] shrink-0 rounded-xl bg-[#1f5fff] px-4 text-[21px] font-semibold text-white transition-colors hover:bg-[#1552e8]"
      >
        Добавить
      </button>
    </form>
  );
};

export default AddTodo;
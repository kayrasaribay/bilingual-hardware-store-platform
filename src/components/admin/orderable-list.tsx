"use client";

import { useActionState, useState } from "react";

import { initialFormState, type FormState } from "./form-section";

/**
 * Sıralanabilir liste.
 *
 * 21st.dev "Draggable Priority List" (@nikhiljainsam) bileşeninden
 * uyarlanmıştır: sürükle-bırak tarayıcının kendi HTML5 API'siyle yapılır,
 * klavyede Boşluk ile tut, ok tuşlarıyla taşı, Esc ile vazgeç davranışı
 * korunmuştur. Uyarlamada ikon paketi kaldırılmış, tema değişkenleri
 * kullanılmış ve dokunmatik cihazlar için yukarı/aşağı düğmeleri eklenmiştir.
 *
 * Yeni sıra ancak "Sıralamayı kaydet" ile sunucuya gönderilir; kayıt
 * başarısız olursa liste eski sırasına döner.
 */
export type OrderableItem = {
  id: string;
  title: string;
  meta?: string;
};

type OrderableListProps = {
  label: string;
  items: OrderableItem[];
  action: (state: FormState, formData: FormData) => Promise<FormState>;
};

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);

  if (item !== undefined) {
    next.splice(to, 0, item);
  }

  return next;
}

export function OrderableList({ label, items, action }: OrderableListProps) {
  const [state, formAction, isPending] = useActionState(action, initialFormState);
  const [order, setOrder] = useState(items);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [grabbedIndex, setGrabbedIndex] = useState<number | null>(null);

  const isChanged = order.some((item, index) => item.id !== items[index]?.id);

  // Kayıt başarısız olursa görünen sıra sunucudaki sırayla yeniden eşleşir.
  // Düzeltme render sırasında yapılır; efekt içinde setState gereksiz ikinci
  // bir render turu oluşturur.
  const [lastState, setLastState] = useState(state);

  if (state !== lastState) {
    setLastState(state);

    if (state.status === "error") {
      setOrder(items);
    }
  }

  function moveTo(from: number, to: number) {
    if (to < 0 || to >= order.length) {
      return;
    }

    setOrder((current) => move(current, from, to));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLLIElement>, index: number) {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      setGrabbedIndex(grabbedIndex === index ? null : index);
      return;
    }

    if (event.key === "Escape") {
      setGrabbedIndex(null);
      return;
    }

    if (grabbedIndex === null) {
      return;
    }

    const direction = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;

    if (direction !== 0) {
      event.preventDefault();
      moveTo(index, index + direction);
      setGrabbedIndex(index + direction);
    }
  }

  return (
    <div className="space-y-3">
      <ul aria-label={label} className="space-y-2">
        {order.map((item, index) => (
          <li
            key={item.id}
            draggable
            tabIndex={0}
            aria-label={`${item.title}, ${index + 1}. sıra, toplam ${order.length}`}
            aria-grabbed={grabbedIndex === index}
            onDragStart={() => setDragIndex(index)}
            onDragEnd={() => setDragIndex(null)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();

              if (dragIndex !== null && dragIndex !== index) {
                moveTo(dragIndex, index);
              }

              setDragIndex(null);
            }}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`flex cursor-grab items-center gap-3 rounded border bg-surface px-3 py-2 ${
              grabbedIndex === index ? "border-accent outline-2 outline-accent" : "border-border"
            }`}
          >
            <span aria-hidden="true" className="w-6 text-sm text-foreground-muted">
              {index + 1}.
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{item.title}</span>
              {item.meta ? (
                <span className="block truncate text-xs text-foreground-muted">{item.meta}</span>
              ) : null}
            </span>

            <span className="flex gap-1">
              <button
                type="button"
                onClick={() => moveTo(index, index - 1)}
                disabled={index === 0}
                aria-label={`${item.title} yukarı taşı`}
                className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => moveTo(index, index + 1)}
                disabled={index === order.length - 1}
                aria-label={`${item.title} aşağı taşı`}
                className="rounded border border-border px-2 py-1 text-sm disabled:opacity-40"
              >
                ↓
              </button>
            </span>
          </li>
        ))}
      </ul>

      <p className="text-xs text-foreground-muted">
        Sürükleyip bırakın veya ok düğmelerini kullanın. Klavyede: Boşluk ile tutun, ↑ ↓ ile
        taşıyın, Esc ile vazgeçin.
      </p>

      {state.status === "error" && state.message ? (
        <p
          role="alert"
          className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
        >
          {state.message}
        </p>
      ) : null}

      {state.status === "success" && !isChanged ? (
        <p role="status" className="text-sm text-emerald-700">
          {state.message ?? "Sıralama kaydedildi."}
        </p>
      ) : null}

      <form action={formAction} className="flex flex-wrap items-center gap-3">
        <input type="hidden" name="orderedIds" value={order.map((item) => item.id).join(",")} />
        <button
          type="submit"
          disabled={!isChanged || isPending}
          className="rounded bg-accent px-4 py-2 text-sm text-accent-foreground disabled:opacity-60"
        >
          {isPending ? "Kaydediliyor…" : "Sıralamayı kaydet"}
        </button>

        {isChanged && !isPending ? (
          <button
            type="button"
            onClick={() => setOrder(items)}
            className="rounded border border-border px-3 py-2 text-sm"
          >
            Geri al
          </button>
        ) : null}
      </form>
    </div>
  );
}

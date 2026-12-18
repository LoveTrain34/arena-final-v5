import { useState, type ChangeEvent } from "react";
import { exportDatabase, importDatabase } from "@/lib/local-db";
import { useLocalAuth } from "@/lib/local-auth";

export function DbTransfer() {
  const { refresh } = useLocalAuth();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function download() {
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const dump = await exportDatabase();
      const blob = new Blob([JSON.stringify(dump)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "arena-baza.json";
      a.click();
      URL.revokeObjectURL(url);
      setMsg(`Копия скачана: аккаунтов ${dump.users.length}. В файле есть пароли в виде хеша — храни его у себя.`);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Не удалось сохранить копию");
    } finally {
      setBusy(false);
    }
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const json = JSON.parse(await file.text()) as unknown;
      const count = await importDatabase(json);
      await refresh();
      setMsg(`База заменена копией: аккаунтов ${count}. Войди тем же паролем.`);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Не удалось прочитать копию");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h2 className="text-2xl">Копия базы</h2>
      <p className="mt-1 text-sm text-muted">
        Windows и Android держат свою базу внутри приложения. Чтобы перенести аккаунты, мейнов и сборки, скачай файл и восстанови его на другом устройстве.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => void download()} className="min-h-11 rounded-full border border-gold px-4 text-gold disabled:opacity-60">
          Скачать копию
        </button>
        <label className="min-h-11 cursor-pointer rounded-full border border-line px-4 py-2.5 text-sm">
          Восстановить
          <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void onFile(e)} />
        </label>
      </div>
      {msg ? <p className="mt-2 text-sm text-good">{msg}</p> : null}
      {err ? <p className="mt-2 text-sm text-danger">{err}</p> : null}
    </section>
  );
}

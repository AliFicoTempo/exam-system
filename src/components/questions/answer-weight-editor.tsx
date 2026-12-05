"use client";

type Weight = { subcat_id: string; subcat_value: number };
type Subcategory = { subcat_id: string; subcat_name: string };
export default function AnswerWeightEditor({ values, subcategories, onChange }: { values: Weight[]; subcategories: Subcategory[]; onChange: (values: Weight[]) => void }) {
  function update(index: number, patch: Partial<Weight>) { onChange(values.map((item, i) => i === index ? { ...item, ...patch } : item)); }
  function add() {
    const available = subcategories.find((item) => !values.some((value) => value.subcat_id === item.subcat_id));
    if (available) onChange([...values, { subcat_id: available.subcat_id, subcat_value: 0 }]);
  }
  return <div className="mt-3 rounded-lg bg-slate-50 p-3">
    <div className="flex items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wide text-slate-600">Bobot subkategori</p><button type="button" className="text-xs font-bold text-emerald-800 underline disabled:text-slate-400" onClick={add} disabled={!subcategories.length || values.length >= subcategories.length}>+ Tambah bobot</button></div>
    {!values.length && <p className="mt-2 text-xs text-slate-500">Belum ada bobot. Bobot wajib untuk soal yang dinilai.</p>}
    <div className="mt-2 space-y-2">{values.map((item, index) => <div key={`${item.subcat_id}-${index}`} className="flex gap-2">
      <label className="sr-only" htmlFor={`subcat-${index}`}>Subkategori</label><select id={`subcat-${index}`} className="field-control min-h-9 flex-1 py-1 text-sm" value={item.subcat_id} onChange={(event) => update(index, { subcat_id: event.target.value })}>
        {subcategories.map((sub) => <option key={sub.subcat_id} value={sub.subcat_id}>{sub.subcat_name} ({sub.subcat_id})</option>)}
      </select>
      <label className="sr-only" htmlFor={`weight-${index}`}>Nilai bobot</label><input id={`weight-${index}`} type="number" min="0" max="999999.99" step="0.01" value={item.subcat_value} onChange={(event) => update(index, { subcat_value: Number(event.target.value) })} className="field-control min-h-9 w-28 py-1 text-sm" />
      <button type="button" className="rounded px-2 text-red-700 hover:bg-red-50" onClick={() => onChange(values.filter((_, i) => i !== index))} aria-label={`Hapus bobot ${index + 1}`}>×</button>
    </div>)}</div>
    {!subcategories.length && <p className="mt-2 text-xs text-amber-700">Kategori belum dimuat; periksa koneksi administrator.</p>}
  </div>;
}

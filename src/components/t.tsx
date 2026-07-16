// src/components/TestCheckboxCard.jsx
import { useState } from "react";

export default function TestCheckboxCard() {
  const [checked, setChecked] = useState(false);

  return (
    <div className="max-w-sm mx-auto bg-white shadow-lg rounded-xl p-6 mt-10">
      <h2 className="text-lg font-bold mb-4">کارت تست چک‌باکس</h2>
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={() => setChecked(!checked)}
          className="w-5 h-5 text-green-500 border-gray-300 rounded focus:ring-2 focus:ring-green-400"
        />
        <span>تیک بزن منو!</span>
      </label>
      <p className="mt-4 text-gray-600">وضعیت فعلی: {checked ? "✔️ فعال" : "❌ غیرفعال"}</p>
    </div>
  );
}

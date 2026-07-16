// src/components/Checkbox.jsx
import { useState, useEffect } from "react";

export default function CheckboxItem({ label, initialChecked, onChange }) {
  const [checked, setChecked] = useState(initialChecked);

  useEffect(() => {
    setChecked(initialChecked);
  }, [initialChecked]);

  const handleChange = () => {
    setChecked(!checked);
    onChange();
  };

  return (
    <label className="flex items-center justify-between bg-gray-100 p-2 rounded">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={handleChange}
        className="w-5 h-5 accent-green-500"
      />
    </label>
  );
}

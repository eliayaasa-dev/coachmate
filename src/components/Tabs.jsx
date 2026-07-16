import { useState } from "react";

export function Tabs({ tabs }) {
  const [active, setActive] = useState(tabs[0].value);

  return (
    <div className="w-full">
      {/* تب‌ها */}
      <div className="flex bg-white rounded-xl shadow mb-6 overflow-hidden">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActive(tab.value)}
            className={`flex-1 py-2 px-4 text-center font-medium transition ${
              active === tab.value
                ? "bg-blue-600 text-white"
                : "text-gray-600 hover:bg-blue-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* محتوای تب فعال */}
      <div className="rounded-2xl bg-white shadow p-4">
        {tabs.find((tab) => tab.value === active)?.content}
      </div>
    </div>
  );
}
